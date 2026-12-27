import type { CSSProperties } from 'react';

/** Lo que tardan los dados en quedarse quietos (ver `rodar` en estilo.css). */
export const DURACION_DADOS = 1_200;

const PUNTOS: Record<number, [number, number][]> = {
  1: [[12, 12]],
  2: [[7, 7], [17, 17]],
  3: [[6.5, 6.5], [12, 12], [17.5, 17.5]],
  4: [[7, 7], [17, 7], [7, 17], [17, 17]],
  5: [[6.5, 6.5], [17.5, 6.5], [12, 12], [6.5, 17.5], [17.5, 17.5]],
  6: [[7, 6], [7, 12], [7, 18], [17, 6], [17, 12], [17, 18]],
};

/** Hacia dónde mira cada cara del cubo. Las opuestas suman 7. */
const CARAS: Record<number, [x: number, y: number]> = {
  1: [0, 0],
  2: [0, 90],
  3: [90, 0],
  4: [-90, 0],
  5: [0, -90],
  6: [0, 180],
};

/** Dos cubos que ruedan al aparecer. Para tirarlos de nuevo, cambiarles la `key`. */
export function Dados({ caras, className = '' }: { caras: readonly [number, number]; className?: string }) {
  return (
    <div className={`dados ${className}`} role="img" aria-label={`Dados: ${caras[0]} y ${caras[1]}`}>
      {caras.map((arriba, i) => {
        const [x, y] = CARAS[arriba]!;
        // El cubo gira al revés que la cara que tiene que quedar al frente.
        const giro = { '--x': `${-x}deg`, '--y': `${-y}deg` } as CSSProperties;
        return (
          <span key={i} className="dado">
            <span className="salto">
              <span className="pose">
                <span className="cubo" style={giro}>
                  {Object.entries(CARAS).map(([cara, [cx, cy]]) => (
                    <svg
                      key={cara}
                      viewBox="0 0 24 24"
                      style={{ transform: `rotateX(${cx}deg) rotateY(${cy}deg) translateZ(calc(var(--dado) / 2))` }}
                    >
                      {PUNTOS[Number(cara)]!.map(([px, py]) => (
                        <circle key={`${px}-${py}`} cx={px} cy={py} r={cara === '1' ? 3.6 : 2.3} />
                      ))}
                    </svg>
                  ))}
                </span>
              </span>
            </span>
          </span>
        );
      })}
    </div>
  );
}
