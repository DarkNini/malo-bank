import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { interrupcionActual } from '@malo-bank/shared';
import { Carga } from './Carga';
import { Controles } from './Controles';
import { type Pista, pieza, ponerPista } from './musica';
import { sonarEventos } from './sonidos';
import { type Suceso, useMesa } from './conexion';
import { Inicio } from './Inicio';
import { Juego } from './Juego';
import { SalaEspera } from './SalaEspera';
import { useSecuencia } from './secuencia';

const NADA: Suceso[] = [];

export function App() {
  const mesa = useMesa();
  const { sala, yo } = mesa;
  const pantalla = !sala || !yo ? 'inicio' : sala.partida ? 'juego' : 'espera';
  const [cargando, setCargando] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const terminarCarga = useCallback(() => setCargando(false), []);
  // En el celular la pantalla anterior puede haber quedado desplazada.
  useEffect(() => {
    scrollTo(0, 0);
    if (pantalla !== 'inicio') setCargando(false);
  }, [pantalla]);
  const secuencia = useSecuencia(sala?.partida ?? null, mesa.historia);
  const partida = secuencia?.e;
  // Los dados y la carta suenan cuando empiezan; lo demás, cuando se ve.
  const actual = secuencia?.actual;
  const visto = secuencia?.historia ?? NADA;
  const historia = useMemo(
    () => (actual && (actual.evento.tipo === 'dados' || actual.evento.tipo === 'carta') ? [...visto, actual] : visto),
    [visto, actual],
  );
  // Suena lo que pasó desde la última vez; al volver a una partida no se repite lo viejo.
  const ultimo = useRef(-1);
  useEffect(() => {
    const nuevos = historia.filter((s) => s.id > ultimo.current);
    if (historia.length > 0) ultimo.current = historia[historia.length - 1]!.id;
    if (nuevos.length > 0 && nuevos.length <= 12) sonarEventos(nuevos.map((s) => s.evento), yo);
  }, [historia, yo]);
  const pista: Pista | null = cargando && pantalla === 'inicio'
    ? null // La presentación tiene sus propios sonidos.
    : !sala || !yo || !partida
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
      {cargando && pantalla === 'inicio' && <Carga cerrar={terminarCarga} />}
      {!sala?.partida && <Controles flotante />}
      {!sala || !yo ? (
        <Inicio mesa={mesa} />
      ) : secuencia ? (
        <Juego mesa={mesa} sala={sala} secuencia={secuencia} yo={yo} />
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
