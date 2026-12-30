import { describe, expect, it } from 'vitest';
import { textoFinal } from '../src/textos';

describe('cómo terminó la partida', () => {
  it('nombra a quien ganó', () => expect(textoFinal(['Ana'], (n) => n)).toBe('Ganó Ana'));
  it('con la misma fortuna dice que es un empate', () => {
    expect(textoFinal(['Ana', 'Beto'], (n) => n)).toBe('Empate entre Ana y Beto');
    expect(textoFinal(['Ana', 'Beto', 'Caro'], (n) => n)).toBe('Empate entre Ana, Beto y Caro');
  });
});
