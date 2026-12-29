import type { ReactNode, SVGProps } from 'react';
import cara1 from './imagenes/fichas/1-cara.webp';
import camina1 from './imagenes/fichas/1-camina.webp';
import cuerpo1 from './imagenes/fichas/1-cuerpo.webp';
import cara2 from './imagenes/fichas/2-cara.webp';
import camina2 from './imagenes/fichas/2-camina.webp';
import cuerpo2 from './imagenes/fichas/2-cuerpo.webp';
import cara3 from './imagenes/fichas/3-cara.webp';
import camina3 from './imagenes/fichas/3-camina.webp';
import cuerpo3 from './imagenes/fichas/3-cuerpo.webp';
import cara4 from './imagenes/fichas/4-cara.webp';
import camina4 from './imagenes/fichas/4-camina.webp';
import cuerpo4 from './imagenes/fichas/4-cuerpo.webp';
import cara5 from './imagenes/fichas/5-cara.webp';
import camina5 from './imagenes/fichas/5-camina.webp';
import cuerpo5 from './imagenes/fichas/5-cuerpo.webp';
import cara6 from './imagenes/fichas/6-cara.webp';
import camina6 from './imagenes/fichas/6-camina.webp';
import cuerpo6 from './imagenes/fichas/6-cuerpo.webp';

/** Los personajes, por su número de ficha. Sus imágenes van en `imagenes/fichas`. */
const PERSONAJES = [
  { nombre: 'Santini Peñini', color: '#d6247a', cara: cara1, cuerpo: cuerpo1, camina: camina1 },
  { nombre: 'Tio HC', color: '#1766c2', cara: cara2, cuerpo: cuerpo2, camina: camina2 },
  { nombre: 'Memecho', color: '#00a6b4', cara: cara3, cuerpo: cuerpo3, camina: camina3 },
  { nombre: 'Don Pintos', color: '#2b7a3d', cara: cara4, cuerpo: cuerpo4, camina: camina4 },
  { nombre: 'Horse Jimenez', color: '#6d35b8', cara: cara5, cuerpo: cuerpo5, camina: camina5 },
  { nombre: 'El Sobrino', color: '#dc2626', cara: cara6, cuerpo: cuerpo6, camina: camina6 },
] as const;
export const COLORES = PERSONAJES.map((p) => p.color);
/** Imagen de cuerpo entero (264 × 382) de cada personaje, para usar dentro de un SVG. */
export const CUERPOS = PERSONAJES.map((p) => p.cuerpo);
export const NOMBRES_FICHAS = PERSONAJES.map((p) => p.nombre);

/** La cara del personaje en un círculo de su color. */
export function Ficha({ indice, className = 'size-6', ...svg }: { indice: number } & SVGProps<SVGSVGElement>) {
  const { color, cara } = PERSONAJES[indice]!;
  return (
    <svg {...svg} viewBox="0 0 24 24" className={`shrink-0 ${className}`} aria-hidden>
      <circle cx="12" cy="12" r="12" fill="#fff" />
      <circle cx="12" cy="12" r="11.2" fill={color} />
      <image href={cara} x="2" y="2" width="20" height="20" style={{ clipPath: 'circle(50%)' }} />
    </svg>
  );
}

/** El personaje de cuerpo entero, parado sobre una base de su color. Los gestos están en estilo.css. */
export function Personaje({
  indice,
  gesto = 'respira',
  haciaIzquierda = false,
  className = '',
}: {
  indice: number;
  gesto?: 'respira' | 'salta' | 'camina';
  /** Solo cambia algo al caminar: parados miran al frente. */
  haciaIzquierda?: boolean;
  className?: string;
}) {
  const { color, cuerpo } = PERSONAJES[indice]!;
  return (
    <span className={`relative inline-block aspect-[264/420] shrink-0 ${className}`} aria-hidden>
      <svg viewBox="0 0 264 420" className="absolute inset-0 size-full">
        <ellipse cx="132" cy="370" rx="130" ry="50" fill="#0d2624" opacity=".35" />
        <ellipse cx="132" cy="364" rx="124" ry="50" fill="#fff" />
        <ellipse cx="132" cy="361" rx="113" ry="42" fill={color} />
      </svg>
      {gesto === 'camina' ? (
        <Caminata indice={indice} haciaIzquierda={haciaIzquierda} className="absolute top-0 left-1/2 w-[121.2%] -translate-x-1/2" />
      ) : (
        <img src={cuerpo} alt="" draggable={false} className={`personaje ${gesto}`} style={{ animationDelay: `${indice * -0.7}s` }} />
      )}
    </span>
  );
}

/** El personaje de costado, dando pasos en el lugar: una tira de 4 dibujos de 320 × 382. */
export function Caminata({ indice, haciaIzquierda = false, className = '' }: { indice: number; haciaIzquierda?: boolean; className?: string }) {
  return (
    <span className={`block aspect-[320/382] ${className}`} aria-hidden>
      <span className={`caminata block size-full ${haciaIzquierda ? '-scale-x-100' : ''}`} style={{ backgroundImage: `url(${PERSONAJES[indice]!.camina})` }} />
    </span>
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
