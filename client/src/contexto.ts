import type { AccionCliente, EstadoPublico, Jugador } from '@malo-bank/shared';
import type { Suceso } from './conexion';
import { createContext, useContext, useEffect, useRef, useState } from 'react';

export interface Partida {
  /** Lo que se muestra: queda quieto mientras ruedan los dados, camina una ficha o se lee una carta. */
  e: EstadoPublico;
  /** Casilla en la que se ve cada ficha ahora, por id de jugador. */
  posiciones: ReadonlyMap<string, number>;
  /** Lo que se está viendo (dados, caminata o carta), o `null` si ya se puede jugar. */
  actual: Suceso | null;
  /** Id de quien mira. */
  yo: string;
  /** Jugador de quien mira. */
  mio: Jugador;
  nombre: (id: string) => string;
  /** Número de ficha y color de un jugador. */
  indice: (id: string) => number;
  jugar: (accion: AccionCliente) => Promise<boolean>;
  desfase: number;
  verTitulo: (titulo: number) => void;
}

export const ContextoPartida = createContext<Partida | null>(null);

export function usePartida(): Partida {
  const p = useContext(ContextoPartida);
  if (!p) throw new Error('usePartida se usa dentro de Juego');
  return p;
}

/** Segundos que faltan para un plazo, según el reloj del servidor. Con `quieto` se quedan en los últimos que mostró. */
export function useSegundos(vence: number | null, desfase: number, quieto = false): number {
  const calcular = () =>
    vence === null ? 0 : Math.max(0, Math.ceil((vence - Date.now() - desfase) / 1_000));
  const [, repintar] = useState(0);
  useEffect(() => {
    const t = setInterval(() => repintar((n) => n + 1), 250);
    return () => clearInterval(t);
  }, []);
  const ultimos = useRef(0);
  if (!quieto) ultimos.current = calcular();
  return ultimos.current;
}
