import type {
  AccionCliente,
  ClienteAServidor,
  Config,
  Evento,
  Ingreso,
  Respuesta,
  ServidorACliente,
  VistaSala,
} from '@malo-bank/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';

type Conexion = Socket<ServidorACliente, ClienteAServidor>;

/**
 * El lugar en la sala se guarda por pestaña, así dos pestañas pueden ser dos jugadores.
 * Una copia queda en el navegador para poder volver si se cerró la pestaña.
 */
const CLAVE = 'malo-bank:lugar';

function leer(guardado: Storage): Ingreso | null {
  try {
    return JSON.parse(guardado.getItem(CLAVE) ?? 'null') as Ingreso | null;
  } catch {
    return null;
  }
}

function guardar(ingreso: Ingreso | null): void {
  try {
    if (ingreso) {
      sessionStorage.setItem(CLAVE, JSON.stringify(ingreso));
      localStorage.setItem(CLAVE, JSON.stringify(ingreso));
    } else {
      const propio = leer(sessionStorage);
      sessionStorage.removeItem(CLAVE);
      if (leer(localStorage)?.token === propio?.token) localStorage.removeItem(CLAVE);
    }
  } catch {
    // Sin almacenamiento se puede jugar igual; solo no se podrá volver al recargar.
  }
}

export interface Suceso {
  id: number;
  evento: Evento;
}

export interface Mesa {
  sala: VistaSala | null;
  yo: string | null;
  conectado: boolean;
  error: string | null;
  historia: Suceso[];
  /** Partida anterior de este navegador, si sigue existiendo un lugar guardado. */
  pendiente: Ingreso | null;
  /** Diferencia entre el reloj del servidor y el de este equipo. */
  desfase: number;
  crear: (nombre: string, config: Config) => Promise<void>;
  entrar: (codigo: string, nombre: string) => Promise<void>;
  volver: (ingreso: Ingreso) => Promise<void>;
  salir: () => Promise<void>;
  configurar: (config: Config) => Promise<void>;
  elegirFicha: (ficha: number) => Promise<void>;
  empezar: () => Promise<void>;
  jugarOtra: () => Promise<void>;
  jugar: (accion: AccionCliente) => Promise<boolean>;
}

const SIN_RESPUESTA = 'El servidor no responde. Revisá tu conexión.';

export function useMesa(): Mesa {
  const [socket] = useState<Conexion>(() => io({ autoConnect: false }));
  const [sala, setSala] = useState<VistaSala | null>(null);
  const [yo, setYo] = useState<string | null>(null);
  const [conectado, setConectado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [historia, setHistoria] = useState<Suceso[]>([]);
  const [desfase, setDesfase] = useState(0);
  const [pendiente, setPendiente] = useState(() => leer(localStorage));
  const proximo = useRef(0);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(null), 4_000);
    return () => clearTimeout(t);
  }, [error]);

  const ingresar = useCallback(
    async (pedido: Promise<Respuesta<Ingreso>>): Promise<boolean> => {
      const r = await pedido.catch(() => ({ ok: false, error: SIN_RESPUESTA }) as const);
      if (!r.ok) {
        setError(r.error);
        return false;
      }
      guardar(r.datos);
      setYo(r.datos.jugador);
      setPendiente(null);
      return true;
    },
    [],
  );

  const volver = useCallback(
    async ({ codigo, token }: Ingreso) => {
      const pedido = socket.timeout(5_000).emitWithAck('volverASala', { codigo, token });
      const r = await pedido.catch(() => null);
      if (r?.ok) {
        await ingresar(Promise.resolve(r));
      } else if (r) {
        // El lugar ya no existe: no tiene sentido volver a ofrecerlo.
        guardar(null);
        localStorage.removeItem(CLAVE);
        setPendiente(null);
        setSala(null);
        setYo(null);
        setError(r.error);
      } else {
        setError(SIN_RESPUESTA);
      }
    },
    [socket, ingresar],
  );

  useEffect(() => {
    socket.on('connect', () => {
      setConectado(true);
      const propio = leer(sessionStorage);
      if (propio) void volver(propio);
    });
    socket.on('disconnect', () => setConectado(false));
    socket.on('sala', (vista) => {
      setSala(vista);
      setDesfase(vista.ahora - Date.now());
      if (!vista.partida) setHistoria([]);
      else if (vista.eventos.length > 0) {
        const nuevos = vista.eventos.map((evento) => ({ id: proximo.current++, evento }));
        setHistoria((h) => [...h, ...nuevos].slice(-200));
      }
    });
    socket.connect();
    return () => {
      socket.off();
      socket.disconnect();
    };
  }, [socket, volver]);

  const pedir = async (pedido: Promise<Respuesta>): Promise<boolean> => {
    const r = await pedido.catch(() => ({ ok: false, error: SIN_RESPUESTA }) as const);
    if (!r.ok) setError(r.error);
    return r.ok;
  };
  const s = socket.timeout(5_000);

  return {
    sala,
    yo,
    conectado,
    error,
    historia,
    pendiente,
    desfase,
    crear: async (nombre, config) => {
      await ingresar(s.emitWithAck('crearSala', { nombre, config }));
    },
    entrar: async (codigo, nombre) => {
      await ingresar(s.emitWithAck('entrarSala', { codigo, nombre }));
    },
    volver,
    salir: async () => {
      await pedir(s.emitWithAck('salirDeSala'));
      // Con la partida en curso se conserva el lugar para poder volver.
      const enCurso = sala?.partida && sala.partida.fase.tipo !== 'terminada';
      const lugar = leer(sessionStorage);
      if (enCurso) sessionStorage.removeItem(CLAVE);
      else guardar(null);
      setPendiente(enCurso ? lugar : null);
      setSala(null);
      setYo(null);
    },
    configurar: async (config) => void (await pedir(s.emitWithAck('cambiarConfig', config))),
    elegirFicha: async (ficha) => void (await pedir(s.emitWithAck('elegirFicha', ficha))),
    empezar: async () => void (await pedir(s.emitWithAck('empezar'))),
    jugarOtra: async () => void (await pedir(s.emitWithAck('jugarOtra'))),
    jugar: (accion) => pedir(s.emitWithAck('jugar', accion)),
  };
}
