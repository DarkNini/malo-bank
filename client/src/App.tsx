import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { interrupcionActual } from '@malo-bank/shared';
import { AvisoGiro, AvisoIphone } from './Avisos';
import { Carga } from './Carga';
import { Controles } from './Controles';
import { alternarAnimaciones, animado } from './movimiento';
import { type Pista, pieza, ponerPista } from './musica';
import { sonarEventos } from './sonidos';
import { type Suceso, useMesa } from './conexion';
import { Inicio } from './Inicio';
import { Juego } from './Juego';
import { SalaEspera } from './SalaEspera';
import { useSecuencia } from './secuencia';

const NADA: Suceso[] = [];
/** Más sucesos que estos de una vez no se oyen: es ponerse al día, no jugar. */
const MUCHOS = 12;

export function App() {
  const mesa = useMesa();
  const { sala, yo } = mesa;
  const pantalla = !sala || !yo ? 'inicio' : sala.partida ? 'juego' : 'espera';
  const [cargando, setCargando] = useState(animado);
  const terminarCarga = useCallback(() => setCargando(false), []);
  /** Quien recién prende las animaciones no vio la presentación: se la muestra, y suena gracias a ese toque. */
  const animar = () => {
    alternarAnimaciones();
    setCargando(true);
  };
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
  const jugando = secuencia !== null;
  // Suena lo que pasó desde la última vez. Fuera de la partida se da todo por oído: al volver no se repite lo viejo.
  const ultimo = useRef(-1);
  useEffect(() => {
    const llegados = jugando ? historia : mesa.historia;
    const nuevos = llegados.filter((s) => s.id > ultimo.current);
    ultimo.current = llegados.at(-1)?.id ?? ultimo.current;
    if (!jugando || nuevos.length === 0 || nuevos.length > MUCHOS) return;
    const eventos = nuevos.filter((s) => s !== actual).map((s) => s.evento);
    const tirada = (i: number) => eventos[i]?.tipo === 'dados';
    // El sorteo de quién empieza (varias tiradas seguidas) no se ve: tampoco suena.
    sonarEventos(eventos.filter((_, i) => !tirada(i) || !(tirada(i - 1) || tirada(i + 1))), yo);
    // Aparte, para que no espere a que termine de sonar lo anterior.
    if (actual && nuevos.includes(actual)) sonarEventos([actual.evento], yo);
    // Pieza triste cuando alguien va preso (si sos vos) o se funde cualquiera. Si la partida terminó, queda la de victoria.
    const triste = eventos.some((e) => e.tipo === 'quiebra' || (e.tipo === 'preso' && e.jugador === yo));
    if (triste && !eventos.some((e) => e.tipo === 'fin')) pieza('derrota');
  }, [historia, mesa.historia, jugando, yo]);
  const interrupcion = partida && interrupcionActual(partida);
  const pista: Pista | null = cargando && pantalla === 'inicio'
    ? null // La presentación tiene sus propios sonidos.
    : !sala || !yo || !partida
    ? 'inicio'
    : partida.fase.tipo === 'terminada'
      ? 'victoria'
      : interrupcion?.tipo.startsWith('subasta')
        ? 'subasta'
        : 'partida';
  useEffect(() => {
    ponerPista(pista);
  }, [pista]);
  return (
    <>
      {cargando && pantalla === 'inicio' && <Carga cerrar={terminarCarga} />}
      {!sala || !yo ? (
        <div className="flex min-h-full flex-col">
          <AvisoIphone />
          <div className="pantalla-inicio relative flex grow flex-col">
            <Controles animar={animar} />
            <Inicio mesa={mesa} tapado={cargando} />
          </div>
        </div>
      ) : secuencia ? (
        <>
          <Juego mesa={mesa} sala={sala} secuencia={secuencia} yo={yo} />
          <AvisoGiro codigo={sala.codigo} quieto={!actual && !interrupcion && secuencia.e.fase.tipo !== 'terminada'} />
        </>
      ) : (
        <SalaEspera mesa={mesa} sala={sala} yo={yo} />
      )}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-[calc(.75rem+env(safe-area-inset-top,0px))] z-50 flex flex-col items-center gap-2 px-4">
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
