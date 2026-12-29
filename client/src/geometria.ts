export type Lado = 'arriba' | 'derecha' | 'abajo' | 'izquierda';

/** La Salida va arriba a la izquierda y se avanza como las agujas del reloj. */
export function lugar(posicion: number): { fila: number; columna: number; lado: Lado } {
  if (posicion <= 10) return { fila: 1, columna: posicion + 1, lado: 'arriba' };
  if (posicion <= 20) return { fila: posicion - 9, columna: 11, lado: 'derecha' };
  if (posicion <= 30) return { fila: 11, columna: 31 - posicion, lado: 'abajo' };
  return { fila: 41 - posicion, columna: 1, lado: 'izquierda' };
}

/** Centro de una fila o columna, en porcentaje: las esquinas miden 1,5. */
export const centro = (n: number): number => ((n === 1 ? 0.75 : n === 11 ? 11.25 : n) / 12) * 100;
