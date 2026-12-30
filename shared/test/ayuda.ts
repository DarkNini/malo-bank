import { aplicar, CARTAS, crearPartida, ErrorRegla, jugadorDe } from '../src/index';
import type { Accion, Config, EfectoCarta, Estado, Mazo, Resultado } from '../src/index';
import { expect } from 'vitest';

/** Azar que devuelve los dados pedidos, en orden. */
export function dados(...caras: number[]): () => number {
  const cola = [...caras];
  return () => {
    const cara = cola.shift();
    if (cara === undefined) throw new Error('Faltan dados en la prueba');
    return (cara - 0.5) / 6;
  };
}

/** Azar con semilla (mulberry32), para poder repetir una partida que falle. */
export function semilla(s: number): () => number {
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const sinAzar = () => {
  throw new Error('Esta acción no debería tirar los dados');
};

/** Partida de prueba: juegan `a`, `b`, `c`... en ese orden. */
export class Partida {
  e: Estado;
  ahora = 0;
  eventos: Resultado['eventos'] = [];

  constructor(cantidad = 3, config: Partial<Config> = { cobroAlquiler: 'automatico' }) {
    const ids = ['a', 'b', 'c', 'd', 'e', 'f'].slice(0, cantidad);
    const tiradas = ids.flatMap((_, i) => (i === 0 ? [6, 6] : [1, 1]));
    const cola = dados(...tiradas);
    let usados = 0;
    this.e = crearPartida(
      ids.map((id) => ({ id, nombre: id.toUpperCase() })),
      { ahora: 0, azar: () => (usados++ < tiradas.length ? cola() : 0.999) },
      config,
    ).estado;
  }

  hacer(accion: Accion, ...caras: number[]): this {
    const r = aplicar(this.e, accion, {
      ahora: this.ahora,
      azar: caras.length > 0 ? dados(...caras) : sinAzar,
    });
    this.e = r.estado;
    this.eventos = r.eventos;
    return this;
  }

  tirar(jugador: string, x: number, y: number): this {
    return this.hacer({ tipo: 'tirar', jugador }, x, y);
  }

  fin(jugador: string): this {
    return this.hacer({ tipo: 'terminarTurno', jugador });
  }

  pasar(ms: number, ...caras: number[]): this {
    this.ahora += ms;
    return this.hacer({ tipo: 'reloj' }, ...caras);
  }

  falla(accion: Accion, mensaje: RegExp): void {
    const antes = structuredClone(this.e);
    const intento = () => this.hacer(accion, 1, 2);
    expect(intento).toThrow(ErrorRegla);
    expect(intento).toThrow(mensaje);
    expect(this.e).toEqual(antes);
  }

  j(id: string) {
    return jugadorDe(this.e, id);
  }

  dar(id: string, ...titulos: number[]): this {
    for (const t of titulos) this.e.titulos[t]!.dueno = id;
    return this;
  }

  nivel(titulo: number, nivel: number): this {
    const s = this.e.titulos[titulo]!;
    s.nivel = nivel;
    if (nivel === 5) this.e.banco.hoteles--;
    else this.e.banco.casas -= nivel;
    return this;
  }

  /** Pone arriba del mazo la carta con ese efecto. */
  carta(mazo: Mazo, efecto: Partial<EfectoCarta>): this {
    const i = CARTAS[mazo].findIndex((c) =>
      Object.entries(efecto).every(([k, v]) => (c.efecto as Record<string, unknown>)[k] === v),
    );
    expect(i).toBeGreaterThanOrEqual(0);
    this.e.mazos[mazo] = [i, ...this.e.mazos[mazo].filter((x) => x !== i)];
    return this;
  }
}
