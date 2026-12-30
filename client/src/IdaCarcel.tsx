import { formatearGs, MULTA_CARCEL } from '@malo-bank/shared';
import { usePartida } from './contexto';
import { letra, useSonido } from './EscenasComun';
import { TRISTES } from './piezas';

function Escudo({ x, y, sol }: { x: number; y: number; sol: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-30-32Q0-46 30-32Q34 12 0 38Q-34 12-30-32Z" fill="#fff" stroke="#024f48" strokeWidth="2.5" />
      {sol ? (
        <>
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d="M0-11 2.5-21H-2.5Z" fill="#22ce83" transform={`translate(0 -4) rotate(${i * 30})`} />
          ))}
          <text y="0" textAnchor="middle" fontSize="11" fill="#024f48" className="font-rotulo">Gs.</text>
        </>
      ) : (
        <path d="M-14-20V12M-5-20V16M5-20V16M14-20V12M-18-14H18M-18 6H18" stroke="#0a6e63" strokeWidth="3" strokeLinecap="round" />
      )}
      <path d="M-27 13H27L23 26H-23Z" fill="#024f48" />
      <text y="22.5" textAnchor="middle" fontSize="8" fill="#fff" className="font-rotulo">MALO BANK</text>
    </g>
  );
}

/** El personaje, de la cintura para arriba. Con el flash le aparece el traje a rayas. */
function Preso({ indice }: { indice: number }) {
  const imagen = { href: TRISTES[indice], x: 26, y: 62, width: 349, height: 417 };
  return (
    <g className="preso">
      <defs>
        {/* Solo lo oscuro, que es la ropa: la piel, la camisa y los billetes quedan sin rayas. */}
        <filter id="preso-ropa" colorInterpolationFilters="sRGB">
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -4 0 0 2.4 0" />
        </filter>
        <mask id="preso-traje" maskUnits="userSpaceOnUse" x="0" y="224" width="400" height="180">
          <image {...imagen} filter="url(#preso-ropa)" />
        </mask>
        <pattern id="preso-rayas" width="10" height="26" patternUnits="userSpaceOnUse">
          <rect width="10" height="13" fill="#f3f0e4" />
        </pattern>
      </defs>
      <g className="encoge">
        <image {...imagen} />
        <rect className="rayas" y="224" width="400" height="180" fill="url(#preso-rayas)" mask="url(#preso-traje)" />
        <g className="sudor" fill="#6fc3ee" stroke="#0d2624" strokeWidth="1.5">
          <path d="M124 118q9 14 0 18t0-18Z" />
          <path d="M278 104q9 14 0 18t0-18Z" />
        </g>
      </g>
    </g>
  );
}

/** Cuando las rejas tocan el piso, según `.rejas` en escenas.css. */
const GOLPE = [1.76];

/** Foto policial del jugador que va preso: flash, caen las rejas y sale el sello. */
export function IdaCarcel({ jugador }: { jugador: string }) {
  const { nombre, indice } = usePartida();
  const quien = nombre(jugador);
  useSonido('reja', GOLPE);
  return (
    <g className="ida-carcel">
      {/* Todo sobra un poco de los bordes, para cuando tiembla. */}
      <rect x="-10" y="-10" width="420" height="420" fill="#e4eeea" />
      {[0, 1, 2, 3].flatMap((f) =>
        [0, 1, 2, 3, 4].map((c) => (
          <Escudo key={`${f}-${c}`} x={c * 92 + (f % 2 ? 46 : 0)} y={92 + f * 96} sol={(f + c) % 2 === 0} />
        )),
      )}
      <rect x="-10" y="-10" width="420" height="52" fill="#024f48" />
      <text x="200" y="28" textAnchor="middle" fontSize="18" fill="#fff" className="titulo font-rotulo">
        DEPARTAMENTO DE MALOS PAGADORES
      </text>
      <Preso indice={indice(jugador)} />
      <rect className="frio" x="-10" y="-10" width="420" height="420" fill="#a6bbe6" />
      <rect className="flash" width="400" height="400" fill="#fff" />
      <g className="rejas">
        <g className="sacudida" fill="#5c7470" stroke="#0d2624" strokeWidth="2.5">
          {[50, 150, 250, 350].map((x) => (
            <rect key={x} x={x - 8} y="-20" width="16" height="440" rx="5" />
          ))}
          <rect x="-10" y="50" width="420" height="16" />
          <rect x="-10" y="380" width="420" height="16" />
        </g>
      </g>
      <g className="cartel" textAnchor="middle">
        <path d="M134 314 164 238M266 314 236 238" stroke="#0d2624" strokeWidth="3" />
        <rect x="108" y="310" width="184" height="70" rx="6" fill="#0d2624" stroke="#fff" strokeWidth="2.5" />
        <text x="200" y="346" fontSize={letra(quien, 168, 33)} fill="#fff" className="font-rotulo">{quien}</text>
        <text x="200" y="369" fontSize="16" fontWeight="700" fill="#2bd98e">Multa: {formatearGs(MULTA_CARCEL)}</text>
      </g>
      <g className="sello">
        <g transform="rotate(-4 200 44)">
          <rect x="42" y="14" width="316" height="60" rx="8" fill="#ffc83a" stroke="#0d2624" strokeWidth="5" />
          <text x="200" y="59" textAnchor="middle" fontSize="43" fill="#0d2624" className="font-rotulo">
            ¡A LA CÁRCEL!
          </text>
        </g>
      </g>
    </g>
  );
}
