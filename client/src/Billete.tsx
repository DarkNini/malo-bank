import { CUERPOS } from './piezas';

/** Renglones ondulados, como los del fondo de un billete. */
const ONDAS = Array.from({ length: 25 }, (_, i) => {
  const alto = 16 + 12 * Math.sin(i / 3);
  return `M-20 ${i * 32 - 14}q46-${alto.toFixed(1)} 92 0${'t92 0'.repeat(8)}`;
}).join('');

const RETRATOS = [
  { cuerpo: CUERPOS[0], x: 575, y: 175 },
  { cuerpo: CUERPOS[1], x: 165, y: 585 },
];

/** Fondo del centro, como un billete: Santini Peñini y Tio HC en las esquinas que dejan libres los mazos. */
export function Billete() {
  return (
    <svg viewBox="0 0 740 740" className="absolute inset-0 size-full" aria-hidden>
      <clipPath id="billete-retrato">
        <ellipse rx="82" ry="98" />
      </clipPath>
      <path d={ONDAS} fill="none" stroke="#22ce83" strokeWidth="1.6" opacity=".2" />
      <rect x="14" y="14" width="712" height="712" rx="10" fill="none" stroke="#22ce83" strokeWidth="2" opacity=".5" />
      <rect x="22" y="22" width="696" height="696" rx="6" fill="none" stroke="#22ce83" strokeWidth="1" opacity=".5" />
      {RETRATOS.map(({ cuerpo, x, y }) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <ellipse rx="84" ry="100" fill="#0a6e63" stroke="#22ce83" strokeWidth="4" />
          <ellipse rx="76" ry="92" fill="none" stroke="#22ce83" strokeWidth="1.5" opacity=".6" />
          <image href={cuerpo} x="-104" y="-97" width="208" height="301" clipPath="url(#billete-retrato)" />
        </g>
      ))}
    </svg>
  );
}
