import { CARTAS } from './cartas';
import { redondearArriba, valorHipoteca } from './dinero';
import { TITULOS } from './tablero';
import {
  type AlquilerPendiente,
  ErrorRegla,
  type Estado,
  type EstadoTitulo,
  type Grupo,
  type Interrupcion,
  type Jugador,
  type Mazo,
  type Terreno,
  type Titulo,
} from './tipos';

export const HOTEL = 5;

const ALQUILER_TRANSPORTE = [0, 12_500, 25_000, 50_000, 100_000] as const;

export function exigir(condicion: unknown, mensaje: string): asserts condicion {
  if (!condicion) throw new ErrorRegla(mensaje);
}

export function tituloDe(numero: number): Titulo {
  const titulo = TITULOS[numero - 1];
  exigir(titulo, 'Ese título no existe');
  return titulo;
}

export function terrenoDe(numero: number): Terreno {
  const titulo = tituloDe(numero);
  exigir(titulo.tipo === 'terreno', 'Solo se construye en terrenos de color');
  return titulo;
}

export function situacion(e: EstadoPublico, numero: number): EstadoTitulo {
  const s = e.titulos[numero];
  exigir(s, 'Ese título no existe');
  return s;
}

export function jugadorDe(e: EstadoPublico, id: string): Jugador {
  const j = e.jugadores.find((x) => x.id === id);
  exigir(j, 'Ese jugador no está en la partida');
  return j;
}

export const vivos = (e: EstadoPublico): Jugador[] => e.jugadores.filter((j) => !j.quebrado);

export const enTurno = (e: EstadoPublico): Jugador => e.jugadores[e.turno]!;

export const interrupcionActual = (e: EstadoPublico): Interrupcion | undefined => e.interrupciones.at(-1);

export const terrenosDelGrupo = (grupo: Grupo): Terreno[] =>
  TITULOS.filter((t): t is Terreno => t.tipo === 'terreno' && t.grupo === grupo);

export const titulosDe = (e: EstadoPublico, id: string): Titulo[] =>
  TITULOS.filter((t) => situacion(e, t.numero).dueno === id);

export const tieneGrupo = (e: EstadoPublico, id: string, grupo: Grupo): boolean =>
  terrenosDelGrupo(grupo).every((t) => situacion(e, t.numero).dueno === id);

export const grupoEdificado = (e: EstadoPublico, grupo: Grupo): boolean =>
  terrenosDelGrupo(grupo).some((t) => situacion(e, t.numero).nivel > 0);

/** Alquiler que se debe al caer en un título; 0 si no corresponde cobrar. */
export function alquilerDe(e: EstadoPublico, numero: number, sumaDados: number): number {
  const titulo = tituloDe(numero);
  const { dueno, hipotecado, nivel } = situacion(e, numero);
  if (dueno === null || hipotecado) return 0;
  if (titulo.tipo === 'terreno') {
    const base = titulo.alquileres[nivel]!;
    const doble = tieneGrupo(e, dueno, titulo.grupo) && !grupoEdificado(e, titulo.grupo);
    return doble ? base * 2 : base;
  }
  const iguales = titulosDe(e, dueno).filter((t) => t.tipo === titulo.tipo).length;
  if (titulo.tipo === 'transporte') return ALQUILER_TRANSPORTE[iguales]!;
  // No hay billetes menores a Gs. 500, así que el monto se redondea hacia arriba.
  return redondearArriba(sumaDados * (iguales === 2 ? 500 : 200));
}

/** Precio de lo construido. Un hotel cuesta su valor más las 4 casas previas. */
export const precioConstruido = (e: EstadoPublico, terreno: Terreno): number =>
  situacion(e, terreno.numero).nivel * terreno.costoConstruccion;

/** Efectivo que puede reunir vendiendo construcciones e hipotecando todo. */
export function maximoReunible(e: EstadoPublico, id: string): number {
  return titulosDe(e, id).reduce((suma, t) => {
    const hipoteca = situacion(e, t.numero).hipotecado ? 0 : valorHipoteca(t.precio);
    const ventas = t.tipo === 'terreno' ? precioConstruido(e, t) / 2 : 0;
    return suma + hipoteca + ventas;
  }, jugadorDe(e, id).efectivo);
}

export function fortunaNeta(e: EstadoPublico, id: string): number {
  return titulosDe(e, id).reduce((suma, t) => {
    const valor = situacion(e, t.numero).hipotecado ? valorHipoteca(t.precio) : t.precio;
    return suma + valor + (t.tipo === 'terreno' ? precioConstruido(e, t) : 0);
  }, jugadorDe(e, id).efectivo);
}

export interface PlanConstruccion {
  casas: number;
  hoteles: number;
  costo: number;
}

/** Valida la lista completa, sin mirar cuántas casas quedan en el banco. */
export function planificarConstruccion(e: EstadoPublico, id: string, titulos: number[]): PlanConstruccion {
  exigir(titulos.length > 0, 'Elegí al menos un terreno');
  const niveles = new Map<number, number>();
  const nivel = (n: number) => niveles.get(n) ?? situacion(e, n).nivel;
  const plan: PlanConstruccion = { casas: 0, hoteles: 0, costo: 0 };
  for (const numero of titulos) {
    const terreno = terrenoDe(numero);
    const grupo = terrenosDelGrupo(terreno.grupo);
    exigir(tieneGrupo(e, id, terreno.grupo), 'Necesitás todos los terrenos de ese color');
    exigir(
      grupo.every((t) => !situacion(e, t.numero).hipotecado),
      'No se construye en un grupo con hipotecas',
    );
    const actual = nivel(numero);
    exigir(actual < HOTEL, 'Ese terreno ya tiene hotel');
    exigir(
      grupo.every((t) => nivel(t.numero) >= actual),
      'Hay que construir parejo en todo el grupo',
    );
    niveles.set(numero, actual + 1);
    plan.costo += terreno.costoConstruccion;
    if (actual + 1 === HOTEL) plan.hoteles++;
    else plan.casas++;
  }
  return plan;
}

/** Cuántas casas podría querer un jugador ahora mismo, según sus grupos y su efectivo. */
export function casasPosibles(e: EstadoPublico, id: string): number {
  const costos = titulosDe(e, id)
    .filter((t): t is Terreno => t.tipo === 'terreno')
    .filter(
      (t) =>
        tieneGrupo(e, id, t.grupo) &&
        terrenosDelGrupo(t.grupo).every((x) => !situacion(e, x.numero).hipotecado),
    )
    .flatMap((t) =>
      Array<number>(Math.max(0, HOTEL - 1 - situacion(e, t.numero).nivel)).fill(t.costoConstruccion),
    )
    .sort((a, b) => a - b);
  let efectivo = jugadorDe(e, id).efectivo;
  let cantidad = 0;
  for (const costo of costos) {
    if (costo > efectivo) break;
    efectivo -= costo;
    cantidad++;
  }
  return cantidad;
}

/** Plazo más cercano; el servidor envía la acción `reloj` cuando llega. */
export function proximoVencimiento(e: EstadoPublico): number | null {
  if (e.fase.tipo === 'terminada') return null;
  const plazos = vivos(e).flatMap((j) =>
    j.desconectadoDesde === null ? [] : [j.desconectadoDesde + ESPERA_DESCONEXION],
  );
  return Math.min(interrupcionActual(e)?.vence ?? e.turnoVence, ...plazos);
}

/** Si a `jugador` todavía no le toca tirar porque alguien tiene que poder reclamar un alquiler. Devuelve a ese dueño. */
export function cobroEnEspera(e: EstadoPublico, jugador: string, ahora: number): AlquilerPendiente | undefined {
  return e.alquileres.find((a) => a.deudor !== jugador && a.dueno !== jugador && a.vence > ahora);
}

export const DURACION_TURNO = 60_000;
export const DURACION_SUBASTA = 15_000;
export const DURACION_AVISO_CASAS = 10_000;
/** Lo que espera quien sigue en el turno para tirar, contado desde que el dueño ve el botón de reclamar. */
export const VENTANA_COBRO = 5_000;
export const ESPERA_DESCONEXION = 180_000;
export const RONDAS_SUBASTA = 3;

export type EstadoPublico = Omit<Estado, 'mazos'>;

/** Lo que se puede enviar a los clientes: todo menos el orden de los mazos. */
export function vistaPublica(e: Estado): EstadoPublico {
  const { mazos: _, ...publico } = e;
  return publico;
}

export const cartaDe = (mazo: Mazo, indice: number) => CARTAS[mazo][indice]!;
