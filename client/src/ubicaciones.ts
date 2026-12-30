import { type Jugador, POSICION_CARCEL } from '@malo-bank/shared';
import { centro, lugar } from './geometria';

/** Dónde va el centro de un personaje, en porcentaje del tablero, y su tamaño (1 es el normal). */
export interface Ubicacion {
  x: number;
  y: number;
  escala: number;
}

/** Tamaño de los personajes cuando hay más de dos en una casilla, y cuánto ocupa cada uno. */
const CHICO = 0.7;
const ANCHO_CHICO = 3.9;
const ANCHO = 4.7;

/** Reparte personajes en filas alrededor de un punto. Si no entran en `ancho`, se enciman un poco. */
function enFilas(filas: number[], x: number, y: number, escala: number, ancho = Infinity): Ubicacion[] {
  const separacion = escala === 1 ? ANCHO : ANCHO_CHICO;
  return filas.flatMap((cuantos, fila) =>
    Array.from({ length: cuantos }, (_, i) => ({
      x: x + (i - (cuantos - 1) / 2) * Math.min(separacion, ancho / cuantos),
      y: y + (fila - (filas.length - 1) / 2) * 4.6,
      escala,
    })),
  );
}

/** Lugares para quienes comparten una casilla. Van del lado de adentro, para no tapar el nombre. */
function lugaresEn(posicion: number, cuantos: number): Ubicacion[] {
  const { fila, columna, lado } = lugar(posicion);
  const filas = cuantos <= 3 ? [cuantos] : [Math.ceil(cuantos / 2), Math.floor(cuantos / 2)];
  const escala = cuantos <= 2 ? 1 : CHICO;
  let x = centro(columna);
  let y = centro(fila);
  if (posicion % 10 === 0) return enFilas(filas, x, y, escala);

  // Junto a las esquinas se separan un poco, para no quedar encima de los de la vuelta.
  const alejar = posicion % 10 === 1 ? 1 : posicion % 10 === 9 ? -1 : 0;
  const adentro = filas.length > 1 ? 17.6 : 15.8;
  if (lado === 'arriba' || lado === 'abajo') {
    x += (lado === 'arriba' ? 2.2 : -2.2) * alejar;
    y = lado === 'arriba' ? adentro : 100 - adentro;
  } else {
    const medio = (filas[0]! * (escala === 1 ? ANCHO : ANCHO_CHICO)) / 2;
    x = lado === 'izquierda' ? 12.2 + medio : 87.8 - medio;
    y += (lado === 'derecha' ? 1.6 : -1.6) * alejar;
  }
  return enFilas(filas, x, y, escala);
}

/** Quien dobla en una esquina no entra hasta el medio. */
function dePaso(posicion: number): Ubicacion {
  const { x, y, escala } = lugaresEn(posicion, 1)[0]!;
  if (posicion % 10 !== 0) return { x, y, escala };
  return { x: x + Math.sign(50 - x) * 3, y: y + Math.sign(50 - y) * 3, escala };
}

/** En la Cárcel, los presos van atrás y quienes están de visita, adelante. Si son dos, al lado. */
function lugaresCarcel(presos: number, visitas: number): Ubicacion[] {
  const x = centro(11);
  const y = centro(1) + 0.4;
  if (presos + visitas <= 2) return enFilas([presos + visitas], x, y, 1);
  return enFilas([presos, visitas].filter((n) => n > 0), x, y, CHICO, 11.6);
}

/** Junta los que comparten casilla. */
export function porCasilla<T>(lista: T[], casilla: (x: T) => number): Map<number, T[]> {
  const grupos = new Map<number, T[]>();
  for (const x of lista) grupos.set(casilla(x), [...(grupos.get(casilla(x)) ?? []), x]);
  return grupos;
}

/**
 * Ubica a todos los personajes. Quien está de paso (`caminante`) no se suma al grupo de la casilla,
 * así nadie se corre ni cambia de tamaño hasta que alguien se queda.
 */
export function ubicar(jugadores: Jugador[], casilla: (id: string) => number, caminante: string | null): Map<string, Ubicacion> {
  const ubicaciones = new Map<string, Ubicacion>();
  if (caminante) ubicaciones.set(caminante, dePaso(casilla(caminante)));
  const quietos = jugadores.filter((j) => j.id !== caminante);
  for (const [posicion, grupo] of porCasilla(quietos, (j) => casilla(j.id))) {
    let lugares = lugaresEn(posicion, grupo.length);
    if (posicion === POSICION_CARCEL && grupo.some((j) => j.preso)) {
      const visitas = grupo.filter((j) => !j.preso);
      grupo.sort((a, b) => Number(b.preso) - Number(a.preso));
      lugares = lugaresCarcel(grupo.length - visitas.length, visitas.length);
    }
    grupo.forEach((j, i) => ubicaciones.set(j.id, lugares[i]!));
  }
  return ubicaciones;
}
