import { useSyncExternalStore } from 'react';
import { Icono, type NombreIcono } from './Iconos';
import { alternarMusica, musicaActiva, suscribirMusica } from './musica';
import { alternarCompleta, puedeCompleta, useCompleta } from './pantalla';
import { alternarSonido, sonidoActivo, suscribirSonido } from './sonidos';

interface Control {
  icono: NombreIcono;
  texto: string;
  encendido: boolean;
  alternar: () => void;
}

/** Lo que se prende y se apaga. La pantalla completa está solo si el navegador la permite. */
export function useControles(): Control[] {
  const musica = useSyncExternalStore(suscribirMusica, musicaActiva);
  const sonidos = useSyncExternalStore(suscribirSonido, sonidoActivo);
  const completa = useCompleta();
  const lista: Control[] = [
    { icono: 'musica', texto: 'Música', encendido: musica, alternar: alternarMusica },
    { icono: 'sonidos', texto: 'Sonidos', encendido: sonidos, alternar: alternarSonido },
  ];
  if (puedeCompleta) {
    lista.push({
      icono: completa ? 'ventana' : 'pantalla',
      texto: 'Pantalla completa',
      encendido: completa,
      alternar: () => void alternarCompleta(),
    });
  }
  return lista;
}

/** Los controles a la vista, para el inicio. En la sala y en la partida están en la ruedita (Ajustes.tsx). */
export function Controles() {
  // Arriba a la izquierda hay solo cielo y techo: el título, los personajes y el formulario quedan libres.
  return (
    <div className="absolute top-2 left-2 z-20 flex gap-1.5">
      {useControles().map(({ icono, texto, encendido, alternar }) => (
        <button
          key={texto}
          role="switch"
          aria-checked={encendido}
          aria-label={texto}
          title={texto}
          onClick={alternar}
          className="flex size-11 items-center justify-center rounded-full bg-bosque text-white shadow-lg ring-1 ring-white/25 hover:bg-bosque-claro"
        >
          <Icono nombre={icono} tachado={!encendido && icono !== 'pantalla'} />
        </button>
      ))}
    </div>
  );
}
