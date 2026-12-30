import type { ReactNode, SVGProps } from 'react';
import cara1 from './imagenes/fichas/1-cara.webp';
import camina1 from './imagenes/fichas/1-camina.webp';
import cuerpo1 from './imagenes/fichas/1-cuerpo.webp';
import festeja1 from './imagenes/fichas/1-festeja.webp';
import triste1 from './imagenes/fichas/1-triste.webp';
import cara2 from './imagenes/fichas/2-cara.webp';
import camina2 from './imagenes/fichas/2-camina.webp';
import cuerpo2 from './imagenes/fichas/2-cuerpo.webp';
import festeja2 from './imagenes/fichas/2-festeja.webp';
import triste2 from './imagenes/fichas/2-triste.webp';
import cara3 from './imagenes/fichas/3-cara.webp';
import camina3 from './imagenes/fichas/3-camina.webp';
import cuerpo3 from './imagenes/fichas/3-cuerpo.webp';
import festeja3 from './imagenes/fichas/3-festeja.webp';
import triste3 from './imagenes/fichas/3-triste.webp';
import cara4 from './imagenes/fichas/4-cara.webp';
import camina4 from './imagenes/fichas/4-camina.webp';
import cuerpo4 from './imagenes/fichas/4-cuerpo.webp';
import festeja4 from './imagenes/fichas/4-festeja.webp';
import triste4 from './imagenes/fichas/4-triste.webp';
import cara5 from './imagenes/fichas/5-cara.webp';
import camina5 from './imagenes/fichas/5-camina.webp';
import cuerpo5 from './imagenes/fichas/5-cuerpo.webp';
import festeja5 from './imagenes/fichas/5-festeja.webp';
import triste5 from './imagenes/fichas/5-triste.webp';
import cara6 from './imagenes/fichas/6-cara.webp';
import camina6 from './imagenes/fichas/6-camina.webp';
import cuerpo6 from './imagenes/fichas/6-cuerpo.webp';
import festeja6 from './imagenes/fichas/6-festeja.webp';
import triste6 from './imagenes/fichas/6-triste.webp';

/** Los personajes, por su número de ficha. Sus imágenes van en `imagenes/fichas`. */
const PERSONAJES = [
  { nombre: 'Santini Peñini', color: '#d6247a', cara: cara1, cuerpo: cuerpo1, camina: camina1, festeja: festeja1, triste: triste1 },
  { nombre: 'Tio HC', color: '#1766c2', cara: cara2, cuerpo: cuerpo2, camina: camina2, festeja: festeja2, triste: triste2 },
  { nombre: 'Memecho', color: '#00a6b4', cara: cara3, cuerpo: cuerpo3, camina: camina3, festeja: festeja3, triste: triste3 },
  { nombre: 'Don Pintos', color: '#2b7a3d', cara: cara4, cuerpo: cuerpo4, camina: camina4, festeja: festeja4, triste: triste4 },
  { nombre: 'Horse Jimenez', color: '#6d35b8', cara: cara5, cuerpo: cuerpo5, camina: camina5, festeja: festeja5, triste: triste5 },
  { nombre: 'El Sobrino', color: '#dc2626', cara: cara6, cuerpo: cuerpo6, camina: camina6, festeja: festeja6, triste: triste6 },
] as const;
export const COLORES = PERSONAJES.map((p) => p.color);
/** Imagen de cuerpo entero (264 × 382) de cada personaje, para usar dentro de un SVG. */
export const CUERPOS = PERSONAJES.map((p) => p.cuerpo);
/** Contentos y tristes. Son más anchos (320 × 382), con el personaje en el mismo lugar. */
export const CONTENTOS = PERSONAJES.map((p) => p.festeja);
export const TRISTES = PERSONAJES.map((p) => p.triste);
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

type Gesto = 'respira' | 'salta' | 'camina' | 'habla' | 'festeja' | 'triste' | 'preso';

/** El personaje de cuerpo entero, parado sobre una base de su color. Los gestos están en estilos/fichas.css. */
export function Personaje({
  indice,
  gesto = 'respira',
  haciaIzquierda = false,
  className = '',
}: {
  indice: number;
  gesto?: Gesto;
  /** Solo cambia algo al caminar: parados miran al frente. */
  haciaIzquierda?: boolean;
  className?: string;
}) {
  const { color, cuerpo, festeja, triste } = PERSONAJES[indice]!;
  const animo = gesto === 'festeja' ? festeja : gesto === 'triste' || gesto === 'preso' ? triste : null;
  return (
    <span className={`relative inline-block aspect-[264/420] shrink-0 ${className}`} aria-hidden>
      {gesto === 'preso' && <span className="absolute inset-0 rounded-[6%] bg-[#93aaa4]" />}
      <svg viewBox="0 0 264 420" className="absolute inset-0 size-full">
        <ellipse cx="132" cy="370" rx="130" ry="50" fill="#0d2624" opacity=".35" />
        <ellipse cx="132" cy="364" rx="124" ry="50" fill="#fff" />
        <ellipse cx="132" cy="361" rx="113" ry="42" fill={color} />
      </svg>
      {gesto === 'camina' ? (
        <Caminata indice={indice} haciaIzquierda={haciaIzquierda} className="absolute top-0 left-1/2 w-[121.2%] -translate-x-1/2" />
      ) : (
        <img
          src={animo ?? cuerpo}
          alt=""
          draggable={false}
          className={`personaje ${gesto} ${animo ? 'con-animo' : ''}`}
          // Al respirar y al saltar, cada uno va a su ritmo.
          style={gesto === 'festeja' ? undefined : { animationDelay: `${indice * -0.7}s` }}
        />
      )}
      {gesto === 'festeja' && <Brillo />}
      {gesto === 'triste' && <Nube />}
      {gesto === 'preso' && <Rejas />}
    </span>
  );
}

/** Destellos y un corazón de billete, para quien festeja. */
function Brillo() {
  return (
    <svg viewBox="0 0 264 420" className="absolute inset-0 size-full overflow-visible">
      {[[8, 96, 1], [262, 150, 0.8], [238, 20, 1.1], [-6, 236, 0.75]].map(([x, y, t], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${t})`}>
          <path className="ficha-destello" style={{ animationDelay: `${i * 0.16}s` }} d="M0-34 8-8 34 0 8 8 0 34-8 8-34 0-8-8Z" fill="#ffc83a" stroke="#fff" strokeWidth="6" paintOrder="stroke" />
        </g>
      ))}
      <g transform="translate(26 26)">
        <g className="ficha-corazon">
          <path d="M0 40C-58 0-40-40-16-34-6-32 0-20 0-20S6-32 16-34C40-40 58 0 0 40Z" fill="#22ce83" stroke="#fff" strokeWidth="12" paintOrder="stroke" strokeLinejoin="round" />
          <text y="11" textAnchor="middle" fontSize="28" fill="#024f48" className="font-rotulo">Gs</text>
        </g>
      </g>
    </svg>
  );
}

/** Una nube con lluvia, para quien está triste. */
function Nube() {
  return (
    <svg viewBox="0 0 264 420" className="absolute inset-0 size-full overflow-visible">
      <g className="ficha-nube">
        <path d="M62 14a30 30 0 0 1 8-58 44 44 0 0 1 82-14 36 36 0 0 1 48 28 23 23 0 0 1-2 44Z" fill="#c3d2d6" stroke="#0d2624" strokeWidth="7" strokeLinejoin="round" />
        {[84, 130, 176].map((x, i) => (
          <path key={x} className="ficha-gota" style={{ animationDelay: `${i * -0.35}s` }} d={`M${x} 26l-8 24`} stroke="#35a7e0" strokeWidth="11" strokeLinecap="round" />
        ))}
      </g>
    </svg>
  );
}

/** La celda de quien está preso. Los barrotes le dejan libre la cara. */
function Rejas() {
  return (
    <svg viewBox="0 0 264 420" className="absolute inset-0 size-full overflow-visible" fill="#5c7470" stroke="#0d2624" strokeWidth="6">
      {[0, 66, 198, 264].map((x) => (
        <rect key={x} x={x - 7} y="0" width="14" height="410" />
      ))}
      <rect x="-10" y="-14" width="284" height="24" rx="6" />
      <rect x="-10" y="400" width="284" height="24" rx="6" />
    </svg>
  );
}

/** El personaje de costado, dando pasos en el lugar: una tira de 4 dibujos de 320 × 382. */
export function Caminata({ indice, haciaIzquierda = false, className = '' }: { indice: number; haciaIzquierda?: boolean; className?: string }) {
  return (
    <span className={`block aspect-[320/382] ${className}`} aria-hidden>
      <span className={`block size-full ${haciaIzquierda ? '-scale-x-100' : ''}`}>
        <span className="caminata block size-full" style={{ backgroundImage: `url(${PERSONAJES[indice]!.camina})` }} />
      </span>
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
