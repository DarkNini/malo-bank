import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type {
  AccionCliente,
  ClienteAServidor,
  Config,
  Ingreso,
  Respuesta,
  ServidorACliente,
  VistaSala,
} from '@malo-bank/shared';
import { io, type Socket } from 'socket.io-client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { crearServidor } from '../src/servidor';

const config: Config = { cobroAlquiler: 'automatico', limiteMinutos: null };

let http: Server;
let servidor: ReturnType<typeof crearServidor>;
let clientes: Cliente[];

beforeEach(async () => {
  clientes = [];
  http = createServer();
  servidor = crearServidor(http, { origen: '*' });
  await new Promise<void>((listo) => http.listen(0, listo));
});
afterEach(async () => {
  clientes.forEach((c) => c.socket.close());
  await servidor.cerrar();
});

class Cliente {
  socket: Socket<ServidorACliente, ClienteAServidor> = io(
    `http://localhost:${(http.address() as AddressInfo).port}`,
    { transports: ['websocket'], forceNew: true },
  );
  vista: VistaSala | null = null;
  yo: Ingreso | null = null;

  constructor() {
    this.socket.on('sala', (v) => (this.vista = v));
    clientes.push(this);
  }

  async crear(nombre: string): Promise<Ingreso> {
    return this.ingresar(await this.pedir('crearSala', { nombre, config }));
  }
  async entrar(codigo: string, nombre: string): Promise<Ingreso> {
    return this.ingresar(await this.pedir('entrarSala', { codigo, nombre }));
  }
  jugar(accion: AccionCliente): Promise<Respuesta> {
    return this.pedir('jugar', accion);
  }
  /** Envía cualquier cosa, también mensajes inválidos. */
  pedir<T = null>(evento: string, ...datos: unknown[]): Promise<Respuesta<T>> {
    return (this.socket as Socket).timeout(2_000).emitWithAck(evento, ...datos);
  }
  private ingresar(r: Respuesta<Ingreso>): Ingreso {
    if (!r.ok) throw new Error(r.error);
    return (this.yo = r.datos);
  }
}

async function empezada() {
  const a = new Cliente();
  const b = new Cliente();
  const { codigo } = await a.crear('Ana');
  await b.entrar(codigo.toLowerCase(), '  Beto ');
  expect(await a.pedir('empezar')).toEqual({ ok: true, datos: null });
  await vi.waitFor(() => expect(b.vista?.partida).toBeTruthy());
  const turno = b.vista!.partida!.jugadores[0]!.id;
  return a.yo!.jugador === turno ? { codigo, primero: a, segundo: b } : { codigo, primero: b, segundo: a };
}

it('crea la sala, entra otro con el código y todos ven lo mismo', async () => {
  const { codigo, primero, segundo } = await empezada();
  expect(codigo).toMatch(/^[A-Z]{5}$/);
  await vi.waitFor(() => expect(primero.vista).toEqual(segundo.vista));
  expect(primero.vista!.miembros.map((m) => m.nombre)).toEqual(['Ana', 'Beto']);
});

it('nunca envía los mazos ni los secretos de los demás', async () => {
  const { primero, segundo } = await empezada();
  const enviado = JSON.stringify(segundo.vista);
  expect(enviado).not.toContain('mazos');
  expect(enviado).not.toContain(primero.yo!.token);
});

it('cada uno juega solo por sí mismo', async () => {
  const { primero, segundo } = await empezada();
  expect(await segundo.jugar({ tipo: 'tirar' })).toEqual({ ok: false, error: 'No es tu turno' });
  const suplantar = { tipo: 'tirar', jugador: primero.yo!.jugador } as AccionCliente;
  expect(await segundo.jugar(suplantar)).toMatchObject({ ok: false });
  expect(await primero.jugar({ tipo: 'tirar' })).toMatchObject({ ok: true });
  await vi.waitFor(() => expect(segundo.vista!.partida!.dados).not.toBeNull());
  expect(segundo.vista!.eventos[0]).toMatchObject({ tipo: 'dados', jugador: primero.yo!.jugador });
});

it('rechaza mensajes inválidos y sigue funcionando', async () => {
  const { primero } = await empezada();
  const malos: unknown[] = [
    null,
    'tirar',
    {},
    { tipo: 'reloj' },
    { tipo: 'desconectar' },
    { tipo: 'ofertar', monto: '500' },
    { tipo: 'ofertar', monto: Number.MAX_VALUE },
    { tipo: 'hipotecar', titulo: 99 },
    { tipo: 'construir', titulos: { length: 3 } },
    { tipo: '__proto__' },
  ];
  for (const malo of malos) {
    expect(await primero.pedir('jugar', malo)).toEqual({
      ok: false,
      error: 'El mensaje no es válido',
    });
  }
  (primero.socket as Socket).emit('jugar');
  (primero.socket as Socket).emit('empezar', 'sin responder');
  expect(await primero.jugar({ tipo: 'tirar' })).toMatchObject({ ok: true });
});

it('explica por qué no se puede entrar', async () => {
  const a = new Cliente();
  const { codigo } = await a.crear('Ana');
  const b = new Cliente();
  const error = async (c: string, n: string) => {
    const r = await b.pedir('entrarSala', { codigo: c, nombre: n });
    return r.ok ? null : r.error;
  };
  expect(await error('ABC', 'Beto')).toBe('El código tiene 5 letras');
  expect(await error(codigo === 'AAAAA' ? 'BBBBB' : 'AAAAA', 'Beto')).toMatch(/No existe/);
  expect(await error(codigo, '   ')).toBe('Escribí tu nombre');
  expect(await error(codigo, 'ANA')).toMatch(/Ya hay alguien/);
  expect(await a.pedir('empezar')).toMatchObject({ error: 'Hacen falta al menos 2 jugadores' });
  for (const n of ['B', 'C', 'D', 'E', 'F']) await new Cliente().entrar(codigo, n);
  expect(await error(codigo, 'Beto')).toBe('La sala está llena');
  const invitado = clientes.at(-1)!;
  expect(await invitado.pedir('empezar')).toMatchObject({ error: expect.stringMatching(/organiza/) });
  await a.pedir('empezar');
  expect(await error(codigo, 'Beto')).toBe('La partida ya empezó');
});

it('se puede volver a la misma partida con el secreto', async () => {
  const { codigo, primero, segundo } = await empezada();
  const { token, jugador } = segundo.yo!;
  segundo.socket.close();
  await vi.waitFor(() =>
    expect(primero.vista!.miembros.find((m) => m.id === jugador)!.conectado).toBe(false),
  );
  const otra = new Cliente();
  expect(await otra.pedir('volverASala', { codigo, token: 'cualquiera' })).toMatchObject({ ok: false });
  const vuelta = await otra.pedir<Ingreso>('volverASala', { codigo, token });
  expect(vuelta).toMatchObject({ ok: true, datos: { jugador } });
  await vi.waitFor(() => expect(otra.vista?.partida).toBeTruthy());
  expect(primero.vista!.partida!.jugadores.every((j) => j.desconectadoDesde === null)).toBe(true);
});

it('borra la sala cuando se van todos', async () => {
  const a = new Cliente();
  await a.crear('Ana');
  expect(servidor.cantidadDeSalas()).toBe(1);
  expect(await a.pedir('crearSala', { nombre: 'Ana', config })).toMatchObject({ ok: false });
  await a.pedir('salirDeSala');
  expect(servidor.cantidadDeSalas()).toBe(0);
  expect(await a.jugar({ tipo: 'tirar' })).toMatchObject({ error: 'Primero entrá a una sala' });
});
