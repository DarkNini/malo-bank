import type { EstadoPublico } from './consultas';
import type { Accion, Config, Evento } from './tipos';

export const MIN_JUGADORES = 2;
export const MAX_JUGADORES = 6;
export const LARGO_CODIGO = 5;
export const LARGO_NOMBRE = 20;

type SinJugador<A> = A extends unknown ? Omit<A, 'jugador'> : never;

/** Lo que envía un cliente. El servidor agrega quién la hizo, según su conexión. */
export type AccionCliente = SinJugador<
  Exclude<Accion, { tipo: 'reloj' | 'desconectar' | 'reconectar' }>
>;

export interface Miembro {
  id: string;
  nombre: string;
  conectado: boolean;
  /** Número de la ficha elegida, de 0 a `MAX_JUGADORES - 1`. No se repite en una sala. */
  ficha: number;
}

export interface VistaSala {
  codigo: string;
  /** Quien puede configurar y empezar la partida. */
  anfitrion: string;
  config: Config;
  miembros: Miembro[];
  /** `null` mientras se espera en la sala. */
  partida: EstadoPublico | null;
  /** Lo que pasó desde el envío anterior, en orden, para animarlo. */
  eventos: Evento[];
  /** Reloj del servidor, para mostrar bien los plazos aunque el del cliente esté corrido. */
  ahora: number;
}

export interface Ingreso {
  codigo: string;
  jugador: string;
  /** Secreto que permite volver a la sala. No se muestra a nadie más. */
  token: string;
}

export type Respuesta<T = null> = { ok: true; datos: T } | { ok: false; error: string };
type Responder<T = null> = (respuesta: Respuesta<T>) => void;

export interface ClienteAServidor {
  crearSala: (datos: { nombre: string; config: Config }, responder: Responder<Ingreso>) => void;
  entrarSala: (datos: { codigo: string; nombre: string }, responder: Responder<Ingreso>) => void;
  volverASala: (datos: { codigo: string; token: string }, responder: Responder<Ingreso>) => void;
  salirDeSala: (responder: Responder) => void;
  cambiarConfig: (config: Config, responder: Responder) => void;
  /** Solo en la sala de espera. */
  elegirFicha: (ficha: number, responder: Responder) => void;
  empezar: (responder: Responder) => void;
  /** Con la partida terminada, vuelve a la sala de espera para jugar otra. */
  jugarOtra: (responder: Responder) => void;
  jugar: (accion: AccionCliente, responder: Responder) => void;
}

export interface ServidorACliente {
  sala: (sala: VistaSala) => void;
}
