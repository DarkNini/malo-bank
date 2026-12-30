import { alquilerDe, CARTAS, type EstadoPublico, formatearGs, jugadorDe, situacion, TABLERO } from '@malo-bank/shared';
import { type CSSProperties, useEffect, useState } from 'react';
import type { Suceso } from './conexion';
import { usePartida } from './contexto';
import { letra, useSonido } from './EscenasComun';
import { centro, type Lado, lugar } from './geometria';
import { miles } from './textos';

/** Desde este monto el alquiler asusta a cualquiera. */
const CARO = 100_000;
/** A cuántas casillas aparece la señal, y a cuántas termina de irse después de pasarla. */
const ALCANCE = 2;
/** Los traslados largos de las cartas van muy rápido: ahí las señales serían un parpadeo. */
const PASOS_DE_DADOS = 12;
/** Lo que queda la señal cuando el personaje cayó justo ahí. */
const REMATE = 1_800;
const LARGO = TABLERO.length;

interface Viaje {
  jugador: string;
  destino: number;
  /** 1 hacia adelante, -1 si una carta lo hace volver. */
  sentido: 1 | -1;
  /** Alquiler de cada casilla cara para ese jugador, por posición. */
  caras: Map<number, number>;
}

/** Es caro desde Gs. 100.000, o desde la mitad del efectivo de quien camina: con poca plata, todo asusta. */
function casillasCaras(e: EstadoPublico, jugador: string, sumaDados: number): Map<number, number> {
  const limite = Math.min(CARO, jugadorDe(e, jugador).efectivo / 2);
  const caras = new Map<number, number>();
  TABLERO.forEach((c, posicion) => {
    if (c.tipo !== 'titulo' || situacion(e, c.titulo).dueno === jugador) return;
    const monto = alquilerDe(e, c.titulo, sumaDados);
    if (monto > 0 && monto >= limite) caras.set(posicion, monto);
  });
  return caras;
}

/** Hacia dónde va el monto, para que no tape la señal de la casilla de al lado. */
const HACIA_CENTRO: Record<Lado, [number, number]> = { arriba: [0, 7.2], abajo: [0, -7.2], derecha: [-11.8, 0], izquierda: [11.8, 0] };
/** Las señales van en un anillo más adentro que los personajes, así nunca los tapan. */
const alAnillo = (n: number) => Math.min(75, Math.max(25, n));

function Senal({ posicion, monto, estado }: { posicion: number; monto: number | null; estado: 'cerca' | 'pasada' | 'cayo' }) {
  const { fila, columna, lado } = lugar(posicion);
  const [cx, cy] = [centro(columna), centro(fila)];
  const acostada = lado === 'derecha' || lado === 'izquierda';
  const [w, h] = acostada ? [12.5, 100 / 12] : [100 / 12, 12.5];
  const [x, y] = [alAnillo(cx), alAnillo(cy)];
  const cayo = estado === 'cayo';
  const [dx, dy] = cayo ? [0, 0] : HACIA_CENTRO[lado];
  // El haz sale del borde de la casilla que da al centro.
  const borde = acostada ? cx + Math.sign(x - cx) * 6.25 : cy + Math.sign(y - cy) * 6.25;
  const haz = acostada ? `${borde} ${cy - 4} ${borde} ${cy + 4}` : `${cx - 4} ${borde} ${cx + 4} ${borde}`;
  return (
    <g className={`senal ${estado}`}>
      <polygon points={`${haz} ${x} ${y}`} fill={cayo ? '#c8321f' : '#ffc83a'} opacity=".55" />
      <rect className="marco" x={cx - w / 2 + 0.4} y={cy - h / 2 + 0.4} width={w - 0.8} height={h - 0.8} rx=".6" fill="none" stroke="#c8321f" strokeWidth="1" />
      <g className="triangulo" style={{ '--x': `${x}px`, '--y': `${y}px` } as CSSProperties}>
        <path d="M0-4.6 4.7 3.6H-4.7Z" fill={cayo ? '#c8321f' : '#ffc83a'} stroke="#0d2624" strokeWidth="1.1" strokeLinejoin="round" />
        <path d="M0-1.7V.9M0 2.4V2.5" stroke={cayo ? '#fff' : '#0d2624'} strokeWidth="1.3" strokeLinecap="round" />
      </g>
      {monto !== null && !cayo && (
        <g transform={`translate(${x + dx} ${y + dy})`}>
          <rect x="-7.8" y="-2.5" width="15.6" height="5" rx="1.2" fill="#0d2624" />
          <text y="1.3" textAnchor="middle" fontSize={letra(miles(monto), 13.4, 3.6)} fill="#ffc83a" className="font-rotulo">{miles(monto)}</text>
        </g>
      )}
      {monto !== null && cayo && (
        // Un poco más al centro que la señal: es más ancho y no tiene que pisar las casillas.
        <g className="remate" style={{ '--x': `${Math.min(73, Math.max(27, x))}px`, '--y': `${y}px` } as CSSProperties}>
          <rect x="-13" y="5" width="26" height="11" rx="1.6" fill="#c8321f" stroke="#fff" strokeWidth=".8" />
          <text y="9.6" textAnchor="middle" fontSize="4" fill="#fff" className="font-rotulo">¡Cayó!</text>
          <text y="14.2" textAnchor="middle" fontSize={letra(formatearGs(monto), 23, 4.2)} fill="#ffe07a" className="font-rotulo">{formatearGs(monto)}</text>
        </g>
      )}
    </g>
  );
}

const YA = [0];
/** Suena una vez cuando aparece una señal, y de nuevo solo si antes no quedó ninguna a la vista. */
function Alarma() {
  useSonido('alarma', YA);
  return null;
}

/** Avisa mientras alguien camina si a 2 casillas hay una propiedad ajena con alquiler caro. */
export function Peligro({ historia }: { historia: Suceso[] }) {
  const { e, actual, posiciones } = usePartida();
  const camino = actual?.evento.tipo === 'movimiento' ? actual.evento : null;
  const [viaje, setViaje] = useState<Viaje | null>(null);

  useEffect(() => {
    if (!camino) {
      const t = setTimeout(() => setViaje(null), REMATE);
      return () => clearTimeout(t);
    }
    const dados = historia.findLast((s) => s.evento.tipo === 'dados')?.evento;
    const ultimo = historia.at(-1)?.evento;
    const vuelve = ultimo?.tipo === 'carta' && CARTAS[ultimo.mazo][ultimo.carta]!.efecto.tipo === 'retroceder';
    setViaje({
      jugador: camino.jugador,
      destino: camino.posicion,
      sentido: vuelve ? -1 : 1,
      // Se calcula al salir: después de pagar cambia el efectivo y ya no sería lo mismo.
      caras: casillasCaras(e, camino.jugador, dados?.tipo === 'dados' ? dados.dados[0] + dados.dados[1] : 0),
    });
    // Alcanza con mirar cuándo empieza y cuándo termina cada caminata.
  }, [camino]);

  const aqui = viaje && posiciones.get(viaje.jugador);
  if (!viaje || aqui === null || aqui === undefined) return null;
  const { sentido, destino, caras } = viaje;
  const hasta = (posicion: number) => ((posicion - aqui) * sentido + LARGO) % LARGO;
  if (hasta(destino) > PASOS_DE_DADOS) return null;
  /** Casillas que faltan; negativo si ya la pasó. */
  const faltan = (posicion: number) => (hasta(posicion) > LARGO / 2 ? hasta(posicion) - LARGO : hasta(posicion));
  const visibles = [...caras].filter(([p]) => Math.abs(faltan(p)) <= ALCANCE);
  /** Terminada la caminata, solo queda la señal de donde cayó. */
  const estadoDe = (p: number) => {
    if (!camino) return p === aqui ? 'cayo' : 'pasada';
    return faltan(p) > 0 || p === destino ? 'cerca' : 'pasada';
  };
  // Solo la primera lleva el monto: dos juntas no se podrían leer.
  const primera = Math.min(...visibles.filter(([p]) => estadoDe(p) !== 'pasada').map(([p]) => faltan(p)));
  return (
    <svg viewBox="0 0 100 100" className="peligro pointer-events-none absolute inset-[.6cqw] z-[5]" aria-hidden>
      {Number.isFinite(primera) && <Alarma />}
      {visibles.map(([p, monto]) => (
        <Senal key={p} posicion={p} estado={estadoDe(p)} monto={faltan(p) === primera ? monto : null} />
      ))}
    </svg>
  );
}
