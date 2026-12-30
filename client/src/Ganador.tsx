import { formatearGs, fortunaNeta, vivos } from '@malo-bank/shared';
import type { CSSProperties } from 'react';
import { usePartida } from './contexto';
import { Billete, letra } from './EscenasComun';
import { CONTENTOS, CUERPOS } from './piezas';
import { textoFinal } from './textos';

const COLORES_BILLETE = ['#2bd98e', '#ffc83a', '#35a7e0', '#f07c1c', '#ff8fb8'];
/** Lugar, demora y duración de cada billete que cae: parecen al azar, pero son siempre los mismos. */
const LLUVIA = Array.from({ length: 24 }, (_, i) => {
  const adelante = i % 3 === 0;
  const x = (i * 149 + 20) % 400;
  return {
    adelante,
    // Los que pasan por delante caen a los costados, para no tapar la cara de quien ganó.
    x: adelante ? (x < 200 ? x * 0.45 : 290 + (x - 200) * 0.5) : x,
    y: 40 + ((i * 131) % 300),
    giro: (i * 47) % 360,
    demora: -((i * 0.61) % 3.4),
    dura: 2.6 + ((i * 7) % 5) * 0.28,
    color: COLORES_BILLETE[(i * 3) % 5]!,
  };
});

/** Personaje con los pies en (x, y). `ancho` es el del dibujo parado: festejando, los brazos sobresalen. */
function Parado({ indice, x, y, ancho, festeja = false }: { indice: number; x: number; y: number; ancho: number; festeja?: boolean }) {
  const alto = (ancho * 382) / 264;
  const real = festeja ? (ancho * 320) / 264 : ancho;
  return <image href={(festeja ? CONTENTOS : CUERPOS)[indice]} x={x - real / 2} y={y - alto * 0.97} width={real} height={alto} />;
}

/** Corona con la base centrada en el origen, para una cabeza de 60 de ancho. */
const Corona = () => (
  <g stroke="#0d2624" strokeWidth="2.5" strokeLinejoin="round">
    <path d="M-30 0-36-30-17-15 0-38 17-15 36-30 30 0Q0 8-30 0Z" fill="#ffc83a" />
    <path d="M-31-7Q0 1 31-7L30 0Q0 8-30 0Z" fill="#f0a500" />
    <g strokeWidth="2">
      <circle cx="-36" cy="-31" r="4.5" fill="#fff3c4" />
      <circle cy="-39" r="5" fill="#fff3c4" />
      <circle cx="36" cy="-31" r="4.5" fill="#fff3c4" />
      <circle cy="-12" r="5" fill="#c8321f" />
    </g>
  </g>
);

function Lluvia({ adelante = false }: { adelante?: boolean }) {
  return LLUVIA.filter((b) => b.adelante === adelante).map(({ x, y, giro, demora, dura, color }, i) => (
    <g key={i} className="cae" style={{ '--x': `${x}px`, '--y': `${y}px`, '--giro': `${giro}deg`, animationDelay: `${demora}s`, animationDuration: `${dura}s` } as CSSProperties}>
      <Billete color={color} />
    </g>
  ));
}

/** Podio para quien ganó, con su fortuna, corona y lluvia de guaraníes. Si empataron suben todos, sin corona. */
export function Ganador({ ganadores }: { ganadores: string[] }) {
  const { e, nombre, indice } = usePartida();
  const varios = ganadores.length > 1;
  const titular = `¡${textoFinal(ganadores, nombre)}!`;
  const fortuna = formatearGs(fortunaNeta(e, ganadores[0]!));
  // Si se terminó el tiempo, los que siguen acompañan. Quien quebró no sube al podio.
  const siguen = varios
    ? []
    : vivos(e)
        .filter((j) => !ganadores.includes(j.id))
        .sort((a, b) => fortunaNeta(e, b.id) - fortunaNeta(e, a.id))
        .slice(0, 2);
  const paso = Math.min(108, 330 / ganadores.length);
  const ancho = varios ? Math.min(136, paso * 1.3) : 160;
  const mitad = varios ? 178 : 96;
  return (
    <g className="ganador">
      <defs>
        <radialGradient id="ganador-fondo" cy=".45">
          <stop stopColor="#0f9a60" />
          <stop offset=".55" stopColor="#024f48" />
          <stop offset="1" stopColor="#012b27" />
        </radialGradient>
        <linearGradient id="ganador-foco" x2="0" y2="1">
          <stop stopColor="#fff3c4" stopOpacity=".6" />
          <stop offset="1" stopColor="#fff3c4" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill="url(#ganador-fondo)" />
      <g className="rayos" fill="#ffc83a" opacity=".16">
        {Array.from({ length: 14 }, (_, i) => (
          <path key={i} d="M200 190 172-130H228Z" transform={`rotate(${(i * 360) / 14} 200 190)`} />
        ))}
      </g>
      <Lluvia />
      <path className="foco" d="M20 40-20 400H190Z" fill="url(#ganador-foco)" />
      <path className="foco otro" d="M380 40 420 400H210Z" fill="url(#ganador-foco)" />

      <g className="podio">
        {siguen.map((j, i) => (
          <g key={j.id}>
            <path d={i ? 'M290 338H396V400H290Z' : 'M4 320H110V400H4Z'} fill={i ? '#b9783f' : '#cddad5'} stroke="#0d2624" strokeWidth="3" />
            <text x={i ? 344 : 56} y={i ? 384 : 375} textAnchor="middle" fontSize="36" fill="#0d2624" className="font-rotulo">{i + 2}</text>
            <Parado indice={indice(j.id)} x={i ? 344 : 56} y={i ? 341 : 323} ancho={88} />
          </g>
        ))}
        <path d={`M${200 - mitad} 306H${200 + mitad}V400H${200 - mitad}Z`} fill="#22ce83" stroke="#0d2624" strokeWidth="3" />
        <path d={`M${200 - mitad} 306H${200 + mitad}V316H${200 - mitad}Z`} fill="#eafff4" stroke="#0d2624" strokeWidth="3" />
        <text x="200" y="357" textAnchor="middle" fontSize={letra(fortuna, mitad * 2 - 18, 34)} fill="#0d2624" className="font-rotulo">{fortuna}</text>
        <text x="200" y="382" textAnchor="middle" fontSize="18" fontWeight="700" fill="#0d2624">de fortuna{varios && ' cada uno'}</text>
      </g>
      {ganadores.map((id, i) => {
        const x = 200 + (i - (ganadores.length - 1) / 2) * paso;
        return (
          <g key={id} className="campeon" style={{ animationDelay: `${0.35 + i * 0.12}s` }}>
            <g className="festeja" style={{ animationDelay: `${1.2 + i * 0.2}s` }}>
              <Parado indice={indice(id)} x={x} y={308} ancho={ancho} festeja />
              {!varios && (
                <g transform={`translate(${x - 1} ${319 - ancho * 1.42}) scale(${ancho / 160})`}>
                  <g className="corona">
                    <Corona />
                  </g>
                </g>
              )}
            </g>
          </g>
        );
      })}
      <Lluvia adelante />

      <g className="titular">
        <path d="M0 0H400V44H0Z" fill="#0d2624" />
        <text x="200" y="32" textAnchor="middle" fontSize={letra(titular, 380, 30)} fill="#ffc83a" className="font-rotulo">{titular}</text>
        {Array.from({ length: 17 }, (_, i) => (
          <circle key={i} className="foquito" cx={8 + i * 24} cy="45" r="4.5" fill={i % 2 ? '#ffc83a' : '#fff3c4'} stroke="#0d2624" strokeWidth="1.5" style={{ animationDelay: `${(i % 2) * -0.4}s` }} />
        ))}
      </g>
    </g>
  );
}
