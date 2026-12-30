import type { ReactNode } from 'react';

/** Dibujos de los controles. Toman el color del texto. */
const DIBUJOS = {
  ajustes: (
    <path
      fill="currentColor"
      stroke="none"
      fillRule="evenodd"
      d="M10 4.7L10.2 1.7L13.8 1.7L14 4.7L15.8 5.4L18 3.5L20.5 6L18.6 8.2L19.3 10L22.3 10.2L22.3 13.8L19.3 14L18.6 15.8L20.5 18L18 20.5L15.8 18.6L14 19.3L13.8 22.3L10.2 22.3L10 19.3L8.2 18.6L6 20.5L3.5 18L5.4 15.8L4.7 14L1.7 13.8L1.7 10.2L4.7 10L5.4 8.2L3.5 6L6 3.5L8.2 5.4Z M12 8.4a3.6 3.6 0 1 0 0 7.2a3.6 3.6 0 0 0 0-7.2Z"
    />
  ),
  musica: (
    <>
      <path d="M9 17.5V5.5L19 3.5V15.5" />
      <ellipse cx="6.5" cy="17.5" rx="2.5" ry="2" fill="currentColor" />
      <ellipse cx="16.5" cy="15.5" rx="2.5" ry="2" fill="currentColor" />
    </>
  ),
  sonidos: (
    <>
      <path d="M3.5 9.5H7L11.5 5.5V18.5L7 14.5H3.5Z" fill="currentColor" />
      <path d="M15 9Q17 12 15 15M18 6.5Q21.5 12 18 17.5" />
    </>
  ),
  animaciones: (
    <>
      <path d="M10 3.5L11.8 9.2L17.5 11L11.8 12.8L10 18.5L8.2 12.8L2.5 11L8.2 9.2Z" fill="currentColor" />
      <path d="M18.5 15V20.5M15.8 17.8H21.2M18.5 3V6.5M16.8 4.8H20.2" />
    </>
  ),
  pantalla: <path d="M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15" />,
  ventana: <path d="M9 4V9H4M20 9H15V4M15 20V15H20M4 15H9V20" />,
  ayuda: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.3 9.5Q9.5 7 12 7T14.7 9.4Q14.7 11 12.9 11.9Q12 12.4 12 13.5M12 16.8V17" />
    </>
  ),
  salir: <path d="M13 4H6V20H13M10.5 12H20.5M17 8.5L20.5 12L17 15.5" />,
  compartir: <path d="M8.5 9.5H6V20.5H18V9.5H15.5M12 14.5V3.5M8.5 7L12 3.5L15.5 7" />,
  cerrar: <path d="M6 6L18 18M18 6L6 18" />,
} satisfies Record<string, ReactNode>;

export type NombreIcono = keyof typeof DIBUJOS;

export function Icono({ nombre, tachado, className = 'size-6' }: { nombre: NombreIcono; tachado?: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <g opacity={tachado ? 0.55 : undefined}>{DIBUJOS[nombre]}</g>
      {tachado && <path d="M4 20L20 4" />}
    </svg>
  );
}
