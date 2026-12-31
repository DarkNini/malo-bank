import { describe, expect, it } from 'vitest';
import { alquilerDe, DURACION_DADOS, fortunaNeta, PASO, TITULOS, VENTANA_COBRO } from '../src/index';
import type { Accion, ParteTrato } from '../src/index';
import { Partida } from './ayuda';

const nada: ParteTrato = { efectivo: 0, titulos: [], cartasLibre: 0 };

/** `a` cae en el título 2 (Gs. 30.000). */
const enArtigas = (cantidad = 3) => new Partida(cantidad).tirar('a', 1, 2);

describe('compra y subasta', () => {
  it('compra al precio del tablero', () => {
    const p = enArtigas().hacer({ tipo: 'comprar', jugador: 'a' });
    expect(p.e.titulos[2]!.dueno).toBe('a');
    expect(p.j('a').efectivo).toBe(720_000);
    expect(p.e.fase.tipo).toBe('fin');
  });

  it('puede hipotecar otra propiedad para llegar al precio', () => {
    const p = enArtigas().dar('a', 28);
    p.j('a').efectivo = 0;
    p.falla({ tipo: 'comprar', jugador: 'a' }, /No te alcanza/);
    p.hacer({ tipo: 'hipotecar', jugador: 'a', titulo: 28 }).hacer({ tipo: 'comprar', jugador: 'a' });
    expect(p.j('a').efectivo).toBe(70_000);
  });

  it('subasta al rechazar y reinicia los 15 segundos con cada oferta', () => {
    const p = enArtigas().hacer({ tipo: 'rechazarCompra', jugador: 'a' });
    p.ahora = 14_000;
    p.hacer({ tipo: 'ofertar', jugador: 'b', monto: 500 });
    p.ahora = 28_000;
    p.hacer({ tipo: 'ofertar', jugador: 'a', monto: 1_500 });
    p.pasar(14_999);
    expect(p.e.titulos[2]!.dueno).toBeNull();
    p.pasar(1);
    expect(p.e.titulos[2]!.dueno).toBe('a');
    expect(p.j('a').efectivo).toBe(748_500);
    expect(p.j('b').efectivo).toBe(750_000);
    expect(p.e.fase.tipo).toBe('fin');
  });

  it('valida las ofertas', () => {
    const p = enArtigas().hacer({ tipo: 'rechazarCompra', jugador: 'a' });
    const oferta = (jugador: string, monto: number) => ({ tipo: 'ofertar', jugador, monto }) as const;
    for (const monto of [400, 1_001, 0, -500, Number.NaN, 0.5]) {
      p.falla(oferta('b', monto), /múltiplo de Gs. 500/);
    }
    p.falla(oferta('b', 750_500), /No tenés ese efectivo/);
    p.hacer(oferta('b', 1_000));
    p.falla(oferta('c', 1_000), /superar/);
    p.falla(oferta('b', 2_000), /ya es la más alta/);
  });

  it('no deja hipotecar durante la subasta', () => {
    const p = enArtigas().dar('b', 5).hacer({ tipo: 'rechazarCompra', jugador: 'a' });
    p.falla({ tipo: 'hipotecar', jugador: 'b', titulo: 5 }, /Esperá/);
  });

  it('tras 3 rondas sin ofertas queda en el banco', () => {
    const p = enArtigas().hacer({ tipo: 'rechazarCompra', jugador: 'a' });
    p.pasar(15_000).pasar(15_000);
    expect(p.e.interrupciones[0]).toMatchObject({ ronda: 3 });
    p.pasar(15_000);
    expect(p.e.interrupciones).toEqual([]);
    expect(p.e.titulos[2]!.dueno).toBeNull();
  });

  it('si gasta lo ofrecido en la subasta de una quiebra, la oferta anterior se cae', () => {
    const p = enArtigas().dar('c', 28).hacer({ tipo: 'rechazarCompra', jugador: 'a' });
    p.j('b').efectivo = 20_000;
    p.j('c').desconectadoDesde = -175_000;
    p.hacer({ tipo: 'ofertar', jugador: 'b', monto: 15_000 }).pasar(5_000);
    // `c` no volvió: su título se subasta antes de seguir con la otra.
    expect(p.e.interrupciones).toMatchObject([{ titulo: 2, mejor: { jugador: 'b' } }, { titulo: 28 }]);
    p.hacer({ tipo: 'ofertar', jugador: 'b', monto: 20_000 }).pasar(15_000);
    expect(p.e.titulos[28]!.dueno).toBe('b');
    expect(p.j('b').efectivo).toBe(0);
    expect(p.e.interrupciones).toMatchObject([{ titulo: 2, mejor: null, vence: p.ahora + 15_000 }]);
  });

  describe('quedar fuera', () => {
    const salir = (jugador: string) => ({ tipo: 'salirDeSubasta', jugador }) as const;
    const ofertar = (jugador: string, monto: number) => ({ tipo: 'ofertar', jugador, monto }) as const;

    it('no deja volver a ofertar, y al quedar uno solo se la lleva en el momento', () => {
      const p = enArtigas().hacer({ tipo: 'rechazarCompra', jugador: 'a' }).hacer(ofertar('b', 1_000));
      p.falla(salir('b'), /más alta/);
      p.hacer(salir('a'));
      p.falla(ofertar('a', 2_000), /fuera de esta subasta/);
      p.falla(salir('a'), /fuera de esta subasta/);
      expect(p.e.titulos[2]!.dueno).toBeNull();
      p.hacer(salir('c'));
      expect(p.e.interrupciones).toEqual([]);
      expect(p.e.titulos[2]!.dueno).toBe('b');
      expect(p.j('b').efectivo).toBe(749_000);
    });

    it('el último que queda puede ofertar aunque los demás hayan salido', () => {
      const p = enArtigas().hacer({ tipo: 'rechazarCompra', jugador: 'a' }).hacer(salir('b')).hacer(salir('c'));
      expect(p.e.interrupciones).toHaveLength(1);
      p.hacer(ofertar('a', 500));
      expect(p.e.titulos[2]!.dueno).toBe('a');
    });

    it('si salen todos sin ofertar, no se esperan las 3 rondas', () => {
      const p = enArtigas().hacer({ tipo: 'rechazarCompra', jugador: 'a' });
      p.hacer(salir('a')).hacer(salir('b')).hacer(salir('c'));
      expect(p.e.interrupciones).toEqual([]);
      expect(p.e.titulos[2]!.dueno).toBeNull();
    });

    it('si quiebra quien iba ganando, los que salieron vuelven a poder ofertar', () => {
      const p = enArtigas().hacer({ tipo: 'rechazarCompra', jugador: 'a' });
      p.hacer({ tipo: 'desconectar', jugador: 'b' });
      p.e.jugadores.find((j) => j.id === 'b')!.desconectadoDesde = p.ahora - 175_000;
      p.hacer(ofertar('b', 1_000)).hacer(salir('a')).pasar(5_000);
      expect(p.j('b').quebrado).toBe(true);
      expect(p.e.interrupciones[0]).toMatchObject({ tipo: 'subasta', mejor: null, fuera: [] });
      p.hacer(ofertar('a', 500));
    });
  });
});

describe('alquiler', () => {
  it('cobra base, doble con el grupo completo y según lo construido', () => {
    const p = new Partida().dar('a', 1);
    expect(alquilerDe(p.e, 1, 7)).toBe(1_000);
    p.dar('a', 2);
    expect(alquilerDe(p.e, 1, 7)).toBe(2_000);
    p.nivel(1, 1);
    expect(alquilerDe(p.e, 1, 7)).toBe(5_000);
    expect(alquilerDe(p.e, 2, 7)).toBe(2_000);
    p.nivel(2, 5);
    expect(alquilerDe(p.e, 2, 7)).toBe(225_000);
  });

  it('cobra transportes según cuántos tenga el dueño', () => {
    const p = new Partida();
    const montos = [3, 11, 18, 26].map((t) => alquilerDe(p.dar('a', t).e, 3, 7));
    expect(montos).toEqual([12_500, 25_000, 50_000, 100_000]);
  });

  it('cobra servicios por los dados, redondeando a Gs. 500', () => {
    const p = new Partida().dar('a', 9);
    expect(alquilerDe(p.e, 9, 7)).toBe(1_500);
    expect(alquilerDe(p.dar('a', 21).e, 9, 7)).toBe(3_500);
  });

  it('no cobra si está hipotecada', () => {
    const p = new Partida().dar('b', 2);
    p.e.titulos[2]!.hipotecado = true;
    expect(p.tirar('a', 1, 2).j('a').efectivo).toBe(750_000);
  });

  it('por defecto hay que reclamarlo antes de que tire el siguiente', () => {
    const caer = () => new Partida(3, {}).dar('c', 2).tirar('a', 1, 2);
    const p = caer();
    const alquiler = p.e.alquileres[0]!.id;
    p.falla({ tipo: 'reclamarAlquiler', jugador: 'b', alquiler }, /ya no se puede/);
    p.fin('a').hacer({ tipo: 'reclamarAlquiler', jugador: 'c', alquiler });
    expect([p.j('a').efectivo, p.j('c').efectivo]).toEqual([748_000, 752_000]);
    p.falla({ tipo: 'reclamarAlquiler', jugador: 'c', alquiler }, /ya no se puede/);

    // Pasada la ventana, el que sigue tira y el cobro se pierde.
    const q = caer().fin('a');
    q.ahora += VENTANA_COBRO + 5_000;
    q.tirar('b', 1, 3);
    q.falla({ tipo: 'reclamarAlquiler', jugador: 'c', alquiler }, /ya no se puede/);
  });

  describe('ventana para cobrar', () => {
    const caer = (cantidad = 3) => new Partida(cantidad, {}).dar(cantidad === 3 ? 'c' : 'b', 2).tirar('a', 1, 2);

    it('el que sigue espera 5 s desde que se terminó de ver la jugada', () => {
      const p = caer().fin('a');
      const alquiler = p.e.alquileres[0]!;
      expect(alquiler.vence).toBe(p.e.pantallaHasta + VENTANA_COBRO);
      expect(alquiler.vence).toBeGreaterThan(p.ahora + VENTANA_COBRO);
      p.falla({ tipo: 'tirar', jugador: 'b' }, /Esperá/);
      p.ahora = alquiler.vence - 1;
      p.falla({ tipo: 'tirar', jugador: 'b' }, /Esperá/);
      p.ahora = alquiler.vence;
      p.tirar('b', 1, 3);
      expect(p.e.alquileres).toEqual([]);
    });

    it('el dueño puede reclamar dentro de la ventana y entonces el que sigue tira', () => {
      const p = caer().fin('a');
      p.hacer({ tipo: 'reclamarAlquiler', jugador: 'c', alquiler: p.e.alquileres[0]!.id });
      p.falla({ tipo: 'reclamarAlquiler', jugador: 'c', alquiler: 1 }, /ya no se puede/);
      p.tirar('b', 1, 3);
    });

    it('si el dueño es el que sigue, tira enseguida y pierde el cobro por su cuenta', () => {
      const p = caer(2).fin('a').tirar('b', 1, 3);
      expect(p.e.alquileres).toEqual([]);
    });

    it('quien debe puede seguir tirando con dobles sin esperar y los cobros se acumulan', () => {
      const p = new Partida(3, {}).dar('c', 4, 7).tirar('a', 3, 3).tirar('a', 2, 3);
      expect(p.e.alquileres.map((a) => a.titulo)).toEqual([4, 7]);
    });

    it('la ventana cuenta desde que la pantalla termina de mostrar las tiradas anteriores', () => {
      const p = new Partida(3, {}).dar('c', 4, 7).tirar('a', 3, 3);
      const primera = p.e.alquileres[0]!;
      p.tirar('a', 2, 3);
      const segunda = p.e.alquileres[1]!;
      expect(segunda.vence).toBeGreaterThan(primera.vence);
      expect(segunda.vence - p.e.pantallaHasta).toBe(VENTANA_COBRO);
    });

    it('con el cobro automático nadie espera', () => {
      const p = new Partida(3, { cobroAlquiler: 'automatico' }).dar('c', 2).tirar('a', 1, 2).fin('a');
      p.tirar('b', 1, 3);
    });
  });
});

describe('construcciones', () => {
  const marron = () => new Partida().dar('a', 1, 2);
  const construir = (...titulos: number[]) => ({ tipo: 'construir', jugador: 'a', titulos }) as const;

  it('exige el grupo completo, sin hipotecas y parejo', () => {
    const p = new Partida().dar('a', 1);
    p.falla(construir(1), /todos los terrenos/);
    p.falla(construir(3), /terrenos de color/);
    p.dar('a', 2).falla(construir(1, 1), /parejo/);
    p.e.titulos[2]!.hipotecado = true;
    p.falla(construir(1), /hipotecas/);
  });

  it('compra varias casas juntas y después el hotel', () => {
    const p = marron().hacer(construir(1, 2, 1, 2, 1, 2, 1));
    expect(p.e.banco.casas).toBe(25);
    p.falla(construir(1), /parejo/);
    p.hacer(construir(2)).hacer(construir(1));
    expect(p.e.titulos[1]!.nivel).toBe(5);
    expect(p.e.banco).toEqual({ casas: 28, hoteles: 11 });
    expect(p.j('a').efectivo).toBe(750_000 - 9 * 25_000);
    p.falla(construir(1), /ya tiene hotel/);
  });

  it('no construye sin hoteles ni sin efectivo', () => {
    const p = marron().nivel(1, 4).nivel(2, 4);
    p.e.banco.hoteles = 0;
    p.falla(construir(1), /suficientes hoteles/);
    p.e.banco.hoteles = 1;
    p.j('a').efectivo = 24_500;
    p.falla(construir(1), /No te alcanza/);
  });

  it('vende parejo a mitad de precio', () => {
    const p = marron().nivel(1, 2).nivel(2, 1);
    p.falla({ tipo: 'venderCasa', jugador: 'a', titulo: 2 }, /parejo/);
    p.hacer({ tipo: 'venderCasa', jugador: 'a', titulo: 1 });
    expect(p.j('a').efectivo).toBe(762_500);
    expect(p.e.banco.casas).toBe(30);
  });

  it('al vender un hotel se vende todo el grupo', () => {
    const p = marron().nivel(1, 5).nivel(2, 4);
    p.falla({ tipo: 'venderCasa', jugador: 'a', titulo: 2 }, /todo lo construido/);
    p.hacer({ tipo: 'venderGrupo', jugador: 'a', grupo: 'marron' });
    expect(p.j('a').efectivo).toBe(750_000 + (9 * 25_000) / 2);
    expect(p.e.banco).toEqual({ casas: 32, hoteles: 12 });
  });

  describe('casas escasas', () => {
    const escasas = (casas: number) => {
      const p = marron().dar('b', 4, 5, 6);
      p.e.banco.casas = casas;
      return p;
    };

    it('construye sin esperar si alcanzan para todos', () => {
      const p = marron().dar('b', 4, 5, 6).hacer(construir(1));
      expect(p.e.interrupciones).toEqual([]);
      expect(p.e.titulos[1]!.nivel).toBe(1);
    });

    it('da 10 segundos para avisar y construye si nadie más quiere', () => {
      const p = escasas(2).hacer(construir(1, 2));
      expect(p.e.interrupciones[0]).toMatchObject({ tipo: 'avisoCasas', esperando: ['b'] });
      p.pasar(9_999);
      expect(p.e.titulos[1]!.nivel).toBe(0);
      p.pasar(1);
      expect([p.e.titulos[1]!.nivel, p.e.titulos[2]!.nivel, p.e.banco.casas]).toEqual([1, 1, 0]);
      expect(p.j('a').efectivo).toBe(700_000);
    });

    it('reparte al precio normal si alcanzan', () => {
      const p = escasas(2).hacer(construir(1));
      p.hacer({ tipo: 'pedirCasas', jugador: 'b', titulos: [4] });
      expect(p.e.interrupciones).toEqual([]);
      expect([p.e.titulos[1]!.nivel, p.e.titulos[4]!.nivel]).toEqual([1, 1]);
    });

    it('subasta de a una si no alcanzan', () => {
      const p = escasas(2).hacer(construir(1, 2));
      p.hacer({ tipo: 'pedirCasas', jugador: 'b', titulos: [4] });
      expect(p.e.interrupciones[0]).toMatchObject({ tipo: 'subastaCasa' });
      p.falla({ tipo: 'ofertar', jugador: 'c', monto: 50_000 }, /No pediste casas/);
      p.falla({ tipo: 'ofertar', jugador: 'b', monto: 24_500 }, /menor al precio/);
      p.hacer({ tipo: 'ofertar', jugador: 'b', monto: 40_000 }).pasar(15_000);
      expect(p.e.titulos[4]!.nivel).toBe(1);
      expect(p.j('b').efectivo).toBe(710_000);
      // Queda una casa y un solo interesado: la compra al precio normal.
      expect([p.e.titulos[1]!.nivel, p.e.titulos[2]!.nivel, p.e.banco.casas]).toEqual([1, 0, 0]);
      expect(p.j('a').efectivo).toBe(725_000);
    });

    it('quien no quiere pagar de más puede quedar fuera', () => {
      const p = escasas(1).hacer(construir(1));
      p.hacer({ tipo: 'pedirCasas', jugador: 'b', titulos: [4] });
      p.falla({ tipo: 'salirDeSubasta', jugador: 'c' }, /No pediste casas/);
      p.hacer({ tipo: 'ofertar', jugador: 'b', monto: 30_000 }).hacer({ tipo: 'salirDeSubasta', jugador: 'a' });
      expect(p.e.interrupciones).toEqual([]);
      expect([p.e.titulos[1]!.nivel, p.e.titulos[4]!.nivel]).toEqual([0, 1]);
      expect(p.j('b').efectivo).toBe(720_000);
    });
  });
});

describe('hipotecas', () => {
  it('paga la mitad y se levanta con 10 % redondeado', () => {
    const p = new Partida().dar('a', 27).hacer({ tipo: 'hipotecar', jugador: 'a', titulo: 27 });
    expect(p.j('a').efectivo).toBe(837_500);
    p.falla({ tipo: 'hipotecar', jugador: 'a', titulo: 27 }, /Ya está/);
    p.hacer({ tipo: 'levantarHipoteca', jugador: 'a', titulo: 27 });
    expect(p.j('a').efectivo).toBe(741_000);
    expect(p.e.titulos[27]!.hipotecado).toBe(false);
  });

  it('exige vender antes las construcciones del grupo', () => {
    const p = new Partida().dar('a', 1, 2).nivel(1, 1);
    p.falla({ tipo: 'hipotecar', jugador: 'a', titulo: 2 }, /vendé las construcciones/);
  });
});

describe('tratos', () => {
  const vendido = () => {
    const p = new Partida().dar('a', ...TITULOS.map((t) => t.numero)).dar('b', 1);
    p.e.comercioAbierto = true;
    return p;
  };

  it('solo cuando el banco vendió todos los títulos', () => {
    const p = enArtigas().dar('b', ...TITULOS.map((t) => t.numero).filter((n) => n !== 2));
    const trato: Accion = {
      tipo: 'proponerTrato',
      jugador: 'b',
      a: 'c',
      ofrece: { ...nada, titulos: [1] },
      pide: { ...nada, efectivo: 50_000 },
    };
    p.falla(trato, /vendió todos los títulos/);
    p.hacer({ tipo: 'comprar', jugador: 'a' });
    expect(p.e.comercioAbierto).toBe(true);
    p.hacer(trato).hacer({ tipo: 'aceptarTrato', jugador: 'c', trato: p.e.tratos[0]!.id });
    expect(p.e.titulos[1]!.dueno).toBe('c');
    expect([p.j('b').efectivo, p.j('c').efectivo]).toEqual([800_000, 700_000]);
    expect(p.e.tratos).toEqual([]);
  });

  it('no permite hipotecadas, grupos construidos ni préstamos', () => {
    const p = vendido().nivel(4, 1);
    p.e.titulos[7]!.hipotecado = true;
    const ofrecer = (ofrece: Partial<ParteTrato>) =>
      ({
        tipo: 'proponerTrato',
        jugador: 'a',
        a: 'b',
        ofrece: { ...nada, ...ofrece },
        pide: nada,
      }) as const;
    p.falla(ofrecer({ titulos: [7] }), /hipotecadas/);
    p.falla(ofrecer({ titulos: [5] }), /construcciones/);
    p.falla(ofrecer({ efectivo: 1_000 }), /prestarse/);
    p.falla(ofrecer({ titulos: [1] }), /cambió de dueño/);
  });

  it('la carta de la cárcel se vende en cualquier momento', () => {
    const p = new Partida();
    p.j('b').cartasLibre = ['caja'];
    p.hacer({
      tipo: 'proponerTrato',
      jugador: 'a',
      a: 'b',
      ofrece: { ...nada, efectivo: 20_000 },
      pide: { ...nada, cartasLibre: 1 },
    });
    p.falla({ tipo: 'aceptarTrato', jugador: 'c', trato: p.e.tratos[0]!.id }, /ya no está/);
    p.hacer({ tipo: 'aceptarTrato', jugador: 'b', trato: p.e.tratos[0]!.id });
    expect(p.j('a')).toMatchObject({ cartasLibre: ['caja'], efectivo: 730_000 });
  });
});

describe('quiebra', () => {
  /** `a` debe Gs. 225.000 a `b` por un hotel en Artigas. */
  const endeudado = (efectivo: number, cantidad = 3) => {
    const p = new Partida(cantidad).dar('b', 1, 2).nivel(1, 5).nivel(2, 5);
    p.j('a').efectivo = efectivo;
    return p;
  };

  it('no se puede declarar si todavía alcanza', () => {
    const p = endeudado(200_000).dar('a', 17).tirar('a', 1, 2);
    p.falla({ tipo: 'declararQuiebra', jugador: 'a' }, /Todavía podés/);
    p.hacer({ tipo: 'hipotecar', jugador: 'a', titulo: 17 });
    expect(p.j('a').efectivo).toBe(35_000);
    expect(p.j('b').efectivo).toBe(975_000);
  });

  it('si se acaba el tiempo, vende e hipoteca lo necesario', () => {
    const p = endeudado(200_000).dar('a', 17, 4, 5, 6);
    p.nivel(4, 1).tirar('a', 1, 2).pasar(DURACION_DADOS + 3 * PASO + 60_000);
    expect(p.j('a')).toMatchObject({ quebrado: false, efectivo: 35_000 });
    expect(p.e.titulos[4]!.nivel).toBe(1);
  });

  it('entrega los bienes y la mitad de lo construido al acreedor', () => {
    const p = endeudado(10_000).dar('a', 4, 5, 6, 27).nivel(4, 1);
    p.e.titulos[27]!.hipotecado = true;
    p.j('a').cartasLibre = ['caja'];
    p.tirar('a', 1, 2).hacer({ tipo: 'declararQuiebra', jugador: 'a' });
    expect(p.j('a')).toMatchObject({ quebrado: true, efectivo: 0 });
    expect(p.j('b')).toMatchObject({ efectivo: 772_500, cartasLibre: ['caja'] });
    expect([4, 5, 6, 27].map((t) => p.e.titulos[t]!.dueno)).toEqual(['b', 'b', 'b', 'b']);
    expect(p.e.banco.casas).toBe(32);
    expect(p.e.interrupciones).toMatchObject([{ tipo: 'herencia', jugador: 'b', titulos: [27] }]);
    expect(p.e.turno).toBe(1);
  });

  it('el acreedor paga el 10 % o levanta la hipoteca recibida', () => {
    const heredar = (levantar: boolean) => {
      const p = endeudado(0).dar('a', 27);
      p.e.titulos[27]!.hipotecado = true;
      p.tirar('a', 1, 2).hacer({ tipo: 'declararQuiebra', jugador: 'a' });
      return p.hacer({ tipo: 'resolverHerencia', jugador: 'b', titulo: 27, levantar });
    };
    expect(heredar(false).j('b').efectivo).toBe(741_000);
    expect(heredar(false).e.titulos[27]!.hipotecado).toBe(true);
    expect(heredar(true).j('b').efectivo).toBe(653_500);
    expect(heredar(true).e.titulos[27]!.hipotecado).toBe(false);
    expect(heredar(true).e.interrupciones).toEqual([]);
  });

  it('si la deuda es con el banco, subasta los bienes uno por uno', () => {
    const p = new Partida().dar('a', 1, 2);
    p.j('a').efectivo = 0;
    p.e.titulos[1]!.hipotecado = true;
    p.tirar('a', 1, 3).hacer({ tipo: 'declararQuiebra', jugador: 'a' });
    expect(p.e.interrupciones[0]).toMatchObject({ tipo: 'subasta', titulo: 1, cola: [2] });
    p.hacer({ tipo: 'ofertar', jugador: 'c', monto: 5_000 }).pasar(15_000);
    expect(p.e.titulos[1]).toMatchObject({ dueno: 'c', hipotecado: false });
    expect(p.e.interrupciones[0]).toMatchObject({ titulo: 2, cola: [] });
    p.pasar(15_000).pasar(15_000).pasar(15_000);
    expect(p.e.interrupciones).toEqual([]);
    expect(p.e.jugadores[p.e.turno]!.id).toBe('b');
  });

  it('gana el último en pie', () => {
    const p = endeudado(0, 2).tirar('a', 1, 2).hacer({ tipo: 'declararQuiebra', jugador: 'a' });
    expect(p.e.fase).toEqual({ tipo: 'terminada', ganadores: ['b'] });
    p.falla({ tipo: 'tirar', jugador: 'b' }, /ya terminó/);
  });
});

describe('límite de tiempo', () => {
  it('suma efectivo, títulos, hipotecas y construcciones', () => {
    const p = new Partida().dar('a', 1, 2, 28).nivel(1, 1).nivel(2, 1);
    p.e.titulos[28]!.hipotecado = true;
    expect(fortunaNeta(p.e, 'a')).toBe(750_000 + 60_000 + 100_000 + 50_000);
  });

  it('termina al cerrar el turno en curso', () => {
    const p = new Partida(3, { limiteMinutos: 30 }).dar('b', 28);
    p.ahora = 30 * 60_000;
    p.e.turnoVence = p.ahora + 60_000;
    p.j('a').posicion = 7;
    p.tirar('a', 1, 2);
    expect(p.e.fase.tipo).toBe('fin');
    expect(p.fin('a').e.fase).toEqual({ tipo: 'terminada', ganadores: ['b'] });
  });

  it('si terminan con la misma fortuna es un empate', () => {
    const p = new Partida(3, { limiteMinutos: 30 });
    p.j('c').efectivo -= 500;
    p.ahora = 30 * 60_000;
    p.e.turnoVence = p.ahora + 60_000;
    p.e.fase = { tipo: 'fin' };
    expect(p.fin('a').e.fase).toEqual({ tipo: 'terminada', ganadores: ['a', 'b'] });
  });
});
