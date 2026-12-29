import { CARTAS, type EstadoPublico, POSICION_CARCEL, TABLERO } from '@malo-bank/shared';
import { useEffect, useRef, useState } from 'react';
import type { Suceso } from './conexion';
import { DURACION_DADOS } from './Dados';

/** Cuánto tarda la ficha en pasar a la casilla siguiente, en milisegundos. */
export const PASO = 200;
/** Lo mismo mientras falten más casillas que las que dan los dados: los traslados de las cartas van más rápido. */
const PASO_RAPIDO = 70;
/** Lo que queda la carta a la vista antes de que se cumpla lo que dice. */
export const LECTURA_CARTA = 2_200;

/**
 * Lo que se muestra de la partida. El servidor manda todo junto (dados, caminata, carta y cobros), pero acá
 * se ve en orden: los botones, el efectivo y el historial cambian recién cuando la ficha llegó.
 */
export interface Secuencia {
  /** Estado que se muestra. Queda quieto mientras hay algo en curso. */
  e: EstadoPublico;
  /** Sucesos que ya terminaron de verse. No incluye `actual`. */
  historia: Suceso[];
  /** Casilla en la que se ve cada ficha en este momento, por id de jugador. */
  posiciones: ReadonlyMap<string, number>;
  /** Suceso que se está viendo (dados que ruedan, caminata o carta), o `null` si está todo al día. */
  actual: Suceso | null;
}

interface Lote {
  e: EstadoPublico;
  sucesos: Suceso[];
}

const LARGO = TABLERO.length;
const posicionesDe = (e: EstadoPublico) => new Map(e.jugadores.map((j) => [j.id, j.posicion]));
const inicial = (e: EstadoPublico, historia: Suceso[]): Secuencia => ({
  e,
  historia,
  posiciones: posicionesDe(e),
  actual: null,
});

/** Muestra los lotes que llegan del servidor, de a un suceso por vez. */
class Director {
  private vista: Secuencia;
  private cola: Lote[] = [];
  private recibido: number;
  private historia: Suceso[];
  private espera: ReturnType<typeof setTimeout> | undefined;

  constructor(e: EstadoPublico, historia: Suceso[], private readonly mostrar: (v: Secuencia) => void) {
    this.vista = inicial(e, historia);
    this.historia = historia;
    this.recibido = historia.at(-1)?.id ?? -1;
  }

  recibir(e: EstadoPublico, historia: Suceso[]): void {
    const sucesos = historia.filter((s) => s.id > this.recibido);
    this.historia = historia;
    this.recibido = historia.at(-1)?.id ?? this.recibido;
    this.cola.push({ e, sucesos });
    // Si ya hay otra tirada esperando, lo anterior se muestra sin pausas para no quedar atrasados.
    if (this.apurado()) this.detener();
    if (this.espera === undefined) this.seguir();
  }

  detener(): void {
    clearTimeout(this.espera);
    this.espera = undefined;
  }

  private apurado(): boolean {
    return (
      document.hidden ||
      matchMedia('(prefers-reduced-motion: reduce)').matches ||
      this.cola.slice(1).some((l) => l.sucesos.some((s) => s.evento.tipo === 'dados'))
    );
  }

  private seguir(): void {
    this.espera = undefined;
    while (this.cola.length > 0) {
      const lote = this.cola[0]!;
      const suceso = lote.sucesos[0];
      if (!suceso) {
        this.cola.shift();
        this.vista = { ...this.vista, e: lote.e, posiciones: posicionesDe(lote.e) };
        continue;
      }
      const pausa = this.apurado() ? 0 : this.avanzar(suceso, lote);
      if (pausa > 0) {
        this.publicar(suceso);
        this.espera = setTimeout(() => this.seguir(), pausa);
        return;
      }
      lote.sucesos.shift();
      this.vista = { ...this.vista, historia: this.historia.filter((s) => s.id <= suceso.id) };
    }
    this.publicar(null);
  }

  private publicar(actual: Suceso | null): void {
    this.vista = { ...this.vista, actual };
    this.mostrar(this.vista);
  }

  /** Da un paso del suceso y dice cuánto esperar; 0 si ya terminó. */
  private avanzar({ id, evento }: Suceso, lote: Lote): number {
    const empezo = this.vista.actual?.id === id;
    switch (evento.tipo) {
      case 'dados':
        // El sorteo de quién empieza trae varias tiradas juntas: no se muestran de a una.
        return empezo || lote.sucesos[1]?.evento.tipo === 'dados' ? 0 : DURACION_DADOS;
      case 'carta':
        return empezo ? 0 : LECTURA_CARTA;
      case 'preso':
        this.mover(evento.jugador, POSICION_CARCEL);
        return 0;
      case 'movimiento': {
        const desde = this.vista.posiciones.get(evento.jugador) ?? evento.posicion;
        if (desde === evento.posicion) return 0;
        const faltan = (evento.posicion - desde + LARGO) % LARGO;
        const atras = this.retrocede(evento.jugador);
        const pasos = atras ? LARGO - faltan : faltan;
        this.mover(evento.jugador, (desde + (atras ? LARGO - 1 : 1)) % LARGO);
        return pasos > 12 ? PASO_RAPIDO : PASO;
      }
      default:
        return 0;
    }
  }

  private mover(jugador: string, posicion: number): void {
    this.vista = { ...this.vista, posiciones: new Map(this.vista.posiciones).set(jugador, posicion) };
  }

  /** Si lo último que le pasó fue sacar la carta que hace volver casillas. */
  private retrocede(jugador: string): boolean {
    const ultimo = this.vista.historia.at(-1)?.evento;
    return ultimo?.tipo === 'carta' && ultimo.jugador === jugador && CARTAS[ultimo.mazo][ultimo.carta]!.efecto.tipo === 'retroceder';
  }
}

/** `null` mientras no hay partida. */
export function useSecuencia(partida: EstadoPublico | null, historia: Suceso[]): Secuencia | null {
  const [vista, setVista] = useState<Secuencia | null>(null);
  const director = useRef<Director | null>(null);
  useEffect(() => {
    if (!partida) {
      director.current?.detener();
      director.current = null;
      setVista(null);
    } else if (director.current) {
      director.current.recibir(partida, historia);
    } else {
      // Al empezar o al volver a entrar se muestra directamente cómo está todo.
      director.current = new Director(partida, historia, setVista);
      setVista(inicial(partida, historia));
    }
  }, [partida, historia]);
  useEffect(
    () => () => {
      director.current?.detener();
      director.current = null;
    },
    [],
  );
  return partida && (vista ?? inicial(partida, historia));
}
