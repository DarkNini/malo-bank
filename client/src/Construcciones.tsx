import { HOTEL } from '@malo-bank/shared';

/**
 * Las casas o el hotel de un título, del color de su dueño. El borde blanco los separa de la franja del grupo,
 * que puede ser del mismo color. Se agrandan con `--casa`, el lado de una casa (ej. `[--casa:1.25rem]`).
 */
export function Construido({ nivel, color, parado = false, className = '' }: { nivel: number; color: string; parado?: boolean; className?: string }) {
  if (nivel === 0) return null;
  const hotel = nivel === HOTEL;
  return (
    <span
      role="img"
      aria-label={hotel ? 'Hotel' : nivel === 1 ? '1 casa' : `${nivel} casas`}
      className={`flex items-center justify-center ${parado ? 'flex-col' : ''} ${className}`}
    >
      {hotel ? <Hotel color={color} parado={parado} /> : Array.from({ length: nivel }, (_, i) => <Casa key={i} color={color} />)}
    </span>
  );
}

const Casa = ({ color }: { color: string }) => (
  <svg viewBox="0 0 12 12" className="size-(--casa) shrink-0">
    <path d="M1 11V5.4l5-4.3 5 4.3V11Z" fill={color} stroke="#fff" strokeWidth="1.7" strokeLinejoin="round" />
  </svg>
);

/** Edificio de techo plano con ventanas: más ancho en las filas y más alto en las columnas (`parado`). */
const Hotel = ({ color, parado }: { color: string; parado: boolean }) => (
  <svg viewBox={parado ? '0 0 15 25' : '0 0 27 14'} className={`shrink-0 ${parado ? 'w-[calc(var(--casa)*1.4)]' : 'h-[calc(var(--casa)*1.35)]'}`}>
    <path
      d={parado ? 'M1 24V5h3V1h7v4h3v19Z' : 'M1 13V4h8V1h9v3h8v9Z'}
      fill={color}
      stroke="#fff"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <path d={parado ? 'M4 8h2.6v3H4Zm4.4 0H11v3H8.4ZM4 13.5h2.6v3H4Zm4.4 0H11v3H8.4ZM6 19h3v4.2H6Z' : 'M4 6.6h2.8v3H4Zm5 0h2.8v3H9Zm6.2 0H18v3h-2.8Zm5 0H23v3h-2.8Z'} fill="#fff" />
  </svg>
);
