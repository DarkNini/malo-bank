import { randomInt } from 'node:crypto';
import type { Server as ServidorHttp } from 'node:http';
import {
  type ClienteAServidor,
  type Config,
  ErrorRegla,
  type Ingreso,
  LARGO_CODIGO,
  type Respuesta,
  type ServidorACliente,
} from '@malo-bank/shared';
import { Server, type Socket } from 'socket.io';
import { ZodError } from 'zod';
import { Sala } from './sala';
import {
  esquemaAccion,
  esquemaConfig,
  esquemaCrear,
  esquemaEntrar,
  esquemaFicha,
  esquemaVolver,
} from './validar';

/** Sin letras que se confunden al dictarlas (I, L, O). */
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ';
const MAX_SALAS = 1_000;

interface Datos {
  lugar: { sala: Sala; jugador: string } | null;
}

type Io = Server<ClienteAServidor, ServidorACliente, Record<string, never>, Datos>;
type Conexion = Socket<ClienteAServidor, ServidorACliente, Record<string, never>, Datos>;

export function crearServidor(http: ServidorHttp) {
  const io: Io = new Server(http, { maxHttpBufferSize: 10_000 });
  const salas = new Map<string, Sala>();

  function crearSala(config: Config): Sala {
    if (salas.size >= MAX_SALAS) throw new ErrorRegla('No hay lugar para más salas ahora');
    let codigo: string;
    do {
      codigo = Array.from({ length: LARGO_CODIGO }, () => LETRAS[randomInt(LETRAS.length)]).join('');
    } while (salas.has(codigo));
    const sala = new Sala(codigo, config, {
      publicar: (vista) => io.to(codigo).emit('sala', vista),
      cerrar: () => salas.delete(codigo),
    });
    salas.set(codigo, sala);
    return sala;
  }

  function buscarSala(codigo: string): Sala {
    const sala = salas.get(codigo);
    if (!sala) throw new ErrorRegla('No existe una sala con ese código');
    return sala;
  }

  function ocuparLugar(s: Conexion, sala: Sala, ingresar: () => Ingreso): Ingreso {
    // Se une antes de ingresar para recibir el primer aviso de la sala.
    void s.join(sala.codigo);
    try {
      const ingreso = ingresar();
      s.data.lugar = { sala, jugador: ingreso.jugador };
      return ingreso;
    } catch (error) {
      void s.leave(sala.codigo);
      throw error;
    }
  }

  io.on('connection', (s: Conexion) => {
    s.data.lugar = null;

    const lugar = () => {
      if (!s.data.lugar) throw new ErrorRegla('Primero entrá a una sala');
      return s.data.lugar;
    };
    const exigirSinSala = () => {
      if (s.data.lugar) throw new ErrorRegla('Ya estás en una sala');
    };

    s.on('crearSala', (datos, responder) =>
      responderCon(responder, () => {
        exigirSinSala();
        const { nombre, config } = esquemaCrear.parse(datos);
        const sala = crearSala(config);
        return ocuparLugar(s, sala, () => sala.entrar(nombre, s.id));
      }),
    );
    s.on('entrarSala', (datos, responder) =>
      responderCon(responder, () => {
        exigirSinSala();
        const { codigo, nombre } = esquemaEntrar.parse(datos);
        const sala = buscarSala(codigo);
        return ocuparLugar(s, sala, () => sala.entrar(nombre, s.id));
      }),
    );
    s.on('volverASala', (datos, responder) =>
      responderCon(responder, () => {
        exigirSinSala();
        const { codigo, token } = esquemaVolver.parse(datos);
        const sala = buscarSala(codigo);
        return ocuparLugar(s, sala, () => sala.volver(token, s.id));
      }),
    );
    s.on('salirDeSala', (responder) =>
      responderCon(responder, () => {
        const { sala, jugador } = lugar();
        s.data.lugar = null;
        void s.leave(sala.codigo);
        sala.salir(jugador, s.id);
        return null;
      }),
    );
    s.on('cambiarConfig', (config, responder) =>
      responderCon(responder, () => {
        const { sala, jugador } = lugar();
        sala.cambiarConfig(jugador, esquemaConfig.parse(config));
        return null;
      }),
    );
    s.on('elegirFicha', (ficha, responder) =>
      responderCon(responder, () => {
        const { sala, jugador } = lugar();
        sala.elegirFicha(jugador, esquemaFicha.parse(ficha));
        return null;
      }),
    );
    s.on('empezar', (responder) =>
      responderCon(responder, () => {
        const { sala, jugador } = lugar();
        sala.empezar(jugador);
        return null;
      }),
    );
    s.on('jugarOtra', (responder) =>
      responderCon(responder, () => {
        const { sala, jugador } = lugar();
        sala.jugarOtra(jugador);
        return null;
      }),
    );
    s.on('jugar', (accion, responder) =>
      responderCon(responder, () => {
        const { sala, jugador } = lugar();
        sala.jugar(jugador, esquemaAccion.parse(accion));
        return null;
      }),
    );
    s.on('disconnect', () => {
      s.data.lugar?.sala.desconectar(s.data.lugar.jugador, s.id);
    });
  });

  return {
    io,
    cantidadDeSalas: () => salas.size,
    async cerrar() {
      await io.close();
      for (const sala of salas.values()) sala.detener();
    },
  };
}

/** Un mensaje mal formado o una jugada no permitida nunca debe tirar abajo el servidor. */
function responderCon<T>(responder: unknown, hacer: () => T): void {
  const contestar = (r: Respuesta<T>) => {
    if (typeof responder === 'function') responder(r);
  };
  try {
    contestar({ ok: true, datos: hacer() });
  } catch (error) {
    if (error instanceof ErrorRegla) {
      contestar({ ok: false, error: error.message });
    } else if (error instanceof ZodError) {
      const propio = error.issues.find((i) => i.path[0] === 'nombre' || i.path[0] === 'codigo');
      contestar({ ok: false, error: propio?.message ?? 'El mensaje no es válido' });
    } else {
      console.error(error);
      contestar({ ok: false, error: 'Hubo un problema en el servidor' });
    }
  }
}
