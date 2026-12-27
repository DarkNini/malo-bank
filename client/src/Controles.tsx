import { useSyncExternalStore } from 'react';
import { alternarMusica, musicaActiva, suscribirMusica } from './musica';
import { alternarSonido, sonidoActivo, suscribirSonido } from './sonidos';

const BOTON = 'flex h-11 w-11 items-center justify-center rounded-full bg-bosque text-xl text-white shadow-lg';

/** Silencio de la música y de los efectos. Fijos en el inicio y la sala; en la partida van dentro del panel. */
export function Controles({ flotante }: { flotante?: boolean }) {
  const efectos = useSyncExternalStore(suscribirSonido, sonidoActivo);
  const musica = useSyncExternalStore(suscribirMusica, musicaActiva);
  return (
    <div className={flotante ? 'fixed bottom-3 right-3 z-50 flex gap-2' : 'flex gap-2'}>
      <button
        onClick={alternarMusica}
        aria-label={musica ? 'Silenciar la música' : 'Activar la música'}
        aria-pressed={!musica}
        className={BOTON}
      >
        {musica ? '🎵' : '🚫'}
      </button>
      <button
        onClick={alternarSonido}
        aria-label={efectos ? 'Silenciar los sonidos' : 'Activar los sonidos'}
        aria-pressed={!efectos}
        className={BOTON}
      >
        {efectos ? '🔊' : '🔇'}
      </button>
    </div>
  );
}
