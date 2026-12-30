import { useCallback, useSyncExternalStore } from 'react';

/**
 * El juego se abrió desde su ícono y ya ocupa toda la pantalla.
 * Se mira una sola vez, al cargar: después, la pantalla completa del navegador también daría que sí.
 */
export const esAplicacion =
  matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches ||
  (navigator as { standalone?: boolean }).standalone === true;

/** Los iPhone no tienen pantalla completa para páginas: solo se consigue con el ícono en el inicio. */
export const esIphone = /iPhone|iPod/.test(navigator.userAgent);

export const puedeCompleta = !esAplicacion && document.fullscreenEnabled === true;

const enCompleta = () => document.fullscreenElement !== null;
const suscribirCompleta = (f: () => void) => {
  document.addEventListener('fullscreenchange', f);
  return () => document.removeEventListener('fullscreenchange', f);
};
export const useCompleta = () => useSyncExternalStore(suscribirCompleta, enCompleta);

/** Entra o sale de la pantalla completa. Si el equipo no deja, queda todo como estaba. */
export async function alternarCompleta(): Promise<void> {
  try {
    if (enCompleta()) return await document.exitFullscreen();
    // No se traba el giro: cada uno juega parado o acostado, como tenga el celular.
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
  } catch {
    // Nada que hacer.
  }
}

export function useMedia(consulta: string): boolean {
  const suscribir = useCallback(
    (f: () => void) => {
      const media = matchMedia(consulta);
      media.addEventListener('change', f);
      return () => media.removeEventListener('change', f);
    },
    [consulta],
  );
  return useSyncExternalStore(suscribir, () => matchMedia(consulta).matches);
}
