import { useEffect, useRef, useSyncExternalStore } from 'react';
import { interrupcionActual } from '@malo-bank/shared';
import { alternarMusica, musicaActiva, type Pista, pieza, ponerPista, suscribirMusica } from './musica';
import { alternarSonido, sonarEventos, sonidoActivo, suscribirSonido } from './sonidos';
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
  const activo = useSyncExternalStore(suscribirSonido, sonidoActivo);
  // Suena lo que pasó desde la última vez; al volver a una partida no se repite lo viejo.
  const ultimo = useRef(-1);
  const historia = mesa.historia;
  useEffect(() => {
    const nuevos = historia.filter((s) => s.id > ultimo.current);
    if (historia.length > 0) ultimo.current = historia[historia.length - 1]!.id;
    if (nuevos.length > 0 && nuevos.length <= 12) sonarEventos(nuevos.map((s) => s.evento), yo);
  }, [historia, yo]);
  const musica = useSyncExternalStore(suscribirMusica, musicaActiva);
  const partida = sala?.partida;
  const pista: Pista | null = !sala || !yo || !partida
    ? 'inicio'
    : partida.fase.tipo === 'terminada'
      ? 'victoria'
      : interrupcionActual(partida)?.tipo.startsWith('subasta')
        ? 'subasta'
        : 'partida';
  useEffect(() => {
    ponerPista(pista);
  }, [pista]);
  // Pieza triste cuando alguien va preso (si sos vos) o se funde cualquiera.
  const vistos = useRef(-1);
  useEffect(() => {
    const nuevos = historia.filter((s) => s.id > vistos.current);
    if (historia.length > 0) vistos.current = historia[historia.length - 1]!.id;
    if (nuevos.length <= 12 && nuevos.some((s) => s.evento.tipo === 'quiebra' || (s.evento.tipo === 'preso' && s.evento.jugador === yo))) pieza('derrota');
  }, [historia, yo]);
  return (
    <>
      <button
        onClick={alternarMusica}
        aria-label={musica ? 'Silenciar la música' : 'Activar la música'}
        aria-pressed={!musica}
        className="fixed bottom-3 right-16 z-50 flex h-11 w-11 items-center justify-center rounded-full bg-bosque text-xl text-white shadow-lg"
      >
        {musica ? '🎵' : '🚫'}
      </button>
      <button
        onClick={alternarSonido}
        aria-label={activo ? 'Silenciar sonidos' : 'Activar sonidos'}
        aria-pressed={!activo}
        className="fixed bottom-3 right-3 z-50 flex h-11 w-11 items-center justify-center rounded-full bg-bosque text-xl text-white shadow-lg"
      >
        {activo ? '🔊' : '🔇'}
      </button>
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
