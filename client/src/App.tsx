import { useEffect } from 'react';
import { useMesa } from './conexion';
import { Inicio } from './Inicio';
import { Juego } from './Juego';
import { SalaEspera } from './SalaEspera';

export function App() {
  const mesa = useMesa();
  const { sala, yo } = mesa;
  const pantalla = !sala || !yo ? 'inicio' : sala.partida ? 'juego' : 'espera';
  // En el celular la pantalla anterior puede haber quedado desplazada.
  useEffect(() => {
    scrollTo(0, 0);
  }, [pantalla]);
  return (
    <>
      {!sala || !yo ? (
        <Inicio mesa={mesa} />
      ) : sala.partida ? (
        <Juego mesa={mesa} sala={sala} partida={sala.partida} yo={yo} />
      ) : (
        <SalaEspera mesa={mesa} sala={sala} yo={yo} />
      )}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-3 z-50 flex flex-col items-center gap-2 px-4">
        {!mesa.conectado && (
          <p className="rounded-lg bg-tinta px-4 py-2 font-semibold text-white shadow-lg">Conectando con el servidor…</p>
        )}
        {mesa.error && (
          <p className="rounded-lg bg-alerta px-4 py-2 font-semibold text-white shadow-lg">{mesa.error}</p>
        )}
      </div>
    </>
  );
}
