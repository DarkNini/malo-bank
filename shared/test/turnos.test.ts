import { describe, expect, it } from 'vitest';
import { CARTAS, crearPartida, DURACION_DADOS, LECTURA_CARTA, PASO, vistaPublica } from '../src/index';
import { dados, Partida } from './ayuda';

describe('inicio', () => {
  it('empieza quien saca más y sigue el orden de la mesa', () => {
    const azar = dados(1, 2, 5, 5, 3, 3);
    let n = 0;
    const { estado } = crearPartida(
      ['x', 'y', 'z'].map((id) => ({ id, nombre: id })),
      { ahora: 0, azar: () => (n++ < 6 ? azar() : 0) },
    );
    expect(estado.jugadores.map((j) => j.id)).toEqual(['y', 'z', 'x']);
    expect(estado.jugadores.every((j) => j.efectivo === 750_000)).toBe(true);
    expect(estado.config).toEqual({ cobroAlquiler: 'reclamo', limiteMinutos: null });
  });

  it('desempata tirando de nuevo solo entre los empatados', () => {
    const azar = dados(6, 6, 1, 1, 6, 6, 1, 2, 4, 4);
    let n = 0;
    const { estado } = crearPartida(
      ['x', 'y', 'z'].map((id) => ({ id, nombre: id })),
      { ahora: 0, azar: () => (n++ < 10 ? azar() : 0) },
    );
    expect(estado.jugadores[0]!.id).toBe('z');
  });

  it('acepta de 2 a 6 jugadores', () => {
    const crear = (n: number) =>
      crearPartida(
        Array.from({ length: n }, (_, i) => ({ id: `${i}`, nombre: '' })),
        { ahora: 0, azar: Math.random },
      );
    expect(() => crear(1)).toThrow(/2 a 6/);
    expect(() => crear(7)).toThrow(/2 a 6/);
    expect(crear(6).estado.jugadores).toHaveLength(6);
  });

  it('no muestra el orden de los mazos a los clientes', () => {
    expect(vistaPublica(new Partida().e)).not.toHaveProperty('mazos');
  });
});

describe('turnos', () => {
  it('solo juega quien tiene el turno', () => {
    const p = new Partida();
    p.falla({ tipo: 'tirar', jugador: 'b' }, /No es tu turno/);
    p.falla({ tipo: 'terminarTurno', jugador: 'a' }, /No es momento/);
  });

  it('un doble repite turno y el tercero seguido lleva a la cárcel', () => {
    const p = new Partida();
    p.e.jugadores[0]!.posicion = 1;
    p.dar('a', 7, 5, 4, 12);
    p.tirar('a', 5, 5);
    expect(p.e.fase.tipo).toBe('tirar');
    p.e.jugadores[0]!.posicion = 0;
    p.tirar('a', 3, 3);
    expect(p.e.fase.tipo).toBe('tirar');
    p.tirar('a', 2, 2);
    expect(p.j('a')).toMatchObject({ preso: true, posicion: 10, efectivo: 750_000 });
    expect(p.e.fase.tipo).toBe('fin');
    expect(p.fin('a').e.turno).toBe(1);
  });

  it('cobra la Salida al pasar y al caer, una sola vez', () => {
    const p = new Partida();
    p.dar('a', 1);
    p.j('a').posicion = 36;
    p.tirar('a', 2, 3);
    expect(p.j('a')).toMatchObject({ posicion: 1, efectivo: 850_000 });
    p.fin('a');
    p.j('b').posicion = 37;
    p.tirar('b', 1, 2);
    expect(p.j('b')).toMatchObject({ posicion: 0, efectivo: 850_000 });
  });

  it('paga impuestos y no pasa nada en Estacionamiento ni de visita', () => {
    const p = new Partida();
    p.tirar('a', 1, 3);
    expect(p.j('a').efectivo).toBe(650_000);
    p.fin('a');
    p.j('b').posicion = 17;
    p.tirar('b', 1, 2);
    expect(p.j('b')).toMatchObject({ posicion: 20, efectivo: 750_000 });
    p.fin('b');
    p.j('c').posicion = 7;
    p.tirar('c', 1, 2);
    expect(p.j('c')).toMatchObject({ posicion: 10, preso: false });
  });
});

describe('plazos', () => {
  it('a los 60 segundos juega solo, sin comprar', () => {
    const p = new Partida();
    p.pasar(59_999);
    expect(p.e.dados).toBeNull();
    p.pasar(1, 1, 2);
    expect(p.j('a').posicion).toBe(3);
    expect(p.e.interrupciones[0]).toMatchObject({ tipo: 'subasta', titulo: 2 });
    p.pasar(15_000).pasar(15_000).pasar(15_000);
    expect(p.e.turno).toBe(1);
    expect(p.e.titulos[2]!.dueno).toBeNull();
  });

  it('una subasta no gasta el tiempo del turno', () => {
    const p = new Partida();
    p.ahora = 20_000;
    p.tirar('a', 1, 2).hacer({ tipo: 'rechazarCompra', jugador: 'a' });
    p.pasar(15_000).pasar(15_000).pasar(15_000);
    // Lo que tardaba en verse la tirada no se le descuenta.
    expect(p.e.turnoVence - p.ahora).toBe(40_000 + DURACION_DADOS + 3 * PASO);
  });

  it('un doble renueva el tiempo', () => {
    const p = new Partida().dar('a', 4);
    p.ahora = 50_000;
    p.tirar('a', 3, 3);
    // El minuto entero, más lo que tardan los dados y las 6 casillas.
    expect(p.e.turnoVence).toBe(110_000 + DURACION_DADOS + 6 * PASO);
  });

  it('el minuto no corre mientras ruedan los dados y camina la ficha', () => {
    const p = new Partida();
    p.ahora = 20_000;
    p.tirar('a', 1, 2);
    expect(p.e.turnoVence).toBe(60_000 + DURACION_DADOS + 3 * PASO);
  });

  it('tampoco mientras se lee la carta, y al volver casillas cuenta los pasos para atrás', () => {
    const p = new Partida();
    p.e.mazos.caja = [CARTAS.caja.findIndex((c) => c.efecto.tipo === 'retroceder'), ...p.e.mazos.caja];
    p.j('a').posicion = 5;
    p.tirar('a', 1, 2);
    expect(p.eventos.map((e) => e.tipo)).toContain('carta');
    expect(p.e.turnoVence).toBe(60_000 + DURACION_DADOS + 3 * PASO + LECTURA_CARTA + 4 * PASO);
  });

  it('una deuda también espera a que llegue la ficha', () => {
    const p = new Partida();
    p.j('a').efectivo = 0;
    p.tirar('a', 1, 3);
    expect(p.e.interrupciones[0]).toMatchObject({ tipo: 'deuda', vence: 60_000 + DURACION_DADOS + 4 * PASO });
  });

  it('rechaza acciones fuera de tiempo', () => {
    const p = new Partida();
    p.ahora = 60_000;
    p.falla({ tipo: 'tirar', jugador: 'a' }, /Se terminó el tiempo/);
  });

  it('quien se desconecta quiebra a los 3 minutos, salvo que vuelva', () => {
    const p = new Partida(3).dar('b', 1);
    p.hacer({ tipo: 'desconectar', jugador: 'b' });
    p.e.turnoVence = 1e9;
    p.pasar(179_999);
    expect(p.j('b').quebrado).toBe(false);
    p.hacer({ tipo: 'reconectar', jugador: 'b' }).pasar(1);
    expect(p.j('b').quebrado).toBe(false);
    p.hacer({ tipo: 'desconectar', jugador: 'b' }).pasar(180_000);
    expect(p.j('b').quebrado).toBe(true);
    expect(p.e.interrupciones[0]).toMatchObject({ tipo: 'subasta', titulo: 1 });
  });
});

describe('cárcel', () => {
  const preso = () => {
    const p = new Partida(2);
    Object.assign(p.j('a'), { preso: true, posicion: 10 });
    return p;
  };

  it('sale con doble, avanza y no vuelve a tirar', () => {
    const p = preso().tirar('a', 5, 5);
    expect(p.j('a')).toMatchObject({ preso: false, posicion: 20, efectivo: 750_000 });
    expect(p.e.fase.tipo).toBe('fin');
  });

  it('al tercer intento fallido paga y avanza', () => {
    const p = preso();
    for (let i = 0; i < 2; i++) {
      p.tirar('a', 4, 6);
      expect(p.j('a')).toMatchObject({ preso: true, posicion: 10 });
      p.fin('a');
      p.j('b').posicion = 17;
      p.tirar('b', 1, 2).fin('b');
    }
    p.tirar('a', 4, 6);
    expect(p.j('a')).toMatchObject({ preso: false, posicion: 20, efectivo: 725_000 });
  });

  it('si no le alcanza la multa, avanza recién cuando la paga', () => {
    const p = preso().dar('a', 3);
    Object.assign(p.j('a'), { intentosCarcel: 2, efectivo: 0 });
    p.tirar('a', 4, 6);
    expect(p.j('a').posicion).toBe(10);
    p.hacer({ tipo: 'hipotecar', jugador: 'a', titulo: 3 });
    expect(p.j('a')).toMatchObject({ posicion: 20, efectivo: 25_000 });
    expect(p.e.interrupciones).toEqual([]);
  });

  it('paga la multa y tira normalmente', () => {
    const p = preso().hacer({ tipo: 'pagarMulta', jugador: 'a' });
    expect(p.j('a')).toMatchObject({ preso: false, efectivo: 725_000 });
    expect(p.tirar('a', 5, 5).e.fase.tipo).toBe('tirar');
  });

  it('usa la carta y la devuelve al fondo de su mazo', () => {
    const p = preso();
    p.carta('cuenta', { tipo: 'libreDeCarcel' });
    const carta = p.e.mazos.cuenta.shift()!;
    p.j('a').cartasLibre = ['cuenta'];
    p.hacer({ tipo: 'usarCartaLibre', jugador: 'a' });
    expect(p.j('a')).toMatchObject({ preso: false, cartasLibre: [] });
    expect(p.e.mazos.cuenta.at(-1)).toBe(carta);
  });

  it('entra por la casilla sin cobrar la Salida y sigue cobrando alquiler', () => {
    const p = new Partida(2).dar('a', 28);
    p.j('a').posicion = 27;
    p.tirar('a', 1, 2);
    expect(p.j('a')).toMatchObject({ preso: true, posicion: 10, efectivo: 750_000 });
    p.fin('a');
    p.j('b').posicion = 36;
    p.tirar('b', 1, 2);
    expect(p.j('a').efectivo).toBe(775_000);
  });
});

describe('cartas', () => {
  // La Cuenta Corriente está en la posición 2; la Caja de Ahorro, en la 8.
  const enCaja = (...carta: Parameters<Partida['carta']>) => {
    const p = new Partida().carta(...carta);
    p.j('a').posicion = 5;
    return p;
  };

  it('va al número de título, no a la posición', () => {
    const p = enCaja('caja', { tipo: 'irATitulo', titulo: 7 }).tirar('a', 1, 2);
    expect(p.j('a')).toMatchObject({ posicion: 11, efectivo: 750_000 });
    expect(p.e.fase).toEqual({ tipo: 'comprar', titulo: 7 });
  });

  it('cobra la Salida si la carta lo hace pasar', () => {
    const p = new Partida().carta('caja', { tipo: 'irATitulo', titulo: 7 });
    p.j('a').posicion = 33;
    p.tirar('a', 1, 2);
    expect(p.j('a')).toMatchObject({ posicion: 11, efectivo: 850_000 });
  });

  it('va a Salida y cobra una vez', () => {
    const p = enCaja('caja', { tipo: 'irASalida' }).tirar('a', 1, 2);
    expect(p.j('a')).toMatchObject({ posicion: 0, efectivo: 850_000 });
  });

  it('retrocede 4 y resuelve la casilla nueva', () => {
    const p = enCaja('caja', { tipo: 'retroceder' }).tirar('a', 1, 2);
    expect(p.j('a')).toMatchObject({ posicion: 4, efectivo: 650_000 });
  });

  it('cobra reparaciones por casa y por hotel', () => {
    const p = enCaja('caja', { tipo: 'reparar', casa: 20_000 }).dar('a', 1, 2);
    p.nivel(1, 5).nivel(2, 4).tirar('a', 1, 2);
    expect(p.j('a').efectivo).toBe(750_000 - 55_000 - 80_000);
  });

  it('deja elegir entre pagar o sacar otra carta', () => {
    const elegir = () => {
      const p = new Partida().carta('cuenta', { tipo: 'elegir' });
      p.carta('caja', { tipo: 'cobrar', monto: 75_000 });
      p.j('a').posicion = 39;
      return p.tirar('a', 1, 2);
    };
    const pagar = elegir().hacer({ tipo: 'elegirCarta', jugador: 'a', opcion: 'pagar' });
    expect(pagar.j('a').efectivo).toBe(845_000);
    const carta = elegir().hacer({ tipo: 'elegirCarta', jugador: 'a', opcion: 'carta' });
    expect(carta.j('a').efectivo).toBe(925_000);
  });

  it('cada jugador paga el regalo', () => {
    const p = new Partida().carta('cuenta', { tipo: 'cobrarACadaUno' }).dar('b', 1);
    p.j('b').efectivo = 0;
    p.j('a').posicion = 15;
    p.tirar('a', 1, 2);
    expect(p.j('c').efectivo).toBe(745_000);
    expect(p.e.interrupciones).toMatchObject([{ tipo: 'deuda', deudor: 'b', acreedor: 'a' }]);
    p.hacer({ tipo: 'hipotecar', jugador: 'b', titulo: 1 });
    expect(p.j('a').efectivo).toBe(760_000);
    expect(p.fin('a').e.turno).toBe(1);
  });

  it('guarda la carta de la cárcel y manda las demás al fondo', () => {
    const p = enCaja('caja', { tipo: 'libreDeCarcel' }).tirar('a', 1, 2);
    expect(p.j('a').cartasLibre).toEqual(['caja']);
    expect(p.e.mazos.caja).toHaveLength(16);
    const q = enCaja('caja', { tipo: 'pagar', monto: 10_000 });
    const carta = q.e.mazos.caja[0];
    expect(q.tirar('a', 1, 2).e.mazos.caja.at(-1)).toBe(carta);
  });
});
