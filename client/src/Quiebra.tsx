import { tituloDe } from '@malo-bank/shared';
import type { CSSProperties } from 'react';
import { usePartida } from './contexto';
import { Billete, FUENTE_TEXTO, letra, useSonido } from './EscenasComun';
import { CUERPOS, Ficha } from './piezas';

/** Cuando la persiana toca el piso, según `.persiana` en escenas.css. */
const GOLPE = [1.77];
/** Con más bienes que estos ya no se distingue nada. */
const MAXIMO_BIENES = 10;

const Polilla = ({ x, y, t }: { x: number; y: number; t: number }) => (
  <g transform={`translate(${x} ${y})`} className="polilla">
    <g className="revolotea" style={{ animationDelay: `${t}s` }} stroke="#0d2624" strokeWidth="1.5" strokeLinejoin="round">
      <path className="ala" d="M0 0Q-16-16-18-3-17 7 0 4Z" fill="#cdbb94" />
      <path className="ala" d="M0 0Q16-16 18-3 17 7 0 4Z" fill="#e2d3b0" />
      <path d="M-2-5-6-12M2-5 6-12" fill="none" />
      <ellipse cy="1" rx="3" ry="7" fill="#7d6a48" />
    </g>
  </g>
);

/** Vuelan del jugador a quien se queda con todo. */
function Bienes({ titulos }: { titulos: number[] }) {
  const tarjetas = titulos.slice(0, MAXIMO_BIENES).map((n) => {
    const t = tituloDe(n);
    return (
      <g key={n}>
        <rect x="-15" y="-20" width="30" height="40" rx="3" fill="#fff" stroke="#0d2624" strokeWidth="1.5" />
        <rect x="-12" y="-17" width="24" height="11" style={{ fill: t.tipo === 'terreno' ? `var(--color-${t.grupo})` : 'var(--color-bosque)' }} />
        <path d="M-10 0H10M-10 6H10M-10 12H3" stroke="#9db4ac" strokeWidth="2.5" />
      </g>
    );
  });
  const billetes = ['#2bd98e', '#ffc83a', '#35a7e0'].map((color) => <Billete key={color} color={color} />);
  return [...billetes, ...tarjetas].map((bien, i) => (
    <g key={i} className="bien" style={{ '--giro': `${(i % 2 ? 1 : -1) * (12 + i * 5)}deg`, '--alto': `${60 + (i % 4) * 38}px`, animationDelay: `${0.35 + i * 0.09}s` } as CSSProperties}>
      {bien}
    </g>
  ));
}

function Billetera() {
  return (
    <g className="billetera" transform="translate(286 280)">
      <g stroke="#0d2624" strokeWidth="2.5" strokeLinejoin="round">
        <path d="M-52-34Q0-50 52-34L56 30Q0 42-56 30Z" fill="#6b3f22" />
        <path d="M-46-28Q0-42 46-28L48 4Q0-8-48 4Z" fill="#2c170b" />
        <path d="M-50-4Q0 12 50-4L56 30Q0 42-56 30Z" fill="#a4683a" />
        <path d="M-48 3Q0 19 48 3" fill="none" stroke="#e0b184" strokeWidth="1.8" strokeDasharray="5 4" />
      </g>
      {/* Telaraña */}
      <path d="M-46-28Q-30-6-8-34M-46-28-22-12M-41-12Q-32-14-30-32M-35-9Q-24-14-20-33" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="1.3" />
    </g>
  );
}

/** El barril de quien se quedó hasta sin camisa. */
function Barril() {
  return (
    <g className="barril" stroke="#0d2624" strokeWidth="2.5" strokeLinejoin="round">
      <path d="M88 224 97 197M170 224 161 197" stroke="#6b3f22" strokeWidth="7" strokeLinecap="round" />
      <path d="M68 218Q129 206 190 218Q202 262 188 308Q129 320 70 308Q56 262 68 218Z" fill="#b9783f" />
      <path d="M94 214Q86 262 95 313M129 212V316M164 214Q172 262 163 313" fill="none" stroke="#7d4c22" strokeWidth="2" />
      <path d="M65 230Q129 218 193 230L195 242Q129 230 63 242ZM63 282Q129 294 195 282L193 295Q129 307 65 295Z" fill="#8fa8a0" />
    </g>
  );
}

/** Se lleva el banco la plata: un edificio con columnas. */
const Banco = () => (
  <g>
    <circle r="28" fill="#22ce83" stroke="#fff" strokeWidth="3" />
    <path d="M-17-6 0-17 17-6ZM-13-2V10M-4.5-2V10M4.5-2V10M13-2V10M-17 14H17" fill="#024f48" stroke="#024f48" strokeWidth="4" strokeLinejoin="round" />
  </g>
);

/** Se le van los bienes, baja la persiana de su negocio y queda en un barril con la billetera vacía. */
export function Quiebra({ jugador, acreedor, titulos }: { jugador: string; acreedor: string | null; titulos: number[] }) {
  const { nombre, indice } = usePartida();
  const quien = nombre(jugador);
  useSonido('reja', GOLPE);
  const cartel = `LO DE ${quien.toUpperCase()}`;
  const titular = `¡${quien} quebró!`;
  const destino = acreedor === null ? 'Sus bienes vuelven al banco' : `Se queda con todo: ${nombre(acreedor)}`;
  return (
    <g className="quiebra">
      <clipPath id="quiebra-hueco">
        <path d="M36 84H364V334H36Z" />
      </clipPath>
      {/* Frente del negocio */}
      <rect x="-10" y="-10" width="420" height="420" fill="#bcd8cb" />
      <path d="M0 110H36M0 160H36M0 210H36M0 260H36M0 310H36M364 110H400M364 160H400M364 210H400M364 260H400M364 310H400" stroke="#9dbfb0" strokeWidth="3" />
      <path d="M36 84H364V334H36Z" fill="#123c37" />
      <g fill="#ffc83a" fillOpacity=".5">
        <path d="M56 150H344V155H56ZM56 214H344V219H56Z" fill="#0a6e63" fillOpacity="1" />
        <path d="M80 128H100V150H80ZM112 134H140V150H112ZM250 124H268V150H250ZM280 136H320V150H280ZM70 192H96V214H70ZM240 190H262V214H240ZM276 196H330V214H276Z" />
      </g>
      <g clipPath="url(#quiebra-hueco)">
        <g className="persiana">
          <rect x="36" y="70" width="328" height="264" fill="#8c9f99" />
          {Array.from({ length: 16 }, (_, i) => (
            <path key={i} d={`M36 ${84 + i * 16}H364`} stroke="#667a74" strokeWidth="4" />
          ))}
          <rect x="36" y="322" width="328" height="12" fill="#4d6660" />
        </g>
      </g>
      <path d="M36 84H364V334H36Z" fill="none" stroke="#0d2624" strokeWidth="4" />
      {/* Toldo */}
      <g stroke="#0d2624" strokeWidth="2">
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={`M${26 + i * 38.6} 66H${64.6 + i * 38.6}V88A19.3 13 0 0 1 ${26 + i * 38.6} 88Z`} fill={i % 2 ? '#fff' : '#22ce83'} />
        ))}
      </g>
      <path d="M-10 334H410V410H-10Z" fill="#7d948d" />
      <g className="letrero">
        <rect x="24" y="12" width="276" height="46" rx="6" fill="#024f48" stroke="#0d2624" strokeWidth="3" />
        <text x="162" y="45" textAnchor="middle" fontSize={letra(cartel, 256, 28)} fill="#fff" className="font-rotulo">{cartel}</text>
      </g>

      <g className="embargo">
        <g transform="rotate(-6 280 146)">
          <rect x="202" y="114" width="156" height="64" rx="4" fill="#fff" stroke="#c8321f" strokeWidth="5" />
          <text x="280" y="144" textAnchor="middle" fontSize="23" fill="#c8321f" className="font-rotulo">EMBARGADO</text>
          <text x="280" y="165" textAnchor="middle" fontSize="15" fontWeight="700" fill="#0d2624">por Malo Bank</text>
        </g>
      </g>

      <ellipse cx="129" cy="340" rx="72" ry="12" fill="#0d2624" opacity=".35" />
      <g className="quebrado">
        <image href={CUERPOS[indice(jugador)]} x="45" y="96" width="170" height="246" />
        <Barril />
      </g>
      <Billetera />
      <Polilla x={262} y={238} t={0} />
      <Polilla x={304} y={232} t={-0.9} />
      <Polilla x={338} y={250} t={-1.7} />

      <g className="acreedor" transform="translate(352 38)">
        {acreedor === null ? <Banco /> : <Ficha indice={indice(acreedor)} x={-30} y={-30} width={60} height={60} className="" />}
      </g>
      <Bienes titulos={titulos} />

      <g className="pie">
        <path d="M-10 346H410V410H-10Z" fill="#0d2624" />
        <text x="200" y="374" textAnchor="middle" fontSize={letra(titular, 370, 27)} fill="#ffc83a" className="font-rotulo">{titular}</text>
        <text x="200" y="393" textAnchor="middle" fontSize={letra(destino, 370, 17, FUENTE_TEXTO)} fontWeight="700" fill="#fff">{destino}</text>
      </g>
    </g>
  );
}
