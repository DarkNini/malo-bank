import { useSyncExternalStore } from 'react';
import { Icono, type NombreIcono } from './Iconos';
import { alternarAnimaciones, useAnimado } from './movimiento';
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
  const animaciones = useAnimado();
  const completa = useCompleta();
  const lista: Control[] = [
    { icono: 'musica', texto: 'Música', encendido: musica, alternar: alternarMusica },
    { icono: 'sonidos', texto: 'Sonidos', encendido: sonidos, alternar: alternarSonido },
    { icono: 'animaciones', texto: 'Animaciones', encendido: animaciones, alternar: alternarAnimaciones },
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

/**
 * Los controles a la vista, para el inicio. En la sala y en la partida están en la ruedita (Ajustes.tsx).
 * El de las animaciones aparece solo si están apagadas, y con su nombre: quien no las apagó no sabe que existen.
 */
export function Controles({ animar }: { animar: () => void }) {
  const animaciones = useAnimado();
  // Arriba a la izquierda hay solo cielo y techo: el título, los personajes y el formulario quedan libres.
  return (
    <div className="absolute top-2 left-2 z-20 flex w-36 flex-wrap gap-1.5">
      {useControles().filter((c) => c.icono !== 'animaciones').map(({ icono, texto, encendido, alternar }) => (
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
      {!animaciones && (
        <button onClick={animar} className="flex min-h-11 items-center gap-1.5 rounded-full bg-sol px-3 text-sm leading-tight font-bold text-left text-tinta shadow-lg hover:bg-[#ffd666]">
          <Icono nombre="animaciones" />
          Ver animaciones
        </button>
      )}
    </div>
  );
}
