import { aplicar, CARTAS, crearPartida, type Estado, type Evento, POSICION_CARCEL, vistaPublica } from '@malo-bank/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Suceso } from '../src/conexion';
import { DURACION_DADOS } from '../src/Dados';
import { Director, LECTURA_CARTA, PASO, type Secuencia } from '../src/secuencia';

/** Números que parecen al azar, pero salen siempre iguales. */
function alAzar(semilla: number): () => number {
  let x = semilla * 7919;
  return () => (x = (x * 48271) % 2147483647) / 2147483647;
}

/** Una partida de verdad (con el motor) mirada a través del director. */
function mesa(cambiar: (e: Estado) => void = () => {}, config: Parameters<typeof crearPartida>[2] = {}) {
  let forzados: number[] = [];
  const azar = alAzar(1);
  const ctx = () => ({ ahora: Date.now(), azar: () => forzados.shift() ?? azar() });
  const inicio = crearPartida(['a', 'b', 'c'].map((id) => ({ id, nombre: id })), ctx(), config);
  let e = inicio.estado;
  e.jugadores.sort((x, y) => x.id.localeCompare(y.id));
  e.turno = 0;
  cambiar(e);
  let ids = 0;
  let historia: Suceso[] = [];
  const anotar = (eventos: Evento[]) => (historia = [...historia, ...eventos.map((evento) => ({ id: ids++, evento }))]);
  anotar(inicio.eventos);
  let vista: Secuencia = { e, historia, posiciones: new Map(), actual: null };
  let sinPausas = false;
  const vistas: Secuencia[] = [];
  const director = new Director(vistaPublica(e), historia, (v) => vistas.push((vista = v)), () => sinPausas);
  const m = {
    get vista() { return vista; },
    get estado() { return e; },
    vistas,
    director,
    ocultar: (si: boolean) => void (sinPausas = si),
    donde: (id: string) => vista.posiciones.get(id),
    jugar(accion: Parameters<typeof aplicar>[1]) {
      const r = aplicar(e, accion, ctx());
      e = r.estado;
      anotar(r.eventos);
      director.recibir(vistaPublica(e), historia);
    },
    tirar(a: number, b: number) {
      forzados = [(a - 0.5) / 6, (b - 0.5) / 6];
      m.jugar({ tipo: 'tirar', jugador: e.jugadores[e.turno]!.id });
    },
    /** Se acabó el tiempo y nadie jugó: el servidor sigue solo. */
    vencer(a: number, b: number) {
      forzados = [(a - 0.5) / 6, (b - 0.5) / 6];
      m.jugar({ tipo: 'reloj' });
    },
    /** El servidor avisa algo que no es una jugada (o se perdió lo que pasó en el medio). */
    avisar: (cambio: (x: Estado) => void) => {
      e = structuredClone(e);
      cambio(e);
      director.recibir(vistaPublica(e), historia);
    },
    /** Todo se terminó de ver y coincide con el servidor. */
    alDia() {
      expect(vista.actual).toBeNull();
      expect(vista.e).toEqual(vistaPublica(e));
      expect(vista.historia).toEqual(historia);
      for (const j of e.jugadores) expect(vista.posiciones.get(j.id)).toBe(j.posicion);
    },
  };
  return m;
}

const carta = (mazo: 'caja' | 'cuenta', efecto: string) => CARTAS[mazo].findIndex((c) => c.efecto.tipo === efecto);

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('orden de lo que se ve', () => {
  it('primero ruedan los dados, después camina y recién al llegar cambia el estado', () => {
    const m = mesa();
    m.tirar(1, 2);
    expect(m.vista.actual?.evento.tipo).toBe('dados');
    vi.advanceTimersByTime(DURACION_DADOS - 1);
    expect(m.donde('a')).toBe(0);
    vi.advanceTimersByTime(1);
    expect(m.vista.actual?.evento).toEqual({ tipo: 'movimiento', jugador: 'a', posicion: 3 });
    expect(m.donde('a')).toBe(1);
    vi.advanceTimersByTime(PASO * 2);
    expect(m.donde('a')).toBe(3);
    expect(m.vista.e.fase.tipo).toBe('tirar');
    expect(m.vista.historia.at(-1)?.evento.tipo).toBe('dados');
    vi.advanceTimersByTime(PASO);
    expect(m.vista.e.fase.tipo).toBe('comprar');
    m.alDia();
  });

  it('una carta que hace retroceder se lee y después se camina para atrás', () => {
    const m = mesa((e) => {
      e.jugadores[0]!.posicion = 5;
      e.mazos.caja.unshift(carta('caja', 'retroceder'));
    });
    m.tirar(1, 2);
    vi.advanceTimersByTime(DURACION_DADOS + PASO * 3);
    expect(m.vista.actual?.evento.tipo).toBe('carta');
    expect(m.donde('a')).toBe(8);
    vi.advanceTimersByTime(LECTURA_CARTA);
    const camino = m.vistas.length - 1;
    vi.advanceTimersByTime(PASO * 4);
    expect(m.vistas.slice(camino).map((v) => v.posiciones.get('a'))).toEqual([7, 6, 5, 4, 4]);
    m.alDia();
  });

  it('una carta que manda lejos pasa por la Salida y termina', () => {
    const m = mesa((e) => {
      e.jugadores[0]!.posicion = 30;
      e.mazos.caja.unshift(carta('caja', 'irATitulo'));
    });
    m.tirar(4, 2);
    vi.advanceTimersByTime(12_000);
    expect(m.vistas.some((v) => v.posiciones.get('a') === 0)).toBe(true);
    m.alDia();
  });

  it('a la Cárcel: por la casilla, por carta y por tres dobles', () => {
    const casilla = mesa((e) => void (e.jugadores[0]!.posicion = 27));
    casilla.tirar(1, 2);
    vi.advanceTimersByTime(DURACION_DADOS + PASO * 3 - 1);
    expect(casilla.donde('a')).toBe(30);
    vi.advanceTimersByTime(1);
    expect(casilla.donde('a')).toBe(POSICION_CARCEL);
    casilla.alDia();

    const porCarta = mesa((e) => {
      e.jugadores[0]!.posicion = 5;
      e.mazos.caja.unshift(carta('caja', 'irACarcel'));
    });
    porCarta.tirar(1, 2);
    vi.advanceTimersByTime(DURACION_DADOS + PASO * 3 + LECTURA_CARTA);
    expect(porCarta.donde('a')).toBe(POSICION_CARCEL);
    porCarta.alDia();

    const dobles = mesa((e) => void (e.dobles = 2));
    dobles.tirar(5, 5);
    vi.advanceTimersByTime(DURACION_DADOS - 1);
    expect(dobles.donde('a')).toBe(0);
    vi.advanceTimersByTime(1);
    dobles.alDia();
  });

  it('una deuda aparece recién al llegar', () => {
    const m = mesa((e) => void (e.jugadores[0]!.efectivo = 500));
    m.tirar(1, 3);
    vi.advanceTimersByTime(DURACION_DADOS + PASO * 4 - 1);
    expect(m.vista.e.interrupciones).toHaveLength(0);
    vi.advanceTimersByTime(1);
    expect(m.vista.e.interrupciones[0]?.tipo).toBe('deuda');
    m.alDia();
  });
});

describe('nunca se queda atrás', () => {
  it('si llega otra tirada, salta a esa', () => {
    const m = mesa();
    m.tirar(5, 5);
    vi.advanceTimersByTime(300);
    m.tirar(2, 1);
    expect(m.vista.actual?.evento).toMatchObject({ tipo: 'dados', dados: [2, 1] });
    expect(m.donde('a')).toBe(10);
    vi.advanceTimersByTime(DURACION_DADOS + PASO * 3);
    m.alDia();
  });

  it('dos tiradas en un mismo envío: la primera se saltea', () => {
    const m = mesa();
    const recibir = vi.spyOn(m.director, 'recibir').mockImplementationOnce(() => {});
    m.tirar(5, 5);
    recibir.mockRestore();
    m.tirar(2, 1);
    expect(m.donde('a')).toBe(10);
    expect(m.vista.actual?.evento).toMatchObject({ dados: [2, 1] });
    vi.advanceTimersByTime(DURACION_DADOS + PASO * 3);
    m.alDia();
  });

  it('si alguien más rápido ya terminó el turno, se pone al día', () => {
    const m = mesa((e) => void (e.titulos[2] = { dueno: 'b', hipotecado: false, nivel: 0 }));
    m.tirar(1, 2);
    vi.advanceTimersByTime(500);
    m.jugar({ tipo: 'terminarTurno', jugador: 'a' });
    expect(m.vista.e.alquileres).toHaveLength(1);
    m.alDia();
  });

  it('lo que hace otra persona mientras tanto espera su lugar, sin cortar la caminata', () => {
    const m = mesa((e) => void (e.titulos[5] = { dueno: 'b', hipotecado: false, nivel: 0 }));
    m.tirar(1, 2);
    vi.advanceTimersByTime(DURACION_DADOS);
    m.jugar({ tipo: 'hipotecar', jugador: 'b', titulo: 5 });
    expect(m.vista.actual?.evento.tipo).toBe('movimiento');
    expect(m.vista.e.titulos[5]?.hipotecado).toBe(false);
    vi.advanceTimersByTime(PASO * 3);
    m.alDia();
  });

  it('si se acaba el tiempo, se ve la tirada y la subasta aparece a los 4 segundos como mucho', () => {
    const m = mesa((e) => {
      e.jugadores[0]!.posicion = 5;
      e.mazos.caja.unshift(carta('caja', 'irATitulo'));
    });
    // El servidor tira, saca la carta, avanza y rechaza la compra, todo en el mismo envío.
    vi.advanceTimersByTime(60_000);
    m.vencer(1, 2);
    expect(m.estado.interrupciones[0]?.tipo).toBe('subasta');
    vi.advanceTimersByTime(DURACION_DADOS + PASO * 3);
    expect(m.vista.actual?.evento.tipo).toBe('carta');
    vi.advanceTimersByTime(4_000 - DURACION_DADOS - PASO * 3 - 1);
    expect(m.vista.e.interrupciones).toHaveLength(0);
    vi.advanceTimersByTime(1);
    m.alDia();
  });

  it('un aviso de casas se ve en el momento', () => {
    const m = mesa();
    m.tirar(5, 5);
    m.avisar((e) => e.interrupciones.push({ tipo: 'avisoCasas', pedidos: [{ jugador: 'b', titulos: [1] }], esperando: ['c'], vence: Date.now() + 10_000 }));
    m.alDia();
  });

  it('con la pestaña oculta o sin animaciones no espera nada, ni lo que ya estaba en curso', () => {
    const m = mesa();
    m.tirar(5, 5);
    m.ocultar(true);
    vi.advanceTimersByTime(DURACION_DADOS);
    m.alDia();
    m.tirar(2, 1);
    m.alDia();
    m.ocultar(false);
    m.jugar({ tipo: 'rechazarCompra', jugador: 'a' });
    m.alDia();
  });

  it('al reconectarse en medio de una caminata termina donde dice el servidor', () => {
    const m = mesa();
    m.tirar(3, 4);
    vi.advanceTimersByTime(DURACION_DADOS + PASO);
    m.avisar((e) => {
      e.jugadores[0]!.posicion = 25;
      e.turno = 1;
    });
    vi.advanceTimersByTime(PASO * 7);
    m.alDia();
    expect(m.donde('a')).toBe(25);
  });

  it('al salir a mitad de una animación no queda nada corriendo', () => {
    const m = mesa();
    m.tirar(3, 4);
    vi.advanceTimersByTime(DURACION_DADOS);
    const antes = m.vistas.length;
    m.director.detener();
    vi.advanceTimersByTime(20_000);
    expect(m.vistas).toHaveLength(antes);
    expect(vi.getTimerCount()).toBe(0);
  });
});

it('una partida entera al azar, con envíos en cualquier momento, siempre termina al día', () => {
  for (let semilla = 1; semilla <= 8; semilla++) {
    const azar = alAzar(semilla);
    const m = mesa(undefined, { cobroAlquiler: semilla % 2 ? 'automatico' : 'reclamo' });
    for (let i = 0; i < 250 && m.estado.fase.tipo !== 'terminada'; i++) {
      const e = m.estado;
      const jugador = e.jugadores[e.turno]!.id;
      try {
        if (e.interrupciones.length > 0) m.jugar({ tipo: 'reloj' });
        else if (e.fase.tipo === 'tirar') m.tirar(1 + Math.floor(azar() * 6), 1 + Math.floor(azar() * 6));
        else if (e.fase.tipo === 'comprar') m.jugar({ tipo: azar() < 0.7 ? 'comprar' : 'rechazarCompra', jugador });
        else if (e.fase.tipo === 'elegirCarta') m.jugar({ tipo: 'elegirCarta', jugador, opcion: 'carta' });
        else m.jugar({ tipo: 'terminarTurno', jugador });
      } catch {
        m.jugar({ tipo: 'reloj' });
      }
      vi.advanceTimersByTime(Math.floor(azar() ** 3 * 16_000));
      expect(vi.getTimerCount()).toBeLessThanOrEqual(1);
    }
    vi.advanceTimersByTime(15_000);
    m.alDia();
  }
});
