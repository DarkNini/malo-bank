import type { ReactNode, SVGProps } from 'react';

/** Color y nombre de cada ficha, por su número. */
export const NOMBRES_FICHAS = ['Tereré', 'Arpa', 'Sombrero', 'Lapacho', 'Pelota', 'Chipa'] as const;
export const COLORES = ['#d6247a', '#1766c2', '#c9560a', '#2b7a3d', '#6d35b8', '#3b3b3b'] as const;

const DIBUJOS: ReactNode[] = [
  // Guampa de tereré con bombilla
  <g key="guampa">
    <path d="M6.5 9h9l-1.6 9.2a1.5 1.5 0 0 1-1.5 1.3H9.6a1.5 1.5 0 0 1-1.5-1.3Z" fill="#fff" />
    <path d="m12 11 3.5-7h3" fill="none" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
  </g>,
  // Arpa
  <g key="arpa" fill="none" stroke="#fff" strokeLinecap="round">
    <path d="M7 19V5c4 0 4 4 10 3.5L7.5 19.5" strokeWidth="2" strokeLinejoin="round" />
    <path d="M10 8v7M12.5 9.5v3.5" strokeWidth="1.2" />
  </g>,
  // Sombrero piri
  <g key="sombrero" fill="#fff">
    <ellipse cx="12" cy="15.5" rx="9" ry="3" />
    <path d="M7.5 14c0-5 1.5-7.5 4.5-7.5s4.5 2.5 4.5 7.5Z" />
  </g>,
  // Flor de lapacho
  <g key="flor" fill="#fff">
    {[0, 72, 144, 216, 288].map((g) => (
      <ellipse key={g} cx="12" cy="7.5" rx="2.9" ry="3.9" transform={`rotate(${g} 12 12)`} />
    ))}
  </g>,
  // Pelota
  <g key="pelota">
    <circle cx="12" cy="12" r="7.5" fill="#fff" />
    <path d="m12 8.5 3.3 2.4-1.3 3.9h-4l-1.3-3.9Z" fill="currentColor" />
  </g>,
  // Chipa
  <circle key="chipa" cx="12" cy="12" r="5.2" fill="none" stroke="#fff" strokeWidth="4.2" />,
];

export function Ficha({ indice, className = 'size-6', ...svg }: { indice: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg {...svg} viewBox="0 0 24 24" className={`shrink-0 ${className}`} style={{ color: COLORES[indice] }} aria-hidden>
      <circle cx="12" cy="12" r="11.5" fill="#fff" />
      <circle cx="12" cy="12" r="10.6" fill="currentColor" />
      {DIBUJOS[indice]}
    </svg>
  );
}

const PUNTOS: Record<number, [number, number][]> = {
  1: [[12, 12]],
  2: [[7, 7], [17, 17]],
  3: [[7, 7], [12, 12], [17, 17]],
  4: [[7, 7], [17, 7], [7, 17], [17, 17]],
  5: [[7, 7], [17, 7], [12, 12], [7, 17], [17, 17]],
  6: [[7, 6.5], [7, 12], [7, 17.5], [17, 6.5], [17, 12], [17, 17.5]],
};

export function Dado({ cara }: { cara: number }) {
  return (
    <svg viewBox="0 0 24 24" className="dado w-[7.5cqw]" role="img" aria-label={`Dado: ${cara}`}>
      <rect x="1" y="2" width="22" height="22" rx="5" fill="#012b27" opacity=".55" />
      <rect x="1" y="0.5" width="22" height="22" rx="5" fill="#fff" />
      {PUNTOS[cara]!.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y - 0.5} r="2.1" fill="#0d2624" />
      ))}
    </svg>
  );
}

const vuelta = (cantidad: number) => Array.from({ length: cantidad }, (_, i) => (i * 360) / cantidad);

/** Encaje de ñandutí: una rueda de rayos con pétalos y arcos tejidos. */
export function Nanduti({ className }: { className?: string }) {
  return (
    <svg viewBox="-100 -100 200 200" className={className} fill="none" stroke="currentColor" aria-hidden>
      {vuelta(48).map((g) => (
        <path key={g} d="M0-30V-93" strokeWidth=".5" opacity=".75" transform={`rotate(${g})`} />
      ))}
      {[34, 47, 50, 70, 73, 90].map((r) => (
        <circle key={r} r={r} strokeWidth=".6" />
      ))}
      {vuelta(24).map((g) => (
        <g key={g} transform={`rotate(${g})`}>
          <path d="M0-35C4.5-39 4.5-43 0-47-4.5-43-4.5-39 0-35Z" fill="currentColor" stroke="none" />
          <path d="M-9-73.5Q0-88 9-73.5" strokeWidth="1" />
          <circle cy="-93.5" r="3.6" strokeWidth=".9" />
        </g>
      ))}
      {vuelta(16).map((g) => (
        <g key={g} transform={`rotate(${g})`}>
          <path d="M0-51C8-57 8-64 0-69.5-8-64-8-57 0-51Z" fill="#fff" stroke="none" opacity=".92" />
          <path d="M0-54C4-58 4-63 0-66.5-4-63-4-58 0-54Z" fill="#024f48" stroke="none" />
          <circle cy="-60.5" r="1.5" fill="#ffc83a" stroke="none" />
        </g>
      ))}
    </svg>
  );
}

export function Construido({ nivel, className = '' }: { nivel: number; className?: string }) {
  if (nivel === 0) return null;
  const hotel = nivel === 5;
  return (
    <span className={`flex items-end justify-center gap-px ${className}`} aria-label={hotel ? 'Hotel' : `${nivel} casas`}>
      {Array.from({ length: hotel ? 1 : nivel }, (_, i) => (
        <svg key={i} viewBox={hotel ? '0 0 20 12' : '0 0 12 12'} className="h-full" aria-hidden>
          <path
            d={hotel ? 'M1 12V5l9-4.5L19 5v7Z' : 'M1 12V5.5l5-5 5 5V12Z'}
            fill={hotel ? '#d3281e' : '#1f8a45'}
            stroke="#fff"
            strokeWidth="1.2"
          />
        </svg>
      ))}
    </span>
  );
}

/** Dibujo de las casillas que no son terrenos. */
export function Icono({ de, className = 'w-[3.4cqw]' }: { de: string; className?: string }) {
  const trazo = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  const dibujos: Record<string, ReactNode> = {
    caja: <path {...trazo} d="M4 13a7 5.5 0 0 1 14-1l2 1v3l-2.5.5-1.5 3h-2.5l-.5-1.5h-3L9.5 19.5H7L6 17a5 5 0 0 1-2-4Zm6-4h3" />,
    cuenta: <path {...trazo} d="M3 6h18v12H3Zm3 8h6m-6-4h3m6 4c1-2 2 1 3-1" />,
    impuesto: <path {...trazo} d="M6 3h12v18l-2.5-1.8L13 21l-2.5-1.8L8 21l-2-1.5Zm3 5h6m-6 4h6" />,
    salida: <path {...trazo} strokeWidth={3} d="M3 12h16m-6-6 6 6-6 6" />,
    carcel: <path {...trazo} d="M4 3v18M9.3 3v18M14.7 3v18M20 3v18M3 6h18M3 18h18" />,
    vayaCarcel: <path {...trazo} d="M12 3v11m-4-4 4 4 4-4M4 21v-3h16v3" />,
    estacionamiento: <path {...trazo} strokeWidth={3} d="M8 20V4h5a4.5 4.5 0 0 1 0 9H8" />,
    t3: <path {...trazo} d="M4 5h16v12H4Zm0 6h16M12 5v6M7 17v2.5m10-2.5v2.5" />,
    t11: <path {...trazo} d="M3 16V9h10V5h7v11Zm3-7V5m-2 0h4M7 19.5h.01M16 19.5h.01M15 8.5h3" />,
    t18: <path {...trazo} d="M3 14h18l-2.5 5h-13ZM7 14V9h8l2 5M10 9V5" />,
    t26: <path {...trazo} d="m3 13 7-1.5L14 4l2 .5L14.5 11l5-1c2 0 2 2.5 0 3l-5 1 1.5 6-2 .5-4-6.5-5 .5-2-2Z" />,
    t9: <path {...trazo} d="M8 3h8v18H8Zm3 15h2M8 6.5h8M8 15.5h8" />,
    t21: <path {...trazo} d="M9.5 18.5h5M10.5 21.5h3M9 15.5a6.5 6.5 0 1 1 6 0Zm3-8-1.5 3.5h3L12 14.5" />,
  };
  return (
    <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} aria-hidden>
      {dibujos[de]}
    </svg>
  );
}
