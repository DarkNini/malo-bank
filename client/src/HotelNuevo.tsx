import { terrenoDe, tituloDe } from '@malo-bank/shared';
import { usePartida } from './contexto';
import { FUENTE_TEXTO, letra, useSonido } from './EscenasComun';
import { CUERPOS, Ficha } from './piezas';
import { nombreCorto } from './textos';

const PISOS = 5;
/** Un martillazo cuando cae cada piso y otros sueltos entre medio, según `.piso` en escenas.css. */
const MARTILLAZOS = [0.5, 0.64, 0.88, 1.08, 1.17, 1.28, 1.48, 1.57, 1.68, 1.94];
const ALTO_PISO = 34;
/** Altura de la vereda, donde se apoya todo. */
const SUELO = 334;

const Lapacho = ({ x, alto }: { x: number; alto: number }) => (
  <g transform={`translate(${x} ${SUELO}) scale(${alto / 100})`}>
    <path d="M-4 0Q-1-30-6-52L0-46 7-56Q3-28 5 0Z" fill="#5b3a25" />
    <path d="M-34-58Q-40-82-16-84-8-104 12-96 34-96 32-74 44-58 22-52 4-42-12-52-30-46-34-58Z" fill="#e36aa5" />
    <path d="M-22-68Q-20-80-8-78M4-86Q16-90 20-78M-2-60Q8-66 16-60" fill="none" stroke="#ffb3d3" strokeWidth="4" strokeLinecap="round" />
  </g>
);

const Polvo = ({ x, r, t }: { x: number; r: number; t: number }) => (
  <g transform={`translate(${x} ${SUELO})`}>
    <g className="polvo" style={{ animationDelay: `${t}s` }} fill="#e8dcc0">
      <circle cy={-r * 0.4} r={r} />
      <circle cx={r} cy={-r * 0.1} r={r * 0.7} />
      <circle cx={-r} cy={-r * 0.1} r={r * 0.75} />
    </g>
  </g>
);

function Piso({ n }: { n: number }) {
  const y = SUELO - (n + 1) * ALTO_PISO;
  return (
    <g className="piso" style={{ animationDelay: `${0.7 + n * 0.2}s` }}>
      <rect x="126" y={y} width="148" height={ALTO_PISO} fill="#d3281e" stroke="#0d2624" strokeWidth="2.5" />
      <rect x="122" y={y - 3} width="156" height="7" rx="2" fill="#fff" stroke="#0d2624" strokeWidth="2" />
      {n === 0 ? (
        <>
          <path d="M178 334V308H222V334M200 308V334" fill="#ffe9a3" stroke="#0d2624" strokeWidth="2.5" />
          <path d="M170 308H230L224 299H176Z" fill="#22ce83" stroke="#0d2624" strokeWidth="2" />
        </>
      ) : null}
      {(n === 0 ? [138, 238] : [138, 171, 205, 238]).map((x, i) => (
        <g key={x} stroke="#0d2624" strokeWidth="2">
          <rect x={x} y={y + 10} width="24" height="17" fill="#33524d" />
          {/* Alguna ventana queda apagada. */}
          {(n * 3 + i) % 7 !== 3 && <rect className="luz" x={x} y={y + 10} width="24" height="17" fill="#ffe07a" style={{ animationDelay: `${1.95 + ((n * 5 + i * 3) % 7) * 0.05}s` }} />}
        </g>
      ))}
    </g>
  );
}

/** Pluma de obra: deja caer los pisos y se va cuando el hotel está listo. */
const Grua = () => (
  <g className="grua" stroke="#0d2624" strokeWidth="2">
    <path d="M318 334V52H334V334Z" fill="#ffc83a" />
    <path d="M318 82 334 66M318 112 334 96M318 142 334 126M318 172 334 156M318 202 334 186M318 232 334 216M318 262 334 246M318 292 334 276M318 322 334 306" />
    <path d="M112 62H372V74H112ZM326 34 200 62M326 34 366 62M326 34V62" fill="#ffc83a" />
    <path d="M346 74H372V94H346Z" fill="#4d6660" />
    <g className="carrito">
      <path d="M186 74H214V82H186ZM200 82V112" fill="#4d6660" />
      <path d="M200 112Q192 120 200 126 208 126 207 119" fill="none" strokeWidth="3" />
    </g>
  </g>
);

const Tapial = () => (
  <g className="tapial" stroke="#0d2624" strokeWidth="2">
    {Array.from({ length: 11 }, (_, i) => (
      <path key={i} d={`M${90 + i * 20} 298H${110 + i * 20}V334H${90 + i * 20}Z`} fill={i % 2 ? '#0a6e63' : '#22ce83'} />
    ))}
    <rect x="164" y="304" width="72" height="22" fill="#fff" />
    <text x="200" y="321" textAnchor="middle" fontSize="16" fill="#0d2624" stroke="none" className="font-rotulo">EN OBRA</text>
  </g>
);

/** El hotel se levanta en cámara rápida, con los días y las noches pasando de largo. */
export function HotelNuevo({ jugador, titulos }: { jugador: string; titulos: number[] }) {
  const { nombre, indice } = usePartida();
  useSonido('martillo', MARTILLAZOS);
  const calles = titulos.length > 1 ? new Intl.ListFormat('es').format(titulos.map(nombreCorto)) : tituloDe(titulos[0]!).nombre;
  const quien = titulos.length > 1 ? `${titulos.length} hoteles de ${nombre(jugador)}` : `Hotel de ${nombre(jugador)}`;
  return (
    <g className="hotel-nuevo">
      <defs>
        <linearGradient id="hotel-noche" x2="0" y2="1">
          <stop stopColor="#0a1f3d" />
          <stop offset="1" stopColor="#35568a" />
        </linearGradient>
        <linearGradient id="hotel-dia" x2="0" y2="1">
          <stop stopColor="#4cb8ee" />
          <stop offset="1" stopColor="#d5f1ff" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill="url(#hotel-noche)" />
      <path d="M36 60h.01M92 28h.01M150 66h.01M250 30h.01M300 84h.01M372 50h.01M348 130h.01M58 130h.01M96 178h.01M318 190h.01" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      <rect className="dia" width="400" height="400" fill="url(#hotel-dia)" />
      <g className="astros">
        <circle cx="200" cy="574" r="27" fill="#ffc83a" stroke="#fff3c4" strokeWidth="5" />
        <path d="M212 70A26 26 0 1 0 228 112 21 21 0 1 1 212 70Z" fill="#fff3c4" />
      </g>
      {/* Ciudad de fondo */}
      <path d="M0 334V236H34V212H66V258H96V226H122V334ZM278 334V244H306V206H340V250H366V224H400V334Z" fill="#17364a" />
      <path d="M12 250h.01M24 266h.01M46 228h.01M54 246h.01M108 242h.01M318 222h.01M328 240h.01M378 240h.01M388 258h.01M292 262h.01" stroke="#ffe07a" strokeWidth="5" strokeLinecap="square" />
      <Lapacho x={52} alto={104} />
      <Lapacho x={366} alto={86} />
      <path d="M0 334H400V400H0Z" fill="#6d7f7a" />
      <path d="M0 334H400" stroke="#0d2624" strokeWidth="3" />

      <clipPath id="hotel-sobre-el-suelo">
        <path d={`M0 0H400V${SUELO}H0Z`} />
      </clipPath>
      <g clipPath="url(#hotel-sobre-el-suelo)">
        <Grua />
      </g>
      <g className="casitas">
        {[126, 163, 200, 237].map((x) => (
          <path key={x} d={`M${x} 334V310L${x + 17} 294 ${x + 34} 310V334Z`} fill="#1f8a45" stroke="#fff" strokeWidth="2.5" />
        ))}
      </g>
      {Array.from({ length: PISOS }, (_, i) => (
        <Piso key={i} n={i} />
      ))}
      <g className="cartel-hotel">
        <path d="M150 164V118M250 164V118" stroke="#0d2624" strokeWidth="5" />
        <rect x="108" y="92" width="184" height="56" rx="8" fill="#0d2624" stroke="#ffc83a" strokeWidth="4" />
        <text x="200" y="136" textAnchor="middle" fontSize="46" letterSpacing="4" fill="#5a4a44" className="font-rotulo">HOTEL</text>
        <g className="neon">
          <rect x="102" y="86" width="196" height="68" rx="13" fill="none" stroke="#ffc83a" strokeOpacity=".35" strokeWidth="9" />
          <text x="200" y="136" textAnchor="middle" fontSize="46" letterSpacing="4" fill="#ffe07a" stroke="#ff8a3a" strokeWidth="1.5" className="font-rotulo">HOTEL</text>
        </g>
      </g>
      <g clipPath="url(#hotel-sobre-el-suelo)">
        <Tapial />
      </g>
      <image className="dueno" href={CUERPOS[indice(jugador)]} x="284" y="232" width="78" height="113" />
      <Polvo x={130} r={26} t={0.48} />
      <Polvo x={200} r={34} t={0.44} />
      <Polvo x={272} r={26} t={0.5} />
      <Polvo x={112} r={18} t={1.18} />
      <Polvo x={288} r={18} t={1.38} />
      <Polvo x={160} r={24} t={1.92} />
      <Polvo x={246} r={24} t={1.96} />

      <g className="pie">
        <path d="M0 346H400V400H0Z" fill="#0d2624" />
        {titulos.map((t, i) => (
          <rect key={t} x={(i * 400) / titulos.length} y="346" width={400 / titulos.length} height="8" style={{ fill: `var(--color-${terrenoDe(t).grupo})` }} />
        ))}
        <text x="222" y="377" textAnchor="middle" fontSize={letra(calles, 320, 23)} fill="#fff" className="font-rotulo">{calles}</text>
        <text x="222" y="394" textAnchor="middle" fontSize={letra(quien, 310, 16, FUENTE_TEXTO)} fontWeight="700" fill="#2bd98e">{quien}</text>
        <Ficha indice={indice(jugador)} x={8} y={340} width={56} height={56} className="" />
      </g>
    </g>
  );
}
