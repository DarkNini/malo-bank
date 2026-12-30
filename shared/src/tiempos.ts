import { CARTAS } from './cartas';
import { POSICION_CARCEL, TABLERO } from './tablero';
import type { Evento, Jugador } from './tipos';

// Lo que tarda la pantalla en mostrar cada cosa, en milisegundos. El reloj del turno la espera.

/** Lo que tardan los dados en quedarse quietos (ver `rodar` en centro.css). */
export const DURACION_DADOS = 1_200;
/** Cuánto tarda la ficha en pasar a la casilla siguiente. */
export const PASO = 200;
/** Lo mismo mientras falten más casillas que las que dan los dados: los traslados de las cartas van más rápido. */
const PASO_RAPIDO = 70;
const PASOS_DE_DADOS = 12;
/** Lo que queda la carta a la vista antes de que se cumpla lo que dice. */
export const LECTURA_CARTA = 3_000;

/** Lo que dura el paso siguiente cuando faltan `pasos` casillas. */
export const duracionPaso = (pasos: number) => (pasos > PASOS_DE_DADOS ? PASO_RAPIDO : PASO);

/** Si después de ese suceso el jugador camina para atrás: solo pasa con la carta que hace volver casillas. */
export const haceRetroceder = (evento: Evento | undefined, jugador: string) =>
  evento?.tipo === 'carta' && evento.jugador === jugador && CARTAS[evento.mazo][evento.carta]!.efecto.tipo === 'retroceder';

/** Cuánto tarda en verse una jugada: los dados, la caminata y la carta. `antes` son los jugadores como estaban. */
export function tiempoDeVer(eventos: Evento[], antes: readonly Jugador[]): number {
  const posiciones = new Map(antes.map((j) => [j.id, j.posicion]));
  let total = 0;
  eventos.forEach((evento, i) => {
    if (evento.tipo === 'dados') total += DURACION_DADOS;
    if (evento.tipo === 'carta') total += LECTURA_CARTA;
    if (evento.tipo === 'preso') posiciones.set(evento.jugador, POSICION_CARCEL);
    if (evento.tipo === 'movimiento') {
      const faltan = (evento.posicion - posiciones.get(evento.jugador)! + TABLERO.length) % TABLERO.length;
      const pasos = haceRetroceder(eventos[i - 1], evento.jugador) ? TABLERO.length - faltan : faltan;
      for (let p = pasos; p > 0; p--) total += duracionPaso(p);
      posiciones.set(evento.jugador, evento.posicion);
    }
  });
  return total;
}
