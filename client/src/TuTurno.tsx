import { type EstadoPublico, enTurno, interrupcionActual } from '@malo-bank/shared';
import { useEffect, useRef, useState } from 'react';
import { usePartida } from './contexto';
import { Ficha } from './piezas';

/** Lo que queda el cartel a la vista. */
const DURACION = 1_400;

/** Si la partida está esperando algo de este jugador, sea por su turno o por una deuda. */
export function esperaA(e: EstadoPublico, id: string): boolean {
  if (e.fase.tipo === 'terminada') return false;
  const actual = interrupcionActual(e);
  if (actual?.tipo === 'deuda') return actual.deudor === id;
  if (actual?.tipo === 'herencia') return actual.jugador === id;
  return !actual && enTurno(e).id === id;
}

/** Va encima del tablero: el cartel "¡Te toca!", que se va solo, y el borde de la pantalla de tu color. */
export function TuTurno() {
  const { e, yo, mio: jugador, indice, actual } = usePartida();
  const interrupcion = interrupcionActual(e);
  const mio = e.fase.tipo !== 'terminada' && enTurno(e).id === yo;
  const libre = !interrupcion;
  const repite = mio && libre && e.fase.tipo === 'tirar' && e.dobles > 0;
  const [cartel, setCartel] = useState<'turno' | 'doble' | null>(null);
  const avisado = useRef(false);

  useEffect(() => {
    // Si el turno empieza en medio de una subasta, avisa cuando la subasta termina.
    if (mio && libre && !avisado.current) setCartel('turno');
    avisado.current = mio && (libre || avisado.current);
  }, [mio, libre]);
  useEffect(() => {
    if (repite) setCartel('doble');
  }, [repite, e.dobles]);
  useEffect(() => {
    if (!cartel) return;
    const t = setTimeout(() => setCartel(null), DURACION);
    return () => clearTimeout(t);
  }, [cartel]);

  const espera = esperaA(e, yo);
  const enSubasta = interrupcion?.tipo === 'subasta' && !jugador.quebrado && !interrupcion.fuera.includes(yo);
  useTituloPestana(espera ? '🎲 ¡Te toca!' : enSubasta ? '🔔 ¡Hay subasta!' : null);

  return (
    <>
      {espera && <div className="borde-turno" />}
      {/* Si ya tiró, el cartel no tapa los dados. */}
      {cartel && !actual && (
        <div className="cartel-turno" role="status" key={cartel}>
          <p className={cartel === 'turno' ? 'faja' : 'otra-vez'}>
            <Ficha indice={indice(yo)} className="cara" />
            {cartel === 'turno' ? '¡Te toca!' : '¡Tirás otra vez!'}
          </p>
        </div>
      )}
    </>
  );
}

/** Con la pestaña tapada, su título avisa que te están esperando. */
function useTituloPestana(aviso: string | null): void {
  useEffect(() => {
    const poner = () => {
      document.title = document.hidden && aviso ? `${aviso} · Malo Bank` : 'Malo Bank';
    };
    poner();
    document.addEventListener('visibilitychange', poner);
    return () => {
      document.removeEventListener('visibilitychange', poner);
      document.title = 'Malo Bank';
    };
  }, [aviso]);
}
