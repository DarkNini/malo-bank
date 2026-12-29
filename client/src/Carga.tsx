import { type CSSProperties, useEffect, useState } from 'react';
import presi from './imagenes/fichas/1-cuerpo.webp';
import { Nanduti } from './piezas';
import { puedeSonar, sonarPresentacion, sonidoActivo } from './sonidos';

/** Lo que dura la animación, con el fundido del final. Los momentos están en estilo.css. */
const DURACION = 4_100;
/** Con internet lenta se empieza igual, aunque el personaje no haya terminado de llegar. */
const ESPERA_IMAGEN = 2_500;

type Punto = readonly [number, number];
const CENTRO: Punto = [206, 194];
const BORDE: Punto[] = [
  [105, 105], [188, 105], [295, 105], [295, 178], [295, 295], [214, 295], [105, 295], [105, 216],
];
const MEDIO: Punto[] = [
  [164, 158], [198, 146], [244, 152], [256, 190], [246, 240], [208, 250], [160, 238], [150, 200],
];
/** Los pedazos en que se quiebra el cuadrado: ocho del borde y cuatro del medio. */
const PEDAZOS: Punto[][] = [
  ...BORDE.map((p, i) => [p, BORDE[(i + 1) % 8]!, MEDIO[(i + 1) % 8]!, MEDIO[i]!]),
  ...[0, 2, 4, 6].map((i) => [MEDIO[i]!, MEDIO[i + 1]!, MEDIO[(i + 2) % 8]!, CENTRO]),
];
const enTexto = (puntos: readonly Punto[]) => puntos.map((p) => p.join(' ')).join(' L');
/** La "m" del cartel de la fachada: dos arcos redondos con las patas rectas. */
const LETRA = 'M156 246V190a22 22 0 0 1 44 0V246M200 190a22 22 0 0 1 44 0V246';

function Cuadrado() {
  return (
    <>
      <rect x="110" y="110" width="180" height="180" rx="42" fill="#22ce83" />
      <path d="M110 236V248a42 42 0 0 0 42 42h96a42 42 0 0 0 42-42V236a42 42 0 0 1-42 42h-96a42 42 0 0 1-42-42Z" fill="#0fa566" />
      <rect x="114" y="114" width="172" height="172" rx="38" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="3" />
      <g fill="none" strokeLinejoin="round">
        <path d={LETRA} stroke="#0d2624" strokeWidth="34" />
        <path d={LETRA} stroke="#fff" strokeWidth="25" />
      </g>
    </>
  );
}

const Estrella = ({ x, y, r, t }: { x: number; y: number; r: number; t: number }) => (
  <path
    className="chispa"
    style={{ animationDelay: `${t}s`, transformOrigin: `${x}px ${y}px` }}
    d={`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`}
    fill="#fff3c4"
  />
);

/**
 * Presentación al abrir la página: se arma el cuadrado con la "m", lo cruza una moneda como estrella
 * fugaz, se quiebra y sale el Presi Corrupto. Se salta tocando la pantalla o con una tecla.
 * Los navegadores suelen bloquear el sonido hasta el primer toque: ahí se ofrece verla de nuevo con sonido.
 */
export function Carga({ cerrar }: { cerrar: () => void }) {
  /** Cuántas veces empezó; 0 mientras se prepara. */
  const [vuelta, setVuelta] = useState(0);
  const [muda, setMuda] = useState(false);
  const lista = vuelta > 0;

  useEffect(() => {
    let vigente = true;
    let empezada = false;
    const empezar = async () => {
      if (empezada) return;
      empezada = true;
      const suena = await puedeSonar();
      if (!vigente) return;
      setMuda(!suena);
      setVuelta(1);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' && !(e.target instanceof HTMLButtonElement)) cerrar();
    };
    const imagen = new Image();
    imagen.src = presi;
    imagen.decode().then(empezar, empezar);
    const tope = setTimeout(empezar, ESPERA_IMAGEN);
    addEventListener('keydown', tecla);
    return () => {
      vigente = false;
      clearTimeout(tope);
      removeEventListener('keydown', tecla);
    };
  }, [cerrar]);

  useEffect(() => {
    if (!lista) return;
    const callar = muda ? undefined : sonarPresentacion();
    const fin = setTimeout(cerrar, DURACION);
    return () => {
      clearTimeout(fin);
      callar?.();
    };
  }, [lista, vuelta, muda, cerrar]);

  const repetirConSonido = async () => {
    await puedeSonar();
    setMuda(false);
    setVuelta((v) => v + 1);
  };

  return (
    <div key={vuelta} className={`carga fixed inset-0 z-[60] grid grid-cols-[100%] grid-rows-[100%] place-items-center overflow-hidden bg-bosque ${lista ? 'lista' : ''}`} onClick={cerrar} onMouseDown={(e) => e.preventDefault()}>
      <Nanduti className="absolute top-1/2 left-1/2 -translate-1/2 w-[max(100vw,100vh)] max-w-none text-menta opacity-10" />
      {lista && (
        <svg viewBox="0 0 400 400" className="relative w-[min(130vw,96vh,44rem)] max-w-none overflow-visible" aria-hidden>
          <defs>
            <linearGradient id="carga-estela">
              <stop stopColor="#ffc83a" stopOpacity="0" />
              <stop offset="1" stopColor="#fff3c4" />
            </linearGradient>
            <radialGradient id="carga-luz">
              <stop offset=".2" stopColor="#fff3c4" />
              <stop offset=".6" stopColor="#ffc83a" stopOpacity=".6" />
              <stop offset="1" stopColor="#ffc83a" stopOpacity="0" />
            </radialGradient>
            <clipPath id="carga-cuadrado">
              <rect x="110" y="110" width="180" height="180" rx="42" />
            </clipPath>
            {PEDAZOS.map((p, i) => (
              <clipPath key={i} id={`carga-pedazo-${i}`}>
                <path d={`M${enTexto(p)}Z`} />
              </clipPath>
            ))}
          </defs>

          <rect className="contorno" x="110" y="110" width="180" height="180" rx="42" pathLength="1" fill="none" stroke="#2bd98e" strokeWidth="5" />

          <circle className="destello" cx="200" cy="200" r="120" fill="url(#carga-luz)" />
          <image className="presi" href={presi} x="117.5" y="68" width="165" height="262.5" />

          {PEDAZOS.map((p, i) => {
            const x = p.reduce((s, q) => s + q[0], 0) / p.length;
            const y = p.reduce((s, q) => s + q[1], 0) / p.length;
            const lejos = i < 8 ? 2.6 : 9;
            const estilo = {
              transformOrigin: `${x}px ${y}px`,
              '--x': `${(x - 200) * lejos}px`,
              '--y': `${(y - 200) * lejos}px`,
              '--giro': `${(i % 2 ? 1 : -1) * (110 + i * 17)}deg`,
              '--orden': i,
            } as CSSProperties;
            return (
              <g key={i} className="pedazo" style={estilo}>
                <g clipPath={`url(#carga-pedazo-${i})`}>
                  <Cuadrado />
                </g>
              </g>
            );
          })}

          {/* Entero, para que no se noten las uniones hasta que se quiebra. */}
          <g className="entero">
            <Cuadrado />
            <g className="grietas" clipPath="url(#carga-cuadrado)" fill="none" stroke="#0d2624" strokeWidth="3" strokeLinejoin="round">
              {MEDIO.map((m, i) => (
                <path key={i} pathLength="1" d={`M${enTexto(i % 2 ? [m, BORDE[i]!] : [CENTRO, m, BORDE[i]!])}`} />
              ))}
              <path pathLength="1" d={`M${enTexto(MEDIO)}Z`} />
            </g>
          </g>

          <g className="moneda">
            <g transform="rotate(45)">
              <path d="M-170 0L0-15V15Z" fill="url(#carga-estela)" />
              <path d="M-110 0L0-6V6Z" fill="#fff" opacity=".8" />
            </g>
            <g className="gira">
              <circle r="23" fill="#c98a12" />
              <circle r="20.5" fill="#ffc83a" />
              <circle r="15" fill="none" stroke="#c98a12" strokeWidth="2" />
              <text y="6" textAnchor="middle" fontSize="17" fill="#8a5a06" className="font-rotulo">Gs</text>
              <path d="M-14-9A17 17 0 0 1-3-16" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
            </g>
          </g>
          <Estrella x={136} y={164} r={11} t={1.36} />
          <Estrella x={196} y={158} r={8} t={1.46} />
          <Estrella x={190} y={236} r={12} t={1.54} />
          <Estrella x={256} y={222} r={9} t={1.64} />
          <Estrella x={304} y={304} r={34} t={1.84} />
        </svg>
      )}
      {lista && muda && sonidoActivo() && (
        <button
          className="boton absolute bottom-[max(1.25rem,5vh)] bg-white/90 text-bosque"
          onClick={(e) => {
            e.stopPropagation();
            void repetirConSonido();
          }}
        >
          🔊 Ver con sonido
        </button>
      )}
      <button className="sr-only" onClick={cerrar}>
        Saltar la presentación
      </button>
    </div>
  );
}
