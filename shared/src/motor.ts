import { CARTAS } from './cartas';
import {
  casasPosibles,
  cobroEnEspera,
  DURACION_AVISO_CASAS,
  DURACION_SUBASTA,
  DURACION_TURNO,
  enTurno,
  ESPERA_DESCONEXION,
  exigir,
  alquilerDe,
  cartaDe,
  fortunaNeta,
  grupoEdificado,
  HOTEL,
  interrupcionActual,
  jugadorDe,
  maximoReunible,
  planificarConstruccion,
  precioConstruido,
  RONDAS_SUBASTA,
  situacion,
  terrenoDe,
  terrenosDelGrupo,
  tituloDe,
  titulosDe,
  VENTANA_COBRO,
  vivos,
} from './consultas';
import {
  CASAS_BANCO,
  costoLevantarHipoteca,
  DINERO_INICIAL,
  HOTELES_BANCO,
  interesHipoteca,
  MULTA_CARCEL,
  PAGO_SALIDA,
  UNIDAD_MINIMA,
  valorHipoteca,
} from './dinero';
import { POSICION_CARCEL, TABLERO, TITULOS } from './tablero';
import { tiempoDeVer } from './tiempos';
import type {
  Accion,
  Config,
  Contexto,
  Estado,
  Evento,
  Grupo,
  Interrupcion,
  Jugador,
  Mazo,
  ParteTrato,
  PedidoCasas,
  Trato,
} from './tipos';

/** Partida abierta para modificar: una copia del estado más lo que va ocurriendo. */
interface Mesa extends Contexto {
  e: Estado;
  eventos: Evento[];
}

export interface Resultado {
  estado: Estado;
  eventos: Evento[];
}

const CONFIG_INICIAL: Config = { cobroAlquiler: 'reclamo', limiteMinutos: null };

// ---------------------------------------------------------------------------
// Entrada
// ---------------------------------------------------------------------------

export function crearPartida(
  participantes: ReadonlyArray<{ id: string; nombre: string }>,
  ctx: Contexto,
  config: Partial<Config> = {},
): Resultado {
  exigir(participantes.length >= 2 && participantes.length <= 6, 'Se juega de 2 a 6 jugadores');
  exigir(
    new Set(participantes.map((p) => p.id)).size === participantes.length,
    'Hay jugadores repetidos',
  );
  const completa: Config = { ...CONFIG_INICIAL, ...config };
  const eventos: Evento[] = [];
  const primero = sortearPrimero(participantes.map((p) => p.id), ctx, eventos);
  const desde = participantes.findIndex((p) => p.id === primero);
  const enOrden = [...participantes.slice(desde), ...participantes.slice(0, desde)];

  const estado: Estado = {
    config: completa,
    jugadores: enOrden.map(({ id, nombre }) => ({
      id,
      nombre,
      efectivo: DINERO_INICIAL,
      posicion: 0,
      preso: false,
      intentosCarcel: 0,
      cartasLibre: [],
      quebrado: false,
      desconectadoDesde: null,
    })),
    titulos: Object.fromEntries(
      TITULOS.map((t) => [t.numero, { dueno: null, hipotecado: false, nivel: 0 }]),
    ),
    banco: { casas: CASAS_BANCO, hoteles: HOTELES_BANCO },
    mazos: { caja: barajar(CARTAS.caja.length, ctx), cuenta: barajar(CARTAS.cuenta.length, ctx) },
    turno: 0,
    dobles: 0,
    dados: null,
    fase: { tipo: 'tirar' },
    interrupciones: [],
    turnoVence: ctx.ahora + DURACION_TURNO,
    turnoRestante: DURACION_TURNO,
    partidaVence:
      completa.limiteMinutos === null ? null : ctx.ahora + completa.limiteMinutos * 60_000,
    alquileres: [],
    pantallaHasta: ctx.ahora,
    tratos: [],
    comercioAbierto: false,
    proximoId: 1,
  };
  eventos.push({ tipo: 'turno', jugador: primero });
  return { estado, eventos };
}

/** Aplica una acción sobre una copia. Lanza `ErrorRegla` si no está permitida. */
export function aplicar(estado: Estado, accion: Accion, ctx: Contexto): Resultado {
  const m: Mesa = { e: structuredClone(estado), eventos: [], ahora: ctx.ahora, azar: ctx.azar };
  if (accion.tipo === 'reloj') {
    correrReloj(m);
    esperarPantalla(m, estado);
    return { estado: m.e, eventos: m.eventos };
  }

  exigir(m.e.fase.tipo !== 'terminada', 'La partida ya terminó');
  const jugador = jugadorDe(m.e, accion.jugador);
  exigir(!jugador.quebrado, 'Ya quedaste fuera de la partida');

  if (accion.tipo === 'desconectar') {
    jugador.desconectadoDesde ??= m.ahora;
    noEsperarCasasDe(m, jugador.id);
  } else if (accion.tipo === 'reconectar') {
    jugador.desconectadoDesde = null;
  } else {
    exigir((interrupcionActual(m.e)?.vence ?? m.e.turnoVence) > m.ahora, 'Se terminó el tiempo');
    ejecutar(m, jugador, accion);
  }
  normalizar(m);
  esperarPantalla(m, estado);
  return { estado: m.e, eventos: m.eventos };
}

/**
 * El minuto de quien juega (o de quien quedó debiendo) no corre mientras ruedan los dados, camina la ficha y
 * se lee la carta. Las subastas y el aviso de casas sí corren: la pantalla los muestra antes.
 */
function esperarPantalla(m: Mesa, antes: Estado): void {
  const demora = tiempoDeVer(m.eventos, antes.jugadores);
  // Las pantallas muestran las jugadas una tras otra: el dueño ve su botón recién cuando terminó todo lo anterior.
  m.e.pantallaHasta = Math.max(m.e.pantallaHasta, m.ahora) + demora;
  for (const evento of m.eventos) {
    if (evento.tipo === 'alquilerPendiente') evento.alquiler.vence = m.e.pantallaHasta + VENTANA_COBRO;
  }
  const actual = interrupcionActual(m.e);
  if (!actual) m.e.turnoVence += demora;
  else if (actual.tipo === 'deuda') actual.vence += demora;
}

type AccionDeJuego = Exclude<Accion, { tipo: 'reloj' | 'desconectar' | 'reconectar' }>;

function ejecutar(m: Mesa, j: Jugador, a: AccionDeJuego): void {
  switch (a.tipo) {
    case 'tirar':
      exigirTurno(m, j, 'tirar');
      exigir(!cobroEnEspera(m.e, j.id, m.ahora), 'Esperá un momento: el dueño de la propiedad todavía puede cobrar');
      return tirar(m, j);
    case 'pagarMulta':
      exigirTurno(m, j, 'tirar');
      exigir(j.preso, 'No estás en la cárcel');
      exigir(j.efectivo >= MULTA_CARCEL, 'No te alcanza para la multa');
      transferir(m, j.id, null, MULTA_CARCEL, 'multa de la cárcel');
      return liberar(m, j);
    case 'usarCartaLibre': {
      exigirTurno(m, j, 'tirar');
      exigir(j.preso, 'No estás en la cárcel');
      const mazo = j.cartasLibre.shift();
      exigir(mazo, 'No tenés esa carta');
      devolverCartaLibre(m.e, mazo);
      return liberar(m, j);
    }
    case 'comprar': {
      exigirTurno(m, j, 'comprar');
      const { titulo } = fase(m, 'comprar');
      const { precio } = tituloDe(titulo);
      exigir(j.efectivo >= precio, 'No te alcanza para comprarla');
      m.e.fase = trasMover(m.e);
      return adjudicar(m, j.id, titulo, precio);
    }
    case 'rechazarCompra':
      exigirTurno(m, j, 'comprar');
      return rechazarCompra(m);
    case 'elegirCarta':
      exigirTurno(m, j, 'elegirCarta');
      return elegirCarta(m, j, a.opcion);
    case 'terminarTurno':
      exigirTurno(m, j, 'fin');
      return pasarTurno(m);
    case 'ofertar':
      return ofertar(m, j, a.monto);
    case 'salirDeSubasta':
      return salirDeSubasta(m, j);
    case 'reclamarAlquiler': {
      exigirSinInterrupcion(m);
      const i = m.e.alquileres.findIndex((x) => x.id === a.alquiler && x.dueno === j.id);
      exigir(i >= 0, 'Ese alquiler ya no se puede reclamar');
      const [alquiler] = m.e.alquileres.splice(i, 1);
      return cobrar(m, alquiler!.deudor, j.id, alquiler!.monto, 'alquiler');
    }
    case 'construir':
      return construir(m, j, a.titulos);
    case 'pedirCasas': {
      const aviso = interrupcion(m, 'avisoCasas');
      exigir(aviso.esperando.includes(j.id), 'Ya contestaste');
      exigirPedidoDeCasas(m, j, a.titulos);
      aviso.pedidos.push({ jugador: j.id, titulos: [...a.titulos] });
      return noEsperarCasasDe(m, j.id);
    }
    case 'noPedirCasas':
      exigir(interrupcion(m, 'avisoCasas').esperando.includes(j.id), 'Ya contestaste');
      return noEsperarCasasDe(m, j.id);
    case 'venderCasa': {
      exigirGestion(m, j);
      const terreno = terrenoDe(a.titulo);
      const { dueno, nivel } = situacion(m.e, a.titulo);
      exigir(dueno === j.id, 'Ese terreno no es tuyo');
      exigir(nivel > 0, 'Ese terreno no tiene casas');
      const niveles = terrenosDelGrupo(terreno.grupo).map((t) => situacion(m.e, t.numero).nivel);
      exigir(!niveles.includes(HOTEL), 'Si hay un hotel se vende todo lo construido en el grupo');
      exigir(nivel === Math.max(...niveles), 'Hay que vender parejo en todo el grupo');
      return venderCasa(m, j, a.titulo);
    }
    case 'venderGrupo':
      exigirGestion(m, j);
      return venderGrupo(m, j, a.grupo);
    case 'hipotecar':
      exigirGestion(m, j);
      return hipotecar(m, j, a.titulo);
    case 'levantarHipoteca': {
      exigirSinInterrupcion(m);
      const s = situacion(m.e, a.titulo);
      exigir(s.dueno === j.id && s.hipotecado, 'No tenés esa hipoteca');
      const costo = costoLevantarHipoteca(tituloDe(a.titulo).precio);
      exigir(j.efectivo >= costo, 'No te alcanza para levantarla');
      return levantarHipoteca(m, j, a.titulo, costo);
    }
    case 'resolverHerencia':
      return resolverHerencia(m, j, a.titulo, a.levantar);
    case 'declararQuiebra': {
      const deuda = interrupcion(m, 'deuda');
      exigir(deuda.deudor === j.id, 'No tenés una deuda pendiente');
      exigir(maximoReunible(m.e, j.id) < deuda.monto, 'Todavía podés reunir el dinero');
      return quebrar(m, j, deuda.acreedor);
    }
    case 'proponerTrato': {
      exigirComercio(m);
      const trato: Trato = {
        id: m.e.proximoId++,
        de: j.id,
        a: a.a,
        ofrece: structuredClone(a.ofrece),
        pide: structuredClone(a.pide),
      };
      exigirTrato(m.e, trato);
      m.e.tratos = m.e.tratos.filter((t) => t.de !== trato.de || t.a !== trato.a);
      m.e.tratos.push(trato);
      m.eventos.push({ tipo: 'trato', trato });
      return;
    }
    case 'aceptarTrato': {
      exigirComercio(m);
      const trato = m.e.tratos.find((t) => t.id === a.trato && t.a === j.id);
      exigir(trato, 'Ese trato ya no está disponible');
      exigirTrato(m.e, trato);
      entregar(m, trato.de, trato.a, trato.ofrece);
      entregar(m, trato.a, trato.de, trato.pide);
      m.e.tratos = m.e.tratos.filter((t) => t !== trato);
      return;
    }
    case 'cancelarTrato': {
      const i = m.e.tratos.findIndex((t) => t.id === a.trato && (t.a === j.id || t.de === j.id));
      exigir(i >= 0, 'Ese trato ya no está disponible');
      m.e.tratos.splice(i, 1);
      return;
    }
    default: {
      const desconocida: never = a;
      exigir(false, `Acción desconocida: ${JSON.stringify(desconocida)}`);
    }
  }
}

// ---------------------------------------------------------------------------
// Permisos
// ---------------------------------------------------------------------------

function fase<T extends Estado['fase']['tipo']>(m: Mesa, tipo: T) {
  exigir(m.e.fase.tipo === tipo, 'No es momento de hacer eso');
  return m.e.fase as Extract<Estado['fase'], { tipo: T }>;
}

function interrupcion<T extends Interrupcion['tipo']>(m: Mesa, tipo: T) {
  const actual = interrupcionActual(m.e);
  exigir(actual?.tipo === tipo, 'No es momento de hacer eso');
  return actual as Extract<Interrupcion, { tipo: T }>;
}

function exigirSinInterrupcion(m: Mesa): void {
  exigir(!interrupcionActual(m.e), 'Esperá a que se resuelva lo que está en curso');
}

function exigirTurno(m: Mesa, j: Jugador, tipo: Estado['fase']['tipo']): void {
  exigirSinInterrupcion(m);
  exigir(enTurno(m.e).id === j.id, 'No es tu turno');
  fase(m, tipo);
}

/** Vender e hipotecar: en cualquier momento, salvo mientras se resuelve algo de otros. */
function exigirGestion(m: Mesa, j: Jugador): void {
  const actual = interrupcionActual(m.e);
  const propia =
    (actual?.tipo === 'deuda' && actual.deudor === j.id) ||
    (actual?.tipo === 'herencia' && actual.jugador === j.id);
  exigir(!actual || propia, 'Esperá a que se resuelva lo que está en curso');
}

function exigirComercio(m: Mesa): void {
  const actual = interrupcionActual(m.e);
  exigir(!actual || actual.tipo === 'deuda', 'Esperá a que se resuelva lo que está en curso');
}

// ---------------------------------------------------------------------------
// Dinero
// ---------------------------------------------------------------------------

function transferir(
  m: Mesa,
  de: string | null,
  a: string | null,
  monto: number,
  motivo: string,
): void {
  if (monto === 0) return;
  if (de !== null) jugadorDe(m.e, de).efectivo -= monto;
  if (a !== null) jugadorDe(m.e, a).efectivo += monto;
  m.eventos.push({ tipo: 'pago', de, a, monto, motivo });
}

/** Cobra ya si alcanza el efectivo; si no, abre una deuda que frena la partida. */
function cobrar(
  m: Mesa,
  deudor: string,
  acreedor: string | null,
  monto: number,
  motivo: string,
  avanzarDespues: number | null = null,
): void {
  if (jugadorDe(m.e, deudor).efectivo < monto) {
    interrumpir(m, { tipo: 'deuda', deudor, acreedor, monto, avanzarDespues, vence: 0 });
    return;
  }
  transferir(m, deudor, acreedor, monto, motivo);
  if (avanzarDespues !== null) avanzar(m, jugadorDe(m.e, deudor), avanzarDespues);
}

/** Vende e hipoteca lo justo para llegar al monto. */
function reunir(m: Mesa, j: Jugador, monto: number): void {
  while (j.efectivo < monto) {
    const libres = titulosDe(m.e, j.id).filter((t) => !situacion(m.e, t.numero).hipotecado);
    const hipotecable = libres.find((t) => t.tipo !== 'terreno' || !grupoEdificado(m.e, t.grupo));
    if (hipotecable) {
      hipotecar(m, j, hipotecable.numero);
      continue;
    }
    const edificados = libres
      .filter((t) => t.tipo === 'terreno')
      .sort((a, b) => situacion(m.e, b.numero).nivel - situacion(m.e, a.numero).nivel);
    const mayor = edificados[0];
    exigir(mayor, 'No queda nada para vender');
    if (situacion(m.e, mayor.numero).nivel === HOTEL) venderGrupo(m, j, mayor.grupo);
    else venderCasa(m, j, mayor.numero);
  }
}

// ---------------------------------------------------------------------------
// Turno y movimiento
// ---------------------------------------------------------------------------

const dado = (ctx: Contexto): number => 1 + Math.floor(ctx.azar() * 6);

function sortearPrimero(ids: string[], ctx: Contexto, eventos: Evento[]): string {
  let candidatos = ids;
  while (candidatos.length > 1) {
    const tiradas = candidatos.map((jugador) => {
      const dados: [number, number] = [dado(ctx), dado(ctx)];
      eventos.push({ tipo: 'dados', jugador, dados });
      return { jugador, suma: dados[0] + dados[1] };
    });
    const mayor = Math.max(...tiradas.map((t) => t.suma));
    candidatos = tiradas.filter((t) => t.suma === mayor).map((t) => t.jugador);
  }
  return candidatos[0]!;
}

function barajar(cantidad: number, ctx: Contexto): number[] {
  const mazo = Array.from({ length: cantidad }, (_, i) => i);
  for (let i = mazo.length - 1; i > 0; i--) {
    const k = Math.floor(ctx.azar() * (i + 1));
    [mazo[i], mazo[k]] = [mazo[k]!, mazo[i]!];
  }
  return mazo;
}

const trasMover = (e: Estado): Estado['fase'] => ({ tipo: e.dobles > 0 ? 'tirar' : 'fin' });

function pasarTurno(m: Mesa): void {
  const { e } = m;
  if (e.partidaVence !== null && m.ahora >= e.partidaVence) {
    const fortunas = vivos(e).map((j) => ({ id: j.id, total: fortunaNeta(e, j.id) }));
    const mayor = Math.max(...fortunas.map((f) => f.total));
    terminar(m, fortunas.filter((f) => f.total === mayor).map((f) => f.id));
    return;
  }
  do e.turno = (e.turno + 1) % e.jugadores.length;
  while (enTurno(e).quebrado);
  e.dobles = 0;
  e.fase = { tipo: 'tirar' };
  e.turnoVence = m.ahora + DURACION_TURNO;
  e.turnoRestante = DURACION_TURNO;
  m.eventos.push({ tipo: 'turno', jugador: enTurno(e).id });
}

function terminar(m: Mesa, ganadores: string[]): void {
  m.e.fase = { tipo: 'terminada', ganadores };
  m.e.interrupciones = [];
  m.e.alquileres = [];
  m.e.tratos = [];
  m.eventos.push({ tipo: 'fin', ganadores });
}

function tirar(m: Mesa, j: Jugador): void {
  const { e } = m;
  // Al tirar otro jugador se pierden los alquileres que nadie reclamó.
  e.alquileres = e.alquileres.filter((a) => a.deudor === j.id);
  const dados: [number, number] = [dado(m), dado(m)];
  const suma = dados[0] + dados[1];
  const doble = dados[0] === dados[1];
  e.dados = dados;
  m.eventos.push({ tipo: 'dados', jugador: j.id, dados });

  if (j.preso) {
    e.dobles = 0;
    e.fase = { tipo: 'fin' };
    if (doble) {
      liberar(m, j);
      avanzar(m, j, suma);
    } else if (++j.intentosCarcel === 3) {
      liberar(m, j);
      cobrar(m, j.id, null, MULTA_CARCEL, 'multa de la cárcel', suma);
    }
    return;
  }

  e.dobles = doble ? e.dobles + 1 : 0;
  if (e.dobles === 3) return encarcelar(m, j);
  if (doble) e.turnoVence = m.ahora + DURACION_TURNO;
  e.fase = trasMover(e);
  avanzar(m, j, suma);
}

function avanzar(m: Mesa, j: Jugador, casillas: number): void {
  irA(m, j, (j.posicion + casillas) % TABLERO.length);
}

/** Avanza hasta la posición, cobra la Salida si pasa o cae en ella y resuelve la casilla. */
function irA(m: Mesa, j: Jugador, posicion: number): void {
  const pasaPorSalida = posicion <= j.posicion;
  j.posicion = posicion;
  m.eventos.push({ tipo: 'movimiento', jugador: j.id, posicion });
  if (pasaPorSalida) {
    m.eventos.push({ tipo: 'salida', jugador: j.id });
    transferir(m, null, j.id, PAGO_SALIDA, 'paso por Salida');
  }
  resolverCasilla(m, j);
}

function resolverCasilla(m: Mesa, j: Jugador): void {
  const casilla = TABLERO[j.posicion]!;
  switch (casilla.tipo) {
    case 'salida':
    case 'carcel':
    case 'estacionamiento':
      return;
    case 'vayaCarcel':
      return encarcelar(m, j);
    case 'impuesto':
      return cobrar(m, j.id, null, casilla.monto, casilla.nombre);
    case 'carta':
      return sacarCarta(m, j, casilla.mazo);
    case 'titulo':
      return caerEnTitulo(m, j, casilla.titulo);
  }
}

function caerEnTitulo(m: Mesa, j: Jugador, titulo: number): void {
  const { e } = m;
  const { dueno } = situacion(e, titulo);
  if (dueno === null) {
    e.fase = { tipo: 'comprar', titulo };
    return;
  }
  if (dueno === j.id) return;
  const [a, b] = e.dados!;
  const monto = alquilerDe(e, titulo, a + b);
  if (monto === 0) return;
  if (e.config.cobroAlquiler === 'automatico') {
    return cobrar(m, j.id, dueno, monto, 'alquiler');
  }
  const alquiler = { id: e.proximoId++, titulo, dueno, deudor: j.id, monto, vence: 0 };
  e.alquileres.push(alquiler);
  m.eventos.push({ tipo: 'alquilerPendiente', alquiler });
}

function encarcelar(m: Mesa, j: Jugador): void {
  j.posicion = POSICION_CARCEL;
  j.preso = true;
  j.intentosCarcel = 0;
  m.e.dobles = 0;
  m.e.fase = { tipo: 'fin' };
  m.eventos.push({ tipo: 'preso', jugador: j.id });
}

function liberar(m: Mesa, j: Jugador): void {
  j.preso = false;
  j.intentosCarcel = 0;
  m.eventos.push({ tipo: 'libre', jugador: j.id });
}

// ---------------------------------------------------------------------------
// Cartas
// ---------------------------------------------------------------------------

function sacarCarta(m: Mesa, j: Jugador, mazo: Mazo): void {
  const indice = m.e.mazos[mazo].shift()!;
  const { efecto } = cartaDe(mazo, indice);
  m.eventos.push({ tipo: 'carta', jugador: j.id, mazo, carta: indice });
  if (efecto.tipo === 'libreDeCarcel') {
    j.cartasLibre.push(mazo);
    return;
  }
  m.e.mazos[mazo].push(indice);

  switch (efecto.tipo) {
    case 'cobrar':
      return transferir(m, null, j.id, efecto.monto, 'carta');
    case 'pagar':
      return cobrar(m, j.id, null, efecto.monto, 'carta');
    case 'cobrarACadaUno':
      for (const otro of vivos(m.e)) {
        if (otro.id !== j.id) cobrar(m, otro.id, j.id, efecto.monto, 'carta');
      }
      return;
    case 'reparar': {
      const niveles = titulosDe(m.e, j.id).map((t) => situacion(m.e, t.numero).nivel);
      const monto = niveles.reduce(
        (suma, n) => suma + (n === HOTEL ? efecto.hotel : n * efecto.casa),
        0,
      );
      return cobrar(m, j.id, null, monto, 'reparaciones');
    }
    case 'irATitulo':
      return irA(
        m,
        j,
        TABLERO.findIndex((c) => c.tipo === 'titulo' && c.titulo === efecto.titulo),
      );
    case 'irASalida':
      return irA(m, j, 0);
    case 'irACarcel':
      return encarcelar(m, j);
    case 'retroceder':
      // Ir hacia atrás nunca cobra la Salida.
      j.posicion = (j.posicion - efecto.casillas + TABLERO.length) % TABLERO.length;
      m.eventos.push({ tipo: 'movimiento', jugador: j.id, posicion: j.posicion });
      return resolverCasilla(m, j);
    case 'elegir':
      m.e.fase = { tipo: 'elegirCarta', monto: efecto.monto };
      return;
  }
}

function elegirCarta(m: Mesa, j: Jugador, opcion: 'carta' | 'pagar'): void {
  const { monto } = fase(m, 'elegirCarta');
  m.e.fase = trasMover(m.e);
  if (opcion === 'carta') sacarCarta(m, j, 'caja');
  else cobrar(m, j.id, null, monto, 'carta');
}

function devolverCartaLibre(e: Estado, mazo: Mazo): void {
  e.mazos[mazo].push(CARTAS[mazo].findIndex((c) => c.efecto.tipo === 'libreDeCarcel'));
}

// ---------------------------------------------------------------------------
// Compra y subasta
// ---------------------------------------------------------------------------

function adjudicar(m: Mesa, jugador: string, titulo: number, monto: number): void {
  transferir(m, jugador, null, monto, 'compra');
  situacion(m.e, titulo).dueno = jugador;
  m.eventos.push({ tipo: 'titulo', jugador, titulo, monto });
  if (TITULOS.every((t) => situacion(m.e, t.numero).dueno !== null)) m.e.comercioAbierto = true;
}

function rechazarCompra(m: Mesa): void {
  const { titulo } = fase(m, 'comprar');
  m.e.fase = trasMover(m.e);
  subastar(m, [titulo]);
}

function subastar(m: Mesa, titulos: number[]): void {
  const [titulo, ...cola] = titulos;
  if (titulo === undefined) return;
  interrumpir(m, { tipo: 'subasta', titulo, cola, ronda: 1, mejor: null, fuera: [], vence: 0 });
  m.eventos.push({ tipo: 'subasta', titulo, ronda: 1 });
}

type EnSubasta = Extract<Interrupcion, { tipo: 'subasta' | 'subastaCasa' }>;

/** La subasta en curso, si este jugador todavía participa. */
function subastaDe(m: Mesa, j: Jugador): EnSubasta {
  const subasta = interrupcionActual(m.e);
  exigir(
    subasta?.tipo === 'subasta' || subasta?.tipo === 'subastaCasa',
    'No hay ninguna subasta en curso',
  );
  exigir(!subasta.fuera.includes(j.id), 'Ya quedaste fuera de esta subasta');
  return subasta;
}

function ofertar(m: Mesa, j: Jugador, monto: number): void {
  const subasta = subastaDe(m, j);
  exigir(
    Number.isSafeInteger(monto) && monto > 0 && monto % UNIDAD_MINIMA === 0,
    'La oferta debe ser múltiplo de Gs. 500',
  );
  exigir(subasta.mejor?.jugador !== j.id, 'Tu oferta ya es la más alta');
  exigir(monto > (subasta.mejor?.monto ?? 0), 'Tenés que superar la oferta actual');
  exigir(monto <= j.efectivo, 'No tenés ese efectivo');
  if (subasta.tipo === 'subastaCasa') {
    const pedido = subasta.pedidos.find((p) => p.jugador === j.id);
    exigir(pedido, 'No pediste casas');
    exigir(
      monto >= terrenoDe(pedido.titulos[0]!).costoConstruccion,
      'La oferta no puede ser menor al precio de la casa',
    );
  }
  subasta.mejor = { jugador: j.id, monto };
  subasta.vence = m.ahora + DURACION_SUBASTA;
  m.eventos.push({ tipo: 'oferta', jugador: j.id, monto });
}

function salirDeSubasta(m: Mesa, j: Jugador): void {
  const subasta = subastaDe(m, j);
  exigir(subasta.mejor?.jugador !== j.id, 'Tu oferta es la más alta: no podés salir');
  exigir(postores(m.e, subasta).includes(j.id), 'No pediste casas');
  subasta.fuera.push(j.id);
  m.eventos.push({ tipo: 'fueraDeSubasta', jugador: j.id });
}

/** Se cae la mejor oferta: quienes habían quedado afuera vuelven a poder ofertar. */
function anularOferta(m: Mesa, subasta: EnSubasta): void {
  subasta.mejor = null;
  subasta.fuera = [];
  subasta.vence = m.ahora + DURACION_SUBASTA;
}

/** Quienes todavía pueden ofertar, incluido el que va ganando. */
function postores(e: Estado, subasta: EnSubasta): string[] {
  const todos =
    subasta.tipo === 'subasta' ? vivos(e).map((j) => j.id) : subasta.pedidos.map((p) => p.jugador);
  return todos.filter((id) => !subasta.fuera.includes(id));
}

/** Nadie más puede cambiar el resultado: no hace falta esperar el reloj. */
function subastaDecidida(e: Estado, subasta: EnSubasta): boolean {
  return postores(e, subasta).every((id) => id === subasta.mejor?.jugador);
}

// ---------------------------------------------------------------------------
// Construcciones
// ---------------------------------------------------------------------------

function edificar(m: Mesa, jugador: string, titulo: number, precio: number): void {
  const s = situacion(m.e, titulo);
  transferir(m, jugador, null, precio, 'construcción');
  s.nivel++;
  if (s.nivel === HOTEL) {
    m.e.banco.hoteles--;
    m.e.banco.casas += HOTEL - 1;
  } else {
    m.e.banco.casas--;
  }
  m.eventos.push({ tipo: 'construccion', jugador, titulo, nivel: s.nivel });
}

function construir(m: Mesa, j: Jugador, titulos: number[]): void {
  exigirSinInterrupcion(m);
  const plan = planificarConstruccion(m.e, j.id, titulos);
  if (plan.hoteles > 0) {
    exigir(plan.casas === 0, 'Comprá primero las casas y después los hoteles');
    exigir(plan.hoteles <= m.e.banco.hoteles, 'El banco no tiene suficientes hoteles');
    exigir(plan.costo <= j.efectivo, 'No te alcanza para construir');
    for (const t of titulos) edificar(m, j.id, t, terrenoDe(t).costoConstruccion);
    return;
  }

  exigirPedidoDeCasas(m, j, titulos);
  const interesados = vivos(m.e)
    .filter((o) => o.id !== j.id && o.desconectadoDesde === null)
    .map((o) => ({ id: o.id, casas: casasPosibles(m.e, o.id) }))
    .filter((o) => o.casas > 0);
  const demanda = interesados.reduce((suma, o) => suma + o.casas, plan.casas);
  const pedidos = [{ jugador: j.id, titulos: [...titulos] }];
  if (interesados.length === 0 || demanda <= m.e.banco.casas) return repartirCasas(m, pedidos);
  interrumpir(m, {
    tipo: 'avisoCasas',
    pedidos,
    esperando: interesados.map((o) => o.id),
    vence: 0,
  });
}

function exigirPedidoDeCasas(m: Mesa, j: Jugador, titulos: number[]): void {
  const plan = planificarConstruccion(m.e, j.id, titulos);
  exigir(plan.hoteles === 0, 'Comprá primero las casas y después los hoteles');
  exigir(plan.casas <= m.e.banco.casas, 'El banco no tiene suficientes casas');
  exigir(plan.costo <= j.efectivo, 'No te alcanza para construir');
}

function noEsperarCasasDe(m: Mesa, id: string): void {
  for (const i of m.e.interrupciones) {
    if (i.tipo === 'avisoCasas') i.esperando = i.esperando.filter((x) => x !== id);
  }
}

/** Entrega las casas pedidas si alcanzan; si no, subasta la siguiente. */
function repartirCasas(m: Mesa, todos: PedidoCasas[]): void {
  const { banco } = m.e;
  const pedidos = todos
    .map((p) => {
      let resto = jugadorDe(m.e, p.jugador).efectivo;
      const pagables = p.titulos.findIndex((t) => (resto -= terrenoDe(t).costoConstruccion) < 0);
      return { ...p, titulos: pagables < 0 ? p.titulos : p.titulos.slice(0, pagables) };
    })
    .filter((p) => p.titulos.length > 0);
  if (pedidos.length === 0 || banco.casas === 0) return;

  const total = pedidos.reduce((suma, p) => suma + p.titulos.length, 0);
  if (pedidos.length > 1 && total > banco.casas) {
    interrumpir(m, { tipo: 'subastaCasa', pedidos, ronda: 1, mejor: null, fuera: [], vence: 0 });
    return;
  }
  for (const p of pedidos) {
    for (const t of p.titulos.slice(0, banco.casas)) {
      edificar(m, p.jugador, t, terrenoDe(t).costoConstruccion);
    }
  }
}

function venderCasa(m: Mesa, j: Jugador, titulo: number): void {
  const s = situacion(m.e, titulo);
  s.nivel--;
  m.e.banco.casas++;
  transferir(m, null, j.id, terrenoDe(titulo).costoConstruccion / 2, 'venta de casa');
  m.eventos.push({ tipo: 'construccion', jugador: j.id, titulo, nivel: s.nivel });
}

function venderGrupo(m: Mesa, j: Jugador, grupo: Grupo): void {
  const terrenos = terrenosDelGrupo(grupo).filter((t) => {
    const s = situacion(m.e, t.numero);
    return s.dueno === j.id && s.nivel > 0;
  });
  exigir(terrenos.length > 0, 'No tenés construcciones en ese grupo');
  for (const t of terrenos) {
    transferir(m, null, j.id, precioConstruido(m.e, t) / 2, 'venta de construcciones');
    demoler(m.e, t.numero);
    m.eventos.push({ tipo: 'construccion', jugador: j.id, titulo: t.numero, nivel: 0 });
  }
}

/** Devuelve al banco las casas o el hotel de un terreno. */
function demoler(e: Estado, titulo: number): void {
  const s = situacion(e, titulo);
  if (s.nivel === HOTEL) e.banco.hoteles++;
  else e.banco.casas += s.nivel;
  s.nivel = 0;
}

// ---------------------------------------------------------------------------
// Hipotecas
// ---------------------------------------------------------------------------

function hipotecar(m: Mesa, j: Jugador, numero: number): void {
  const titulo = tituloDe(numero);
  const s = situacion(m.e, numero);
  exigir(s.dueno === j.id, 'Esa propiedad no es tuya');
  exigir(!s.hipotecado, 'Ya está hipotecada');
  exigir(
    titulo.tipo !== 'terreno' || !grupoEdificado(m.e, titulo.grupo),
    'Primero vendé las construcciones del grupo',
  );
  s.hipotecado = true;
  transferir(m, null, j.id, valorHipoteca(titulo.precio), 'hipoteca');
  m.eventos.push({ tipo: 'hipoteca', jugador: j.id, titulo: numero, hipotecado: true });
}

function levantarHipoteca(m: Mesa, j: Jugador, titulo: number, costo: number): void {
  transferir(m, j.id, null, costo, 'levantar hipoteca');
  situacion(m.e, titulo).hipotecado = false;
  m.eventos.push({ tipo: 'hipoteca', jugador: j.id, titulo, hipotecado: false });
}

function resolverHerencia(m: Mesa, j: Jugador, titulo: number, levantar: boolean): void {
  const herencia = interrupcion(m, 'herencia');
  exigir(
    herencia.jugador === j.id && herencia.titulos.includes(titulo),
    'No tenés que resolver esa hipoteca',
  );
  const { precio } = tituloDe(titulo);
  if (levantar) {
    const costo = costoLevantarHipoteca(precio);
    exigir(j.efectivo >= costo, 'No te alcanza para levantarla');
    levantarHipoteca(m, j, titulo, costo);
  }
  herencia.titulos = herencia.titulos.filter((t) => t !== titulo);
  if (!levantar) cobrar(m, j.id, null, interesHipoteca(precio), 'interés de hipoteca');
}

// ---------------------------------------------------------------------------
// Tratos entre jugadores
// ---------------------------------------------------------------------------

function exigirTrato(e: Estado, t: Trato): void {
  exigir(t.de !== t.a, 'No podés tratar con vos mismo');
  exigirParte(e, t.de, t.ofrece);
  exigirParte(e, t.a, t.pide);
  const partes = [t.ofrece, t.pide];
  exigir(
    partes.some((p) => p.titulos.length > 0 || p.cartasLibre > 0),
    'Los jugadores no pueden prestarse ni regalarse dinero',
  );
}

function exigirParte(e: Estado, id: string, parte: ParteTrato): void {
  const j = jugadorDe(e, id);
  exigir(!j.quebrado, 'Ese jugador ya quedó fuera');
  exigir(
    Number.isSafeInteger(parte.efectivo) &&
      parte.efectivo >= 0 &&
      parte.efectivo % UNIDAD_MINIMA === 0,
    'El efectivo debe ser múltiplo de Gs. 500',
  );
  exigir(parte.efectivo <= j.efectivo, 'No alcanza el efectivo para ese trato');
  exigir(
    Number.isSafeInteger(parte.cartasLibre) &&
      parte.cartasLibre >= 0 &&
      parte.cartasLibre <= j.cartasLibre.length,
    'No hay tantas cartas para salir de la cárcel',
  );
  exigir(new Set(parte.titulos).size === parte.titulos.length, 'Hay títulos repetidos');
  exigir(
    parte.titulos.length === 0 || e.comercioAbierto,
    'Se comercia recién cuando el banco vendió todos los títulos',
  );
  for (const numero of parte.titulos) {
    const titulo = tituloDe(numero);
    const s = situacion(e, numero);
    exigir(s.dueno === id, 'Uno de los títulos cambió de dueño');
    exigir(!s.hipotecado, 'No se comercian propiedades hipotecadas');
    exigir(
      titulo.tipo !== 'terreno' || !grupoEdificado(e, titulo.grupo),
      'No se comercian terrenos de un grupo con construcciones',
    );
  }
}

function entregar(m: Mesa, de: string, a: string, parte: ParteTrato): void {
  transferir(m, de, a, parte.efectivo, 'trato');
  for (const titulo of parte.titulos) {
    situacion(m.e, titulo).dueno = a;
    m.eventos.push({ tipo: 'titulo', jugador: a, titulo, monto: 0 });
  }
  const cartas = jugadorDe(m.e, de).cartasLibre.splice(0, parte.cartasLibre);
  jugadorDe(m.e, a).cartasLibre.push(...cartas);
}

// ---------------------------------------------------------------------------
// Quiebra
// ---------------------------------------------------------------------------

function quebrar(m: Mesa, j: Jugador, acreedor: string | null): void {
  const { e } = m;
  const titulos = titulosDe(e, j.id);
  let construido = 0;
  for (const t of titulos) {
    if (t.tipo !== 'terreno') continue;
    construido += precioConstruido(e, t) / 2;
    demoler(e, t.numero);
  }
  m.eventos.push({ tipo: 'quiebra', jugador: j.id, acreedor });
  transferir(m, j.id, acreedor, j.efectivo, 'quiebra');
  if (acreedor !== null) transferir(m, null, acreedor, construido, 'construcciones');

  const heredadas: number[] = [];
  for (const { numero } of titulos) {
    const s = situacion(e, numero);
    s.dueno = acreedor;
    if (acreedor === null) s.hipotecado = false;
    else if (s.hipotecado) heredadas.push(numero);
  }
  if (acreedor !== null) jugadorDe(e, acreedor).cartasLibre.push(...j.cartasLibre);
  else j.cartasLibre.forEach((mazo) => devolverCartaLibre(e, mazo));
  j.cartasLibre = [];
  j.quebrado = true;
  j.preso = false;

  e.alquileres = e.alquileres.filter((a) => a.dueno !== j.id && a.deudor !== j.id);
  e.tratos = e.tratos.filter((t) => t.de !== j.id && t.a !== j.id);
  sacarDeInterrupciones(m, j.id);

  const quedan = vivos(e);
  if (quedan.length === 1) return terminar(m, [quedan[0]!.id]);
  if (enTurno(e).id === j.id) pasarTurno(m);
  if (e.fase.tipo === 'terminada') return;
  if (heredadas.length > 0) {
    interrumpir(m, { tipo: 'herencia', jugador: acreedor!, titulos: heredadas, vence: 0 });
  }
  if (acreedor === null) subastar(m, titulos.map((t) => t.numero));
}

function sacarDeInterrupciones(m: Mesa, id: string): void {
  const antes = interrupcionActual(m.e);
  noEsperarCasasDe(m, id);
  m.e.interrupciones = m.e.interrupciones.filter((i) => {
    if (i.tipo === 'deuda') return i.deudor !== id && i.acreedor !== id;
    if (i.tipo === 'herencia') return i.jugador !== id;
    if (i.tipo !== 'subasta') i.pedidos = i.pedidos.filter((p) => p.jugador !== id);
    if (i.tipo !== 'avisoCasas' && i.mejor?.jugador === id) anularOferta(m, i);
    return true;
  });
  if (interrupcionActual(m.e) !== antes) reanudar(m);
}

// ---------------------------------------------------------------------------
// Interrupciones y plazos
// ---------------------------------------------------------------------------

const DURACION: Record<Interrupcion['tipo'], number> = {
  subasta: DURACION_SUBASTA,
  subastaCasa: DURACION_SUBASTA,
  avisoCasas: DURACION_AVISO_CASAS,
  deuda: DURACION_TURNO,
  herencia: DURACION_TURNO,
};

function interrumpir(m: Mesa, i: Interrupcion): void {
  if (m.e.interrupciones.length === 0) {
    m.e.turnoRestante = Math.max(0, m.e.turnoVence - m.ahora);
  }
  m.e.interrupciones.push({ ...i, vence: m.ahora + DURACION[i.tipo] });
}

function cerrarInterrupcion(m: Mesa): void {
  m.e.interrupciones.pop();
  reanudar(m);
}

function reanudar(m: Mesa): void {
  const actual = interrupcionActual(m.e);
  if (actual) actual.vence = m.ahora + DURACION[actual.tipo];
  else m.e.turnoVence = m.ahora + m.e.turnoRestante;
}

/** Cierra todo lo que ya se puede resolver sin esperar a nadie. */
function normalizar(m: Mesa): void {
  for (;;) {
    const i = interrupcionActual(m.e);
    if (!i) return;
    if (i.tipo === 'deuda' && jugadorDe(m.e, i.deudor).efectivo >= i.monto) {
      cerrarInterrupcion(m);
      cobrar(m, i.deudor, i.acreedor, i.monto, 'deuda', i.avanzarDespues);
    } else if (i.tipo === 'herencia' && i.titulos.length === 0) {
      cerrarInterrupcion(m);
    } else if (
      (i.tipo === 'avisoCasas' && i.esperando.length === 0) ||
      (i.tipo === 'subastaCasa' && i.pedidos.length < 2)
    ) {
      cerrarInterrupcion(m);
      repartirCasas(m, i.pedidos);
    } else if ('mejor' in i && i.mejor && jugadorDe(m.e, i.mejor.jugador).efectivo < i.mejor.monto) {
      // En el medio hubo otra subasta (alguien quebró) y ahí gastó lo que había ofrecido acá.
      anularOferta(m, i);
    } else if ((i.tipo === 'subasta' || i.tipo === 'subastaCasa') && subastaDecidida(m.e, i)) {
      cerrarSubasta(m, i);
    } else {
      return;
    }
  }
}

function correrReloj(m: Mesa): void {
  const { e } = m;
  while (e.fase.tipo !== 'terminada') {
    const ausente = vivos(e).find(
      (j) => j.desconectadoDesde !== null && j.desconectadoDesde + ESPERA_DESCONEXION <= m.ahora,
    );
    if (ausente) {
      const deuda = e.interrupciones.find((i) => i.tipo === 'deuda' && i.deudor === ausente.id);
      quebrar(m, ausente, deuda?.tipo === 'deuda' ? deuda.acreedor : null);
    } else {
      const actual = interrupcionActual(e);
      if ((actual?.vence ?? e.turnoVence) > m.ahora) return;
      if (actual) vencerInterrupcion(m, actual);
      else vencerTurno(m);
    }
    normalizar(m);
  }
}

/** Juega por quien dejó pasar su tiempo, sin comprarle nada. */
function vencerTurno(m: Mesa): void {
  const j = enTurno(m.e);
  switch (m.e.fase.tipo) {
    case 'tirar':
      return tirar(m, j);
    case 'comprar':
      return rechazarCompra(m);
    case 'elegirCarta':
      return elegirCarta(m, j, 'pagar');
    case 'fin':
      return pasarTurno(m);
  }
}

function vencerInterrupcion(m: Mesa, i: Interrupcion): void {
  switch (i.tipo) {
    case 'subasta':
    case 'subastaCasa':
      if (i.mejor || i.ronda === RONDAS_SUBASTA) return cerrarSubasta(m, i);
      i.ronda++;
      i.vence = m.ahora + DURACION_SUBASTA;
      if (i.tipo === 'subasta') m.eventos.push({ tipo: 'subasta', titulo: i.titulo, ronda: i.ronda });
      return;
    case 'avisoCasas':
      i.esperando = [];
      return;
    case 'deuda': {
      const deudor = jugadorDe(m.e, i.deudor);
      if (maximoReunible(m.e, deudor.id) < i.monto) return quebrar(m, deudor, i.acreedor);
      return reunir(m, deudor, i.monto);
    }
    case 'herencia': {
      const { titulos } = i;
      i.titulos = [];
      for (const t of titulos) {
        cobrar(m, i.jugador, null, interesHipoteca(tituloDe(t).precio), 'interés de hipoteca');
      }
    }
  }
}

/** Entrega lo subastado a quien más ofreció y sigue con lo que falte subastar. */
function cerrarSubasta(m: Mesa, i: EnSubasta): void {
  cerrarInterrupcion(m);
  if (i.tipo === 'subasta') {
    if (i.mejor) adjudicar(m, i.mejor.jugador, i.titulo, i.mejor.monto);
    else m.eventos.push({ tipo: 'sinOfertas', titulo: i.titulo });
    return subastar(m, i.cola);
  }
  if (!i.mejor) return;
  const ganador = i.pedidos.find((p) => p.jugador === i.mejor!.jugador)!;
  edificar(m, ganador.jugador, ganador.titulos.shift()!, i.mejor.monto);
  repartirCasas(m, i.pedidos);
}
