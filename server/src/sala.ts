import { randomInt, randomUUID } from 'node:crypto';
import {
  type Accion,
  type AccionCliente,
  aplicar,
  type Config,
  type Contexto,
  crearPartida,
  ErrorRegla,
  type Estado,
  type Evento,
  type Ingreso,
  MAX_JUGADORES,
  MIN_JUGADORES,
  proximoVencimiento,
  type Resultado,
  vistaPublica,
  type VistaSala,
} from '@malo-bank/shared';

/** Tiempo para recargar la página sin perder el lugar en la sala de espera. */
export const ESPERA_EN_SALA = 30_000;
/** Una sala sin nadie conectado se borra después de este tiempo. */
export const ESPERA_SALA_VACIA = 10 * 60_000;

interface Integrante {
  id: string;
  token: string;
  nombre: string;
  ficha: number;
  /** Puede tener varias pestañas abiertas. */
  conexiones: Set<string>;
  /** Vence el lugar de quien se fue de la sala de espera. */
  baja: NodeJS.Timeout | null;
}

export interface Avisos {
  publicar: (vista: VistaSala) => void;
  /** La sala quedó vacía y ya no se usa. */
  cerrar: () => void;
}

const contexto = (): Contexto => ({
  ahora: Date.now(),
  azar: () => randomInt(2 ** 32) / 2 ** 32,
});

export class Sala {
  private integrantes: Integrante[] = [];
  private partida: Estado | null = null;
  private reloj: NodeJS.Timeout | null = null;
  private limpieza: NodeJS.Timeout | null = null;

  constructor(
    readonly codigo: string,
    private config: Config,
    private readonly avisos: Avisos,
  ) {}

  entrar(nombre: string, conexion: string): Ingreso {
    exigir(!this.partida, 'La partida ya empezó');
    exigir(this.integrantes.length < MAX_JUGADORES, 'La sala está llena');
    exigir(
      !this.integrantes.some((i) => i.nombre.toLowerCase() === nombre.toLowerCase()),
      'Ya hay alguien con ese nombre',
    );
    const nuevo: Integrante = {
      id: randomUUID(),
      token: randomUUID(),
      nombre,
      ficha: this.fichaLibre(),
      conexiones: new Set(),
      baja: null,
    };
    this.integrantes.push(nuevo);
    return this.conectar(nuevo, conexion);
  }

  volver(token: string, conexion: string): Ingreso {
    const integrante = this.integrantes.find((i) => i.token === token);
    exigir(integrante, 'Ya no tenés lugar en esa sala');
    return this.conectar(integrante, conexion);
  }

  desconectar(id: string, conexion: string): void {
    const integrante = this.integrantes.find((i) => i.id === id);
    if (!integrante?.conexiones.delete(conexion) || integrante.conexiones.size > 0) return;
    if (this.enJuego(id)) {
      this.aplicar({ tipo: 'desconectar', jugador: id });
    } else {
      if (!this.partida) {
        integrante.baja = setTimeout(() => {
          this.quitar(id);
          this.publicar();
        }, ESPERA_EN_SALA);
      }
      this.publicar();
    }
    this.revisarVacia();
  }

  /** Deja la sala. Con la partida en curso el lugar se guarda, por si vuelve a tiempo. */
  salir(id: string, conexion: string): void {
    this.desconectar(id, conexion);
    if (this.partida || this.integrante(id).conexiones.size > 0) return;
    this.quitar(id);
    this.publicar();
  }

  cambiarConfig(id: string, config: Config): void {
    this.exigirAnfitrion(id);
    exigir(!this.partida, 'La partida ya empezó');
    this.config = config;
    this.publicar();
  }

  elegirFicha(id: string, ficha: number): void {
    exigir(!this.partida, 'La partida ya empezó');
    exigir(
      !this.integrantes.some((i) => i.id !== id && i.ficha === ficha),
      'Esa ficha ya la eligió otra persona',
    );
    this.integrante(id).ficha = ficha;
    this.publicar();
  }

  empezar(id: string): void {
    this.exigirAnfitrion(id);
    exigir(!this.partida, 'La partida ya empezó');
    const conectados = this.integrantes.filter((i) => i.conexiones.size > 0);
    exigir(conectados.length >= MIN_JUGADORES, 'Hacen falta al menos 2 jugadores');
    for (const i of this.integrantes) if (!conectados.includes(i)) this.quitar(i.id);
    this.actualizar(crearPartida(conectados, contexto(), this.config));
  }

  jugarOtra(id: string): void {
    this.exigirAnfitrion(id);
    exigir(this.partida?.fase.tipo === 'terminada', 'La partida todavía no terminó');
    this.partida = null;
    for (const i of [...this.integrantes]) if (i.conexiones.size === 0) this.quitar(i.id);
    this.publicar();
  }

  jugar(id: string, accion: AccionCliente): void {
    this.aplicar({ ...accion, jugador: id } as Accion);
  }

  vista(eventos: Evento[] = []): VistaSala {
    return {
      codigo: this.codigo,
      anfitrion: this.anfitrion()?.id ?? '',
      config: this.config,
      miembros: this.integrantes.map((i) => ({
        id: i.id,
        nombre: i.nombre,
        conectado: i.conexiones.size > 0,
        ficha: i.ficha,
      })),
      partida: this.partida && vistaPublica(this.partida),
      eventos,
      ahora: Date.now(),
    };
  }

  /** Cancela todos los plazos pendientes. */
  detener(): void {
    if (this.reloj) clearTimeout(this.reloj);
    if (this.limpieza) clearTimeout(this.limpieza);
    for (const i of this.integrantes) if (i.baja) clearTimeout(i.baja);
  }

  private conectar(integrante: Integrante, conexion: string): Ingreso {
    integrante.conexiones.add(conexion);
    if (integrante.baja) clearTimeout(integrante.baja);
    integrante.baja = null;
    if (this.limpieza) clearTimeout(this.limpieza);
    this.limpieza = null;
    if (this.enJuego(integrante.id)) this.aplicar({ tipo: 'reconectar', jugador: integrante.id });
    else this.publicar();
    return { codigo: this.codigo, jugador: integrante.id, token: integrante.token };
  }

  private fichaLibre(): number {
    let ficha = 0;
    while (this.integrantes.some((i) => i.ficha === ficha)) ficha++;
    return ficha;
  }

  /** El primero que siga conectado, por orden de llegada. */
  private anfitrion(): Integrante | undefined {
    return this.integrantes.find((i) => i.conexiones.size > 0) ?? this.integrantes[0];
  }

  private exigirAnfitrion(id: string): void {
    exigir(this.anfitrion()?.id === id, 'Eso lo decide quien organiza la sala');
  }

  private integrante(id: string): Integrante {
    const integrante = this.integrantes.find((i) => i.id === id);
    exigir(integrante, 'Ya no estás en la sala');
    return integrante;
  }

  private quitar(id: string): void {
    const integrante = this.integrantes.find((i) => i.id === id);
    if (integrante?.baja) clearTimeout(integrante.baja);
    this.integrantes = this.integrantes.filter((i) => i.id !== id);
    this.revisarVacia();
  }

  private enJuego(id: string): boolean {
    if (!this.partida || this.partida.fase.tipo === 'terminada') return false;
    return this.partida.jugadores.some((j) => j.id === id && !j.quebrado);
  }

  private aplicar(accion: Accion): void {
    exigir(this.partida, 'La partida todavía no empezó');
    this.actualizar(aplicar(this.partida, accion, contexto()));
  }

  private actualizar({ estado, eventos }: Resultado): void {
    this.partida = estado;
    this.programarReloj();
    this.publicar(eventos);
  }

  private programarReloj(): void {
    if (this.reloj) clearTimeout(this.reloj);
    this.reloj = null;
    const vence = this.partida && proximoVencimiento(this.partida);
    if (vence === null) return;
    // Node puede adelantar un temporizador 1 ms; en ese caso se vuelve a programar.
    this.reloj = setTimeout(
      () => {
        // Un error en una sala no debe cortar las partidas de las demás.
        try {
          this.aplicar({ tipo: 'reloj' });
        } catch (error) {
          console.error(`Falló el reloj de la sala ${this.codigo}`, error);
        }
      },
      Math.max(1, vence - Date.now()),
    );
  }

  private publicar(eventos: Evento[] = []): void {
    this.avisos.publicar(this.vista(eventos));
  }

  private revisarVacia(): void {
    if (this.integrantes.length === 0) {
      this.detener();
      this.avisos.cerrar();
    } else if (!this.limpieza && this.integrantes.every((i) => i.conexiones.size === 0)) {
      this.limpieza = setTimeout(() => {
        this.detener();
        this.avisos.cerrar();
      }, ESPERA_SALA_VACIA);
    }
  }
}

function exigir(condicion: unknown, mensaje: string): asserts condicion {
  if (!condicion) throw new ErrorRegla(mensaje);
}
