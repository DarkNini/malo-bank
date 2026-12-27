import { expect, it } from 'vitest';
import {
  aplicar,
  CARTAS,
  crearPartida,
  enTurno,
  ErrorRegla,
  interrupcionActual,
  proximoVencimiento,
  terrenosDelGrupo,
  TITULOS,
  vivos,
} from '../src/index';
import type { Accion, Estado, Grupo } from '../src/index';

/** Azar con semilla (mulberry32), para poder repetir una partida que falle. */
function semilla(s: number): () => number {
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PARTIDAS = 60;
const GRUPOS = [...new Set(TITULOS.flatMap((t) => (t.tipo === 'terreno' ? [t.grupo] : [])))];
const LOTES = GRUPOS.map((g) => terrenosDelGrupo(g).map((t) => t.numero));

function accionAlAzar(e: Estado, azar: () => number): Accion {
  const uno = <T>(xs: readonly T[]): T => xs[Math.floor(azar() * xs.length)]!;
  const activos = vivos(e);
  const jugador = uno(activos).id;
  const titulo = uno(TITULOS).numero;
  const grupo: Grupo = uno(GRUPOS);
  const lote = terrenosDelGrupo(grupo).map((t) => t.numero);
  const i = interrupcionActual(e);
  const turno = enTurno(e).id;
  const parte = () => ({
    efectivo: Math.floor(azar() * 100) * 500,
    titulos: azar() < 0.7 ? [uno(TITULOS).numero] : [],
    cartasLibre: azar() < 0.1 ? 1 : 0,
  });

  const r = azar();
  if (r < 0.004) return { tipo: 'desconectar', jugador };
  if (r < 0.02) return { tipo: 'reconectar', jugador };
  if (r < 0.05) return { tipo: 'hipotecar', jugador, titulo };
  if (r < 0.07) return { tipo: 'levantarHipoteca', jugador, titulo };
  if (r < 0.09) return { tipo: 'venderCasa', jugador, titulo };
  if (r < 0.1) return { tipo: 'venderGrupo', jugador, grupo };
  if (r < 0.3) return { tipo: 'construir', jugador, titulos: azar() < 0.7 ? lote : [titulo] };
  if (r < 0.35) return { tipo: 'proponerTrato', jugador, a: uno(activos).id, ofrece: parte(), pide: parte() };
  if (r < 0.4 && e.tratos.length > 0) {
    const t = uno(e.tratos);
    return { tipo: 'aceptarTrato', jugador: t.a, trato: t.id };
  }
  if (r < 0.5 && e.alquileres.length > 0) {
    const a = uno(e.alquileres);
    return { tipo: 'reclamarAlquiler', jugador: a.dueno, alquiler: a.id };
  }
  switch (i?.tipo) {
    case 'subasta':
    case 'subastaCasa':
      if (azar() < 0.2) return { tipo: 'salirDeSubasta', jugador };
      return azar() < 0.4
        ? { tipo: 'reloj' }
        : { tipo: 'ofertar', jugador, monto: (i.mejor?.monto ?? 0) + Math.ceil(azar() * 60) * 500 };
    case 'avisoCasas':
      return azar() < 0.5
        ? { tipo: 'pedirCasas', jugador, titulos: lote }
        : { tipo: 'noPedirCasas', jugador };
    case 'herencia':
      return { tipo: 'resolverHerencia', jugador: i.jugador, titulo: uno(i.titulos), levantar: azar() < 0.5 };
    case 'deuda':
      return azar() < 0.5 ? { tipo: 'declararQuiebra', jugador: i.deudor } : { tipo: 'reloj' };
  }
  switch (e.fase.tipo) {
    case 'comprar':
      return { tipo: azar() < 0.7 ? 'comprar' : 'rechazarCompra', jugador: turno };
    case 'elegirCarta':
      return { tipo: 'elegirCarta', jugador: turno, opcion: azar() < 0.5 ? 'carta' : 'pagar' };
    case 'fin':
      return { tipo: 'terminarTurno', jugador: turno };
    default:
      return azar() < 0.1
        ? { tipo: azar() < 0.5 ? 'pagarMulta' : 'usarCartaLibre', jugador: turno }
        : { tipo: 'tirar', jugador: turno };
  }
}

/** Comprobación liviana: `expect` en cada paso haría la simulación muy lenta. */
function asegurar(condicion: boolean, mensaje: string): void {
  if (!condicion) throw new Error(mensaje);
}

function revisar(e: Estado, casasTotales: number): void {
  const niveles = Object.values(e.titulos).map((s) => s.nivel);
  const casas = niveles.reduce((s, n) => s + (n === 5 ? 0 : n), 0);
  asegurar(e.banco.casas >= 0 && e.banco.casas + casas === casasTotales, 'faltan o sobran casas');
  const hoteles = niveles.filter((n) => n === 5).length;
  asegurar(e.banco.hoteles >= 0 && e.banco.hoteles + hoteles === 12, 'faltan o sobran hoteles');

  for (const j of e.jugadores) {
    asegurar(j.efectivo >= 0 && j.efectivo % 500 === 0, `efectivo inválido: ${j.efectivo}`);
    asegurar(!j.quebrado || j.efectivo + j.cartasLibre.length === 0, 'un quebrado tiene bienes');
  }
  for (const mazo of ['caja', 'cuenta'] as const) {
    const libre = CARTAS[mazo].findIndex((c) => c.efecto.tipo === 'libreDeCarcel');
    const enManos = e.jugadores.flatMap((j) => j.cartasLibre).filter((m) => m === mazo);
    const todas = [...e.mazos[mazo], ...enManos.map(() => libre)];
    asegurar(todas.length === 16 && new Set(todas).size === 16, `mazo ${mazo} incompleto`);
  }
  const ids = new Set(vivos(e).map((j) => j.id));
  for (const s of Object.values(e.titulos)) {
    asegurar(s.dueno === null ? s.nivel === 0 && !s.hipotecado : ids.has(s.dueno), 'dueño inválido');
  }
  for (const lote of LOTES) {
    const grupo = lote.map((t) => e.titulos[t]!);
    const n = grupo.map((s) => s.nivel);
    asegurar(Math.max(...n) - Math.min(...n) <= 1, 'grupo disparejo');
    if (Math.max(...n) === 0) continue;
    asegurar(new Set(grupo.map((s) => s.dueno)).size === 1, 'grupo construido de varios dueños');
    asegurar(!grupo.some((s) => s.hipotecado), 'grupo construido con hipoteca');
  }
  asegurar(e.fase.tipo === 'terminada' || !enTurno(e).quebrado, 'el turno es de un quebrado');
}

function jugar(n: number, vistos: Set<string>): void {
  const azar = semilla(n);
  let ahora = 0;
  let { estado } = crearPartida(
    Array.from({ length: 2 + (n % 5) }, (_, i) => ({ id: `j${i}`, nombre: `J${i}` })),
    { ahora, azar },
    { cobroAlquiler: n % 2 ? 'reclamo' : 'automatico', limiteMinutos: n % 3 ? null : 30 },
  );
  // La mitad arranca con los grupos repartidos, algunos hipotecados, y pocas casas, para llegar a los casos raros.
  const avanzada = n % 4 < 2;
  if (avanzada) {
    estado.comercioAbierto = true;
    estado.banco.casas = 6;
    LOTES.forEach((lote, i) => {
      const dueno = estado.jugadores[i % estado.jugadores.length]!.id;
      for (const t of lote) Object.assign(estado.titulos[t]!, { dueno, hipotecado: i % 3 === 0 });
    });
  }
  const casasTotales = estado.banco.casas;
  let pasos = 0;
  while (estado.fase.tipo !== 'terminada') {
    asegurar(++pasos < 60_000, 'la partida no termina');
    const accion = accionAlAzar(estado, azar);
    const vence = proximoVencimiento(estado)!;
    ahora = accion.tipo === 'reloj' ? Math.max(ahora, vence) : ahora + Math.floor(azar() * 1_500);
    try {
      const r = aplicar(estado, ahora >= vence ? { tipo: 'reloj' } : accion, { ahora, azar });
      r.eventos.forEach((x) => vistos.add(x.tipo));
      r.estado.interrupciones.forEach((x) => vistos.add(x.tipo));
      estado = r.estado;
    } catch (error) {
      if (!(error instanceof ErrorRegla)) throw error;
      continue;
    }
    revisar(estado, casasTotales);
  }
}

it('partidas al azar siempre terminan y nunca rompen el inventario', { timeout: 120_000 }, () => {
  const vistos = new Set<string>();
  for (let n = 1; n <= PARTIDAS; n++) {
    try {
      jugar(n, vistos);
    } catch (error) {
      throw new Error(`Falló la partida con semilla ${n}`, { cause: error });
    }
  }
  // La prueba solo vale si pasó por todas las situaciones.
  for (const tipo of ['subasta', 'subastaCasa', 'fueraDeSubasta', 'avisoCasas', 'deuda', 'herencia', 'quiebra', 'trato']) {
    expect(vistos).toContain(tipo);
  }
});
