import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import santini from './imagenes/fichas/1-cuerpo.webp';
import { Nanduti } from './piezas';
import { puedeSonar, sonarPresentacion, sonidoActivo } from './sonidos';

/** Lo que dura la animación, con el fundido del final. Los momentos están en estilos/inicio.css. */
const DURACION = 5_150;
/** Con internet lenta se empieza igual, aunque el personaje no haya terminado de llegar. */
const ESPERA_IMAGEN = 2_500;
/** Lo que se le da al navegador para prender el sonido después del toque. */
const ESPERA_PERMISO = 1_000;

type Punto = readonly [number, number];
const CENTRO: Punto = [206, 194];
const BORDE: Punto[] = [
  [105, 105], [188, 105], [295, 105], [295, 178], [295, 295], [214, 295], [105, 295], [105, 216],
];
const MEDIO: Punto[] = [
  [164, 158], [198, 146], [244, 152], [256, 190], [246, 240], [208, 250], [160, 238], [150, 200],
];
/** Las piezas con que se arma el cuadrado: ocho del borde y cuatro del medio. */
const PIEZAS: Punto[][] = [
  ...BORDE.map((p, i) => [p, BORDE[(i + 1) % 8]!, MEDIO[(i + 1) % 8]!, MEDIO[i]!]),
  ...[0, 2, 4, 6].map((i) => [MEDIO[i]!, MEDIO[i + 1]!, MEDIO[(i + 2) % 8]!, CENTRO]),
];
const enTexto = (puntos: readonly Punto[]) => puntos.map((p) => p.join(' ')).join(' L');
/** Por dónde se quiebra la tapa, de izquierda a derecha y justo por encima de la "m". */
const QUIEBRE: Punto[] = [
  [105, 164], [120, 149], [135, 159], [152, 142], [169, 149], [187, 133], [203, 146], [220, 135], [236, 149], [252, 138], [267, 156], [281, 145], [295, 160],
];
/** Lo que queda en pie, y los trozos de la tapa que saltan. */
const ABAJO: Punto[] = [...QUIEBRE, [295, 295], [105, 295]];
const TROZOS: Punto[][] = [
  [[105, 105], [140, 105], [152, 142], [135, 159], [120, 149], [105, 164]],
  [[140, 105], [178, 105], [187, 133], [169, 149], [152, 142]],
  [[178, 105], [214, 105], [220, 135], [203, 146], [187, 133]],
  [[214, 105], [256, 105], [252, 138], [236, 149], [220, 135]],
  [[256, 105], [295, 105], [295, 160], [281, 145], [267, 156], [252, 138]],
];
/** La pared de atrás del cuadrado, que se ve por el hueco. */
const FONDO: Punto[] = [
  [116, 172], [116, 146], [129, 133], [144, 143], [160, 127], [178, 135], [196, 121], [213, 132], [229, 124], [246, 134], [261, 125], [274, 141], [284, 136], [284, 172],
];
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

const Moneda = () => (
  <>
    <circle r="23" fill="#c98a12" />
    <circle r="20.5" fill="#ffc83a" />
    <circle r="15" fill="none" stroke="#c98a12" strokeWidth="2" />
    <text y="6" textAnchor="middle" fontSize="17" fill="#8a5a06" className="font-rotulo">Gs</text>
    <path d="M-14-9A17 17 0 0 1-3-16" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
  </>
);

const Estrella = ({ x, y, r, t }: { x: number; y: number; r: number; t: number }) => (
  <path
    className="chispa"
    style={{ animationDelay: `${t}s`, transformOrigin: `${x}px ${y}px` }}
    d={`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`}
    fill="#fff3c4"
  />
);

/**
 * La risa, escrita en un globo. Cada sílaba dice cuándo empieza y cuánto dura (en segundos): aparece su
 * texto y el personaje se sacude. Empieza junto con el «plop» de `sonarPresentacion`.
 */
const RISA = {
  inicio: 3.25,
  dura: 1.6,
  silabas: [
    { t: 0, dura: 0.33, texto: '¡Mua,' },
    { t: 0.42, dura: 0.16, texto: 'ja,' },
    { t: 0.64, dura: 0.15, texto: 'ja,' },
    { t: 0.84, dura: 0.14, texto: 'ja,' },
    { t: 1.02, dura: 0.13, texto: 'ja,' },
    { t: 1.18, dura: 0.42, texto: 'jaaa!' },
  ],
};

function GloboRisa() {
  return (
    <g className="globo-risa">
      <path d="M262 4H342A14 14 0 0 1 356 18V74A14 14 0 0 1 342 88H262A14 14 0 0 1 248 74V66L232 62 248 48V18A14 14 0 0 1 262 4Z" fill="#fff" stroke="#0d2624" strokeWidth="3" strokeLinejoin="round" />
      {[0, 1, 2].map((renglon) => (
        <text key={renglon} x="302" y={31 + renglon * 23} textAnchor="middle" fontSize="21" fill="#0d2624" className="font-rotulo">
          {RISA.silabas.slice(renglon * 2, renglon * 2 + 2).map(({ t, texto }, i) => (
            <tspan key={t} className="silaba" style={{ animationDelay: `${RISA.inicio + t}s` }}>
              {i > 0 && ' '}
              {texto}
            </tspan>
          ))}
        </text>
      ))}
    </g>
  );
}

/** Un sacudón por cada sílaba: de `quieto` a `riendo` y de vuelta. */
function reir(parte: Element | null, quieto: Keyframe, riendo: Keyframe) {
  const cuadros = RISA.silabas.flatMap(({ t, dura }) => [
    { ...quieto, offset: t / RISA.dura },
    { ...riendo, offset: (t + 0.05) / RISA.dura },
    { ...riendo, offset: (t + dura * 0.7) / RISA.dura },
    { ...quieto, offset: (t + dura) / RISA.dura },
  ]);
  parte?.animate(cuadros, { delay: RISA.inicio * 1000, duration: RISA.dura * 1000 });
}

/**
 * Santini Peñini partido en cabeza y cuerpo, para que se ría moviendo los hombros. Los ojos y la boca
 * abierta van dibujados encima, en la misma cuadrícula de 3 × 3 de su pixel art.
 */
function Santini() {
  const cabeza = useRef<SVGGElement>(null);
  const cuerpo = useRef<SVGGElement>(null);
  const boca = useRef<SVGGElement>(null);
  useEffect(() => {
    reir(cabeza.current, { transform: 'none' }, { transform: 'translateY(3px) rotate(-5deg)' });
    reir(cuerpo.current, { transform: 'none' }, { transform: 'translateY(-7px)' });
    reir(boca.current, { opacity: 0, transform: 'scaleY(.3)' }, { opacity: 1, transform: 'none' });
  }, []);
  return (
    <>
      <clipPath id="carga-cabeza">
        <path d="M50 0H215V112L187 117L179 131L171 138L164 144L157 153H133L121 149L111 144L103 138L91 137L87 120L50 118Z" />
      </clipPath>
      <clipPath id="carga-cuerpo">
        <path d="M0 112L86 116L91 132L103 133L112 139L122 144L133 147H157L163 138L171 132L180 126L188 112H264V382H0Z" />
      </clipPath>
      <g ref={cuerpo} className="cuerpo">
        <image href={santini} width="264" height="382" clipPath="url(#carga-cuerpo)" />
      </g>
      <g ref={cabeza} className="cabeza">
        <image href={santini} width="264" height="382" clipPath="url(#carga-cabeza)" />
        <path d="M108 84H132V88H108ZM156 84H175V88H156Z" fill="#fff" />
        <path className="pupilas" d="M115 84H124V88H115ZM161 84H170V88H161Z" fill="#1b1420" />
        <g ref={boca} className="boca">
          <path d="M117 115H165V127H162V133H156V139H147V142H135V139H126V133H120V127H117Z" fill="#5c2018" />
          <path d="M120 118H162V127H159V130H153V136H144V139H138V136H129V130H123V127H120Z" fill="#33090d" />
          <path d="M120 118H162V124H120Z" fill="#fff6ea" />
          <path d="M135 133H150V136H144V139H138V136H135Z" fill="#d0605a" />
        </g>
      </g>
    </>
  );
}

/**
 * Presentación al abrir la página: se arma el cuadrado con la "m", lo cruza una moneda como estrella
 * fugaz, se le rompe la tapa y se asoma Santini Peñini, que mira y se ríe. Se salta tocando la pantalla
 * o con una tecla.
 * Va siempre con sonido. Los navegadores lo bloquean hasta el primer toque: si pasa eso, espera con la moneda
 * en el medio a que toquen la pantalla (o una tecla) y arranca ahí. Con los sonidos apagados empieza sola.
 */
export function Carga({ cerrar }: { cerrar: () => void }) {
  const [paso, setPaso] = useState<'preparando' | 'espera' | 'muda' | 'suena'>('preparando');
  const lista = paso === 'muda' || paso === 'suena';

  useEffect(() => {
    let vigente = true;
    let empezada = false;
    const empezar = async () => {
      if (empezada) return;
      empezada = true;
      const suena = await puedeSonar();
      if (vigente) setPaso(suena ? 'suena' : sonidoActivo() ? 'espera' : 'muda');
    };
    const imagen = new Image();
    imagen.src = santini;
    imagen.decode().then(empezar, empezar);
    const tope = setTimeout(empezar, ESPERA_IMAGEN);
    return () => {
      vigente = false;
      clearTimeout(tope);
    };
  }, []);

  /** El primer toque la empieza y el siguiente la salta. Mientras se prepara no la salta: arranca con sonido. */
  const tocar = useCallback(async () => {
    if (lista) return cerrar();
    if (paso === 'preparando') return;
    setPaso((await puedeSonar(ESPERA_PERMISO)) ? 'suena' : 'muda');
  }, [paso, lista, cerrar]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Tab' || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLButtonElement) return;
      // Que no se escriba en el nombre, que está abajo.
      e.preventDefault();
      // Escape no le alcanza al navegador para dejar sonar.
      if (e.key === 'Escape') cerrar();
      else void tocar();
    };
    addEventListener('keydown', tecla);
    return () => removeEventListener('keydown', tecla);
  }, [tocar, cerrar]);

  useEffect(() => {
    if (!lista) return;
    const callar = paso === 'suena' ? sonarPresentacion() : undefined;
    const fin = setTimeout(cerrar, DURACION);
    return () => {
      clearTimeout(fin);
      callar?.();
    };
  }, [lista, paso, cerrar]);

  return (
    <div className={`carga fixed inset-0 z-[60] grid grid-cols-[100%] grid-rows-[100%] place-items-center overflow-hidden bg-bosque ${lista ? 'lista' : ''}`} onClick={() => void tocar()} onMouseDown={(e) => e.preventDefault()}>
      <Nanduti className="absolute top-1/2 left-1/2 -translate-1/2 w-[max(100vw,100vh)] max-w-none text-menta opacity-10" />
      {lista && (
        <svg viewBox="0 0 400 400" className="relative w-[min(130vw,96vh,44rem)] max-w-none overflow-visible" aria-hidden>
          <defs>
            <linearGradient id="carga-estela">
              <stop stopColor="#ffc83a" stopOpacity="0" />
              <stop offset="1" stopColor="#fff3c4" />
            </linearGradient>
            <clipPath id="carga-cuadrado">
              <rect x="110" y="110" width="180" height="180" rx="42" />
            </clipPath>
            <clipPath id="carga-abajo">
              <path d={`M${enTexto(ABAJO)}Z`} />
            </clipPath>
            {/* Hasta el fondo del cuadrado: lo de más abajo del personaje no asoma. */}
            <clipPath id="carga-hueco">
              <path d="M60-90H340V150H290V284H110V150H60Z" />
            </clipPath>
            {PIEZAS.map((p, i) => (
              <clipPath key={i} id={`carga-pieza-${i}`}>
                <path d={`M${enTexto(p)}Z`} />
              </clipPath>
            ))}
            {TROZOS.map((p, i) => (
              <clipPath key={i} id={`carga-trozo-${i}`}>
                <path d={`M${enTexto(p)}Z`} />
              </clipPath>
            ))}
          </defs>

          <rect className="contorno" x="110" y="110" width="180" height="180" rx="42" pathLength="1" fill="none" stroke="#2bd98e" strokeWidth="5" />

          {PIEZAS.map((p, i) => {
            const x = p.reduce((s, q) => s + q[0], 0) / p.length;
            const y = p.reduce((s, q) => s + q[1], 0) / p.length;
            const lejos = i < 8 ? 1.3 : 4.5;
            const estilo = {
              transformOrigin: `${x}px ${y}px`,
              '--x': `${(x - 200) * lejos}px`,
              '--y': `${(y - 200) * lejos}px`,
              '--giro': `${(i % 2 ? 1 : -1) * (44 + i * 7)}deg`,
              '--orden': i,
            } as CSSProperties;
            return (
              <g key={i} className="pieza" style={estilo}>
                <g clipPath={`url(#carga-pieza-${i})`}>
                  <Cuadrado />
                </g>
              </g>
            );
          })}

          <g className="camara">
            <g className="caja">
              <path d={`M${enTexto(FONDO)}Z`} fill="#0a4a35" stroke="#0fa566" strokeWidth="3" strokeLinejoin="round" />
              {TROZOS.map((_, i) => (
                <g key={i} className="trozo" style={{ transformOrigin: `${125 + i * 38}px 130px`, '--lado': i - 2 } as CSSProperties}>
                  <g clipPath={`url(#carga-trozo-${i})`}>
                    <Cuadrado />
                  </g>
                </g>
              ))}
              <g clipPath="url(#carga-hueco)">
                <g className="asomado">
                  <g transform="translate(98.5 -28) scale(.7)">
                    <Santini />
                  </g>
                </g>
              </g>
              <g clipPath="url(#carga-abajo)">
                <Cuadrado />
              </g>
              <g clipPath="url(#carga-cuadrado)">
                <path d={`M${enTexto(QUIEBRE)}`} fill="none" stroke="#0a7a4a" strokeWidth="7" strokeLinejoin="round" />
                <path d={`M${enTexto(QUIEBRE)}`} fill="none" stroke="#c9ffe4" strokeWidth="2.5" strokeLinejoin="round" />
              </g>
              {/* Entero, para que no se noten las uniones hasta que se rompe. */}
              <g className="entero">
                <Cuadrado />
                <g className="grietas" clipPath="url(#carga-cuadrado)" fill="none" stroke="#0d2624" strokeWidth="3" strokeLinejoin="round">
                  <path pathLength="1" d={`M${enTexto(QUIEBRE.slice(0, 7).reverse())}M187 133L178 108`} />
                  <path pathLength="1" d={`M${enTexto(QUIEBRE.slice(6))}M252 138L258 108`} />
                </g>
              </g>
            </g>
            <GloboRisa />
          </g>

          <g className="moneda">
            <g transform="rotate(45)">
              <path d="M-170 0L0-15V15Z" fill="url(#carga-estela)" />
              <path d="M-110 0L0-6V6Z" fill="#fff" opacity=".8" />
            </g>
            <g className="gira">
              <Moneda />
            </g>
          </g>
          <Estrella x={136} y={164} r={11} t={1.36} />
          <Estrella x={196} y={158} r={8} t={1.46} />
          <Estrella x={190} y={236} r={12} t={1.54} />
          <Estrella x={256} y={222} r={9} t={1.64} />
          <Estrella x={304} y={304} r={34} t={1.84} />
        </svg>
      )}
      {paso === 'espera' && (
        <div className="espera absolute grid justify-items-center gap-6 text-center">
          <svg viewBox="-25 -25 50 50" className="w-32 bajo:w-24" aria-hidden>
            <Moneda />
          </svg>
          <p className="font-rotulo text-3xl text-white bajo:text-2xl">Tocá para empezar</p>
        </div>
      )}
      <button
        className="sr-only"
        onClick={(e) => {
          e.stopPropagation();
          cerrar();
        }}
      >
        Saltar la presentación
      </button>
    </div>
  );
}
