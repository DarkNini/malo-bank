import type { AccionCliente, EstadoPublico, Jugador } from '@malo-bank/shared';
import { createContext, useContext, useEffect, useState } from 'react';

export interface Partida {
  e: EstadoPublico;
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

/** Segundos que faltan para un plazo, según el reloj del servidor. */
export function useSegundos(vence: number | null, desfase: number): number {
  const calcular = () =>
    vence === null ? 0 : Math.max(0, Math.ceil((vence - Date.now() - desfase) / 1_000));
  const [, repintar] = useState(0);
  useEffect(() => {
    const t = setInterval(() => repintar((n) => n + 1), 250);
    return () => clearInterval(t);
  }, []);
  return calcular();
}
