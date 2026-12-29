import { enTurno } from '@malo-bank/shared';
import { usePartida } from './contexto';
import { centro, type Lado, lugar } from './geometria';
import { Personaje } from './piezas';

/** Cuánto se corre la ficha hacia el centro para no tapar el nombre de la casilla. */
const ADENTRO: Record<Lado, [number, number]> = {
  arriba: [0, 9.4],
  abajo: [0, -9.4],
  derecha: [-8, 0],
  izquierda: [8, 0],
};

/** Los personajes sobre el tablero. Van de casilla en casilla según `posiciones`. */
export function Fichas() {
  const { e, indice, posiciones, actual } = usePartida();
  const caminante = actual?.evento.tipo === 'movimiento' ? actual.evento.jugador : null;
  const activos = e.jugadores.filter((j) => !j.quebrado);
  return activos.map((j) => {
    const posicion = posiciones.get(j.id) ?? j.posicion;
    const juntas = activos.filter((x) => (posiciones.get(x.id) ?? x.posicion) === posicion);
    const n = juntas.findIndex((x) => x.id === j.id);
    // Hasta dos fichas van una al lado de la otra; si son más, se achican y van en filas de tres.
    const muchas = juntas.length > 2;
    const enFila = muchas ? 3 : juntas.length;
    const filas = Math.ceil(juntas.length / enFila);
    const deEstaFila = Math.min(enFila, juntas.length - Math.floor(n / enFila) * enFila);
    const dx = ((n % enFila) - (deEstaFila - 1) / 2) * (muchas ? 3.9 : 4.6);
    const dy = (Math.floor(n / enFila) - (filas - 1) / 2) * 4.6;
    const { fila, columna, lado } = lugar(posicion);
    const [haciaX, adentroY] = posicion % 10 === 0 ? [0, 0] : ADENTRO[lado];
    const adentroX = muchas ? haciaX * 1.45 : haciaX;
    const suTurno = e.fase.tipo !== 'terminada' && enTurno(e).id === j.id;
    const camina = caminante === j.id;
    // Arriba se avanza hacia la derecha y abajo, hacia la izquierda.
    const haciaIzquierda = lado === 'abajo';
    return (
      <span
        key={j.id}
        className={`ficha pointer-events-none absolute ${muchas ? 'w-[3.7cqw] @max-[560px]:w-[4.3cqw]' : 'w-[5.2cqw] @max-[560px]:w-[6.6cqw]'} -translate-x-1/2 -translate-y-1/2 ${suTurno ? 'z-20' : 'z-10'}`}
        style={{ left: `calc(${centro(columna)}% + ${dx + adentroX}cqw)`, top: `calc(${centro(fila)}% + ${dy + adentroY}cqw)` }}
      >
        <Personaje indice={indice(j.id)} gesto={camina ? 'camina' : suTurno ? 'salta' : 'respira'} haciaIzquierda={haciaIzquierda} className="w-full" />
      </span>
    );
  });
}
