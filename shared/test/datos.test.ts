import { describe, expect, it } from 'vitest';
import {
  BILLETES_INICIALES,
  BOTONES_OFERTA,
  CARTAS,
  costoLevantarHipoteca,
  crearPartida,
  DINERO_INICIAL,
  formatearGs,
  interesHipoteca,
  TABLERO,
  terrenosDelGrupo,
  TITULOS,
} from '../src/index';
import type { Mazo, Terreno } from '../src/index';
import { semilla } from './ayuda';

const DOS = ['x', 'y'].map((id) => ({ id, nombre: id }));
/** Cuántas veces cayó cada carta (fila) en cada lugar del mazo (columna). */
const contador = (mazo: Mazo) => CARTAS[mazo].map(() => CARTAS[mazo].map(() => 0));

describe('dinero', () => {
  it('reparte Gs. 750.000 en 54 billetes', () => {
    expect(DINERO_INICIAL).toBe(750_000);
    expect(BILLETES_INICIALES.reduce((s, b) => s + b.cantidad, 0)).toBe(54);
  });

  it('formatea con punto de miles', () => {
    expect([0, 500, 750_000, 1_000_000].map(formatearGs)).toEqual([
      'Gs. 0',
      'Gs. 500',
      'Gs. 750.000',
      'Gs. 1.000.000',
    ]);
  });

  it('ofrece un botón de oferta por billete', () => {
    expect(BOTONES_OFERTA).toEqual([500, 1_000, 5_000, 10_000, 50_000, 100_000]);
  });

  it('redondea hacia arriba al levantar una hipoteca', () => {
    expect(costoLevantarHipoteca(75_000)).toBe(41_500);
    expect(costoLevantarHipoteca(175_000)).toBe(96_500);
    expect(costoLevantarHipoteca(120_000)).toBe(66_000);
    expect(interesHipoteca(175_000)).toBe(9_000);
  });
});

describe('tablero', () => {
  it('tiene 40 casillas con los 28 títulos en orden', () => {
    expect(TABLERO).toHaveLength(40);
    expect(TABLERO.flatMap((c) => (c.tipo === 'titulo' ? [c.titulo] : []))).toEqual(
      TITULOS.map((t) => t.numero),
    );
    const cuantas = (tipo: string) => TABLERO.filter((c) => c.tipo === tipo).length;
    expect(cuantas('carta')).toBe(6);
    expect(cuantas('impuesto')).toBe(2);
    expect([0, 10, 20, 30].map((i) => TABLERO[i]!.tipo)).toEqual([
      'salida',
      'carcel',
      'estacionamiento',
      'vayaCarcel',
    ]);
  });

  it('numera los títulos del 1 al 28', () => {
    expect(TITULOS.map((t) => t.numero)).toEqual(Array.from({ length: 28 }, (_, i) => i + 1));
  });

  it('tiene 22 terrenos en 8 grupos, 4 transportes y 2 servicios', () => {
    const terrenos = TITULOS.filter((t): t is Terreno => t.tipo === 'terreno');
    expect(terrenos).toHaveLength(22);
    const grupos = [...new Set(terrenos.map((t) => t.grupo))];
    expect(grupos.map((g) => terrenosDelGrupo(g).length)).toEqual([2, 3, 3, 3, 3, 3, 3, 2]);
    expect(TITULOS.filter((t) => t.tipo === 'transporte')).toHaveLength(4);
    expect(TITULOS.filter((t) => t.tipo === 'servicio')).toHaveLength(2);
  });

  it('sube el alquiler con cada construcción', () => {
    for (const t of TITULOS) {
      if (t.tipo !== 'terreno') continue;
      expect([...t.alquileres].sort((a, b) => a - b), t.nombre).toEqual(t.alquileres);
      expect(new Set(t.alquileres).size, t.nombre).toBe(6);
    }
  });
});

describe('cartas', () => {
  it('tiene 17 por mazo y una de salir de la cárcel en cada uno', () => {
    for (const mazo of [CARTAS.caja, CARTAS.cuenta]) {
      expect(mazo).toHaveLength(17);
      expect(mazo.filter((c) => c.efecto.tipo === 'libreDeCarcel')).toHaveLength(1);
    }
  });

  it('se mezclan: cada carta cae en cada lugar con la misma frecuencia', () => {
    const PARTIDAS = 5_000;
    const azar = semilla(1);
    const ordenes = new Set<string>();
    const veces = { caja: contador('caja'), cuenta: contador('cuenta') };
    for (let n = 0; n < PARTIDAS; n++) {
      const { mazos } = crearPartida(DOS, { ahora: 0, azar }).estado;
      ordenes.add(mazos.caja.join()).add(mazos.cuenta.join());
      for (const mazo of ['caja', 'cuenta'] as const) mazos[mazo].forEach((carta, lugar) => veces[mazo][carta]![lugar]!++);
    }
    // Ningún orden se repitió: ni de una partida a otra ni entre los dos mazos.
    expect(ordenes.size).toBe(2 * PARTIDAS);
    for (const mazo of ['caja', 'cuenta'] as const) {
      const parejo = PARTIDAS / CARTAS[mazo].length;
      const todas = veces[mazo].flat();
      expect(Math.min(...todas), mazo).toBeGreaterThan(parejo * 0.75);
      expect(Math.max(...todas), mazo).toBeLessThan(parejo * 1.25);
    }
  });
});
