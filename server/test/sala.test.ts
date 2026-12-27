import type { VistaSala } from '@malo-bank/shared';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ESPERA_EN_SALA, ESPERA_SALA_VACIA, Sala } from '../src/sala';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

function crear() {
  const vistas: VistaSala[] = [];
  const cerrar = vi.fn();
  const sala = new Sala(
    'ABCDE',
    { cobroAlquiler: 'reclamo', limiteMinutos: null },
    { publicar: (v) => void vistas.push(v), cerrar },
  );
  const ana = sala.entrar('Ana', 'c1');
  const beto = sala.entrar('Beto', 'c2');
  return { sala, ana, beto, cerrar, vista: () => vistas.at(-1)! };
}

it('el turno avanza solo cuando se acaba el tiempo', () => {
  const { sala, ana, vista } = crear();
  sala.empezar(ana.jugador);
  expect(vista().partida!.dados).toBeNull();
  vi.advanceTimersByTime(60_000);
  expect(vista().partida!.dados).not.toBeNull();
});

it('quien vuelve a tiempo sigue jugando y quien no, quiebra', () => {
  const { sala, ana, beto, vista } = crear();
  sala.entrar('Caro', 'c3');
  sala.empezar(ana.jugador);
  const quebrado = (id: string) => vista().partida!.jugadores.find((j) => j.id === id)!.quebrado;

  sala.desconectar(ana.jugador, 'c1');
  sala.desconectar(beto.jugador, 'c2');
  vi.advanceTimersByTime(170_000);
  expect(sala.volver(ana.token, 'c9').jugador).toBe(ana.jugador);
  vi.advanceTimersByTime(20_000);
  expect([quebrado(ana.jugador), quebrado(beto.jugador)]).toEqual([false, true]);
});

it('cerrar una de dos pestañas no desconecta', () => {
  const { sala, ana, vista } = crear();
  sala.volver(ana.token, 'c1b');
  sala.empezar(ana.jugador);
  sala.desconectar(ana.jugador, 'c1');
  expect(vista().miembros[0]!.conectado).toBe(true);
  expect(vista().partida!.jugadores.every((j) => j.desconectadoDesde === null)).toBe(true);
});

it('en la sala de espera guarda el lugar 30 segundos y cambia de anfitrión', () => {
  const { sala, ana, beto, vista } = crear();
  sala.desconectar(ana.jugador, 'c1');
  expect(vista().anfitrion).toBe(beto.jugador);
  sala.volver(ana.token, 'c1');
  vi.advanceTimersByTime(ESPERA_EN_SALA);
  expect(vista().miembros).toHaveLength(2);
  sala.desconectar(ana.jugador, 'c1');
  vi.advanceTimersByTime(ESPERA_EN_SALA);
  expect(vista().miembros.map((m) => m.nombre)).toEqual(['Beto']);
  expect(() => sala.volver(ana.token, 'c1')).toThrow(/Ya no tenés lugar/);
});

it('se cierra cuando se van todos, sin dejar relojes andando', () => {
  const { sala, ana, beto, cerrar } = crear();
  sala.salir(ana.jugador, 'c1');
  expect(cerrar).not.toHaveBeenCalled();
  sala.salir(beto.jugador, 'c2');
  expect(cerrar).toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
});

it('una partida abandonada se borra', () => {
  const { sala, ana, beto, cerrar } = crear();
  sala.empezar(ana.jugador);
  sala.desconectar(ana.jugador, 'c1');
  sala.desconectar(beto.jugador, 'c2');
  vi.advanceTimersByTime(ESPERA_SALA_VACIA);
  expect(cerrar).toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
});

it('al terminar se puede jugar otra', () => {
  const { sala, ana, beto, vista } = crear();
  sala.empezar(ana.jugador);
  expect(() => sala.jugarOtra(ana.jugador)).toThrow(/todavía no terminó/);
  sala.desconectar(beto.jugador, 'c2');
  vi.advanceTimersByTime(180_000);
  expect(vista().partida!.fase).toEqual({ tipo: 'terminada', ganadores: [ana.jugador] });
  sala.jugarOtra(ana.jugador);
  expect(vista().partida).toBeNull();
  expect(vista().miembros.map((m) => m.nombre)).toEqual(['Ana']);
  sala.entrar('Dino', 'c4');
  sala.empezar(ana.jugador);
  expect(vista().partida!.jugadores).toHaveLength(2);
});

it('cada uno elige su ficha, sin repetir, hasta que empieza la partida', () => {
  const { sala, ana, beto, vista } = crear();
  const fichas = () => vista().miembros.map((m) => m.ficha);
  expect(fichas()).toEqual([0, 1]);
  sala.elegirFicha(beto.jugador, 4);
  expect(() => sala.elegirFicha(ana.jugador, 4)).toThrow(/ya la eligió/);
  sala.entrar('Caro', 'c3');
  expect(fichas()).toEqual([0, 4, 1]);
  sala.empezar(ana.jugador);
  expect(() => sala.elegirFicha(ana.jugador, 5)).toThrow(/ya empezó/);
  expect(fichas()).toEqual([0, 4, 1]);
});
