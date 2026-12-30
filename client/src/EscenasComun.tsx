import { useEffect } from 'react';
import { reproducir, type Sonido } from './sonidos';

/** Lo que comparten los dibujos de las escenas. Todas usan un lienzo de 400 × 400. */

/**
 * Hace sonar algo en esos momentos (en segundos) desde que aparece el dibujo; si se cierra antes, no suena.
 * `momentos` tiene que ser una constante de afuera del componente. Sin animación, suena una vez y enseguida.
 */
export function useSonido(sonido: Sonido, momentos: readonly number[]) {
  useEffect(() => {
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const relojes = (quieto ? [0] : momentos).map((s) => setTimeout(reproducir, s * 1000, sonido));
    return () => relojes.forEach(clearTimeout);
  }, [sonido, momentos]);
}

const regla = document.createElement('canvas').getContext('2d');

/** Tamaño de letra para que un texto de largo variable (un nombre, una calle) entre en ese ancho. */
export function letra(texto: string, ancho: number, maximo: number, fuente = '"Lilita One"'): number {
  if (!regla) return maximo;
  regla.font = `${maximo}px ${fuente}`;
  return Math.min(maximo, (maximo * ancho) / regla.measureText(texto).width);
}
export const FUENTE_TEXTO = '"Archivo Variable"';

/** Un billete de guaraníes con su centro en el origen. */
export function Billete({ color }: { color: string }) {
  return (
    <>
      <rect x="-19" y="-10" width="38" height="20" rx="2.5" fill={color} stroke="#0d2624" strokeWidth="1.5" />
      <rect x="-15.5" y="-6.5" width="31" height="13" rx="1.5" fill="none" stroke="#fff" strokeOpacity=".7" />
      <circle r="5.6" fill="#fff" fillOpacity=".9" />
      <text y="3" textAnchor="middle" fontSize="7.5" fill="#0d2624" className="font-rotulo">Gs.</text>
    </>
  );
}
