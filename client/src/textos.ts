import {
  CARTAS,
  type EfectoCarta,
  type Evento,
  formatearGs,
  type Grupo,
  HOTEL,
  type Mazo,
  TABLERO,
  tituloDe,
} from '@malo-bank/shared';

export const NOMBRE_GRUPO: Record<Grupo, string> = {
  marron: 'marrón',
  azulOscuro: 'azul oscuro',
  amarillo: 'amarillo',
  verde: 'verde',
  naranja: 'naranja',
  rojo: 'rojo',
  celeste: 'celeste',
  violeta: 'violeta',
};

export const NOMBRE_MAZO: Record<Mazo, string> = {
  caja: 'Caja de Ahorro',
  cuenta: 'Cuenta Corriente',
};

/** Nombre sin "Calle" ni "Avda.", para que entre en la casilla. */
export const nombreCorto = (titulo: number): string =>
  tituloDe(titulo).nombre.replace(/^(Calle|Avda\.) /, '');

/** Nombres que se cambian en un celular y, si no entran, su letra: la más grande que deja la palabra más larga, en `cqw`. */
const CHICOS: Record<number, [texto: string, letra?: number]> = {
  1: ['F. de la Mora'],
  3: ['Urbano'],
  5: ['Pettirossi', 2.4],
  9: ['Celular'],
  11: ['Ferrocarril'],
  12: ['L. A. de Herrera'],
  16: ['Kubitschek', 2.1],
  18: ['Fluvial'],
  20: ['Rca. Argentina', 2.4],
  25: ['Mcal. Estigarribia', 2.1],
  26: ['Aéreo'],
};
export const nombreChico = (titulo: number): [texto: string, letra?: number] => CHICOS[titulo] ?? [nombreCorto(titulo)];

export const miles = (monto: number): string => formatearGs(monto).slice(4);

export function nombreCasilla(posicion: number): string {
  const c = TABLERO[posicion]!;
  switch (c.tipo) {
    case 'titulo':
      return tituloDe(c.titulo).nombre;
    case 'carta':
      return NOMBRE_MAZO[c.mazo];
    case 'impuesto':
      return c.nombre;
    case 'salida':
      return 'Salida';
    case 'carcel':
      return 'la Cárcel';
    case 'estacionamiento':
      return 'Estacionamiento Gratuito';
    case 'vayaCarcel':
      return 'Vaya a la Cárcel';
  }
}

export function textoEfecto(e: EfectoCarta): string {
  switch (e.tipo) {
    case 'cobrar':
      return `Cobrás ${formatearGs(e.monto)}`;
    case 'pagar':
      return `Pagás ${formatearGs(e.monto)}`;
    case 'cobrarACadaUno':
      return `Cada jugador te da ${formatearGs(e.monto)}`;
    case 'reparar':
      return `Pagás ${formatearGs(e.casa)} por casa y ${formatearGs(e.hotel)} por hotel`;
    case 'irATitulo':
      return `Avanzás hasta ${tituloDe(e.titulo).nombre}`;
    case 'irASalida':
      return 'Avanzás hasta Salida';
    case 'irACarcel':
      return 'Vas a la Cárcel sin pasar por Salida';
    case 'retroceder':
      return `Retrocedés ${e.casillas} casillas`;
    case 'elegir':
      return `Sacás una carta de Caja de Ahorro o pagás ${formatearGs(e.monto)}`;
    case 'libreDeCarcel':
      return 'Queda libre de la Cárcel. Guardala o vendela.';
  }
}

/** Cómo terminó la partida: con la misma fortuna es un empate, no gana nadie. */
export function textoFinal(ganadores: string[], nombre: (id: string) => string): string {
  const nombres = new Intl.ListFormat('es').format(ganadores.map(nombre));
  return ganadores.length > 1 ? `Empate entre ${nombres}` : `Ganó ${nombres}`;
}

/** Una línea para la historia, o `null` si otro suceso ya lo cuenta. */
export function textoEvento(e: Evento, nombre: (id: string) => string): string | null {
  switch (e.tipo) {
    case 'dados':
      return `${nombre(e.jugador)} sacó ${e.dados[0]} y ${e.dados[1]}`;
    case 'movimiento':
      return `${nombre(e.jugador)} cayó en ${nombreCasilla(e.posicion)}`;
    case 'carta':
      return `${nombre(e.jugador)} sacó ${NOMBRE_MAZO[e.mazo]}: ${CARTAS[e.mazo][e.carta]!.texto}`;
    case 'preso':
      return `${nombre(e.jugador)} fue a la Cárcel`;
    case 'libre':
      return `${nombre(e.jugador)} salió de la Cárcel`;
    case 'pago':
      if (e.de === null) return `${nombre(e.a!)} cobró ${formatearGs(e.monto)} (${e.motivo})`;
      if (e.a === null) return `${nombre(e.de)} pagó ${formatearGs(e.monto)} (${e.motivo})`;
      return `${nombre(e.de)} le pagó ${formatearGs(e.monto)} a ${nombre(e.a)} (${e.motivo})`;
    case 'titulo':
      return `${nombre(e.jugador)} se quedó con ${tituloDe(e.titulo).nombre}`;
    case 'subasta':
      return `Se subasta ${tituloDe(e.titulo).nombre}, ronda ${e.ronda}`;
    case 'sinOfertas':
      return `Nadie ofertó por ${tituloDe(e.titulo).nombre}`;
    case 'oferta':
      return `${nombre(e.jugador)} ofertó ${formatearGs(e.monto)}`;
    case 'fueraDeSubasta':
      return `${nombre(e.jugador)} quedó fuera de la subasta`;
    case 'alquilerPendiente':
      return `${nombre(e.alquiler.dueno)} puede reclamar ${formatearGs(e.alquiler.monto)} a ${nombre(e.alquiler.deudor)}`;
    case 'construccion': {
      const que =
        e.nivel === HOTEL ? 'un hotel' : e.nivel === 1 ? '1 casa' : e.nivel === 0 ? 'nada' : `${e.nivel} casas`;
      return `${tituloDe(e.titulo).nombre} quedó con ${que}`;
    }
    case 'hipoteca':
      return e.hipotecado
        ? `${nombre(e.jugador)} hipotecó ${tituloDe(e.titulo).nombre}`
        : `${nombre(e.jugador)} levantó la hipoteca de ${tituloDe(e.titulo).nombre}`;
    case 'trato':
      return `${nombre(e.trato.de)} le propuso un trato a ${nombre(e.trato.a)}`;
    case 'quiebra':
      return `${nombre(e.jugador)} quebró`;
    case 'fin':
      return textoFinal(e.ganadores, nombre);
    case 'salida':
    case 'turno':
      return null;
  }
}
