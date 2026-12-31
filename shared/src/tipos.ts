export type Grupo =
  | 'marron'
  | 'azulOscuro'
  | 'amarillo'
  | 'verde'
  | 'naranja'
  | 'rojo'
  | 'celeste'
  | 'violeta';

export interface Terreno {
  tipo: 'terreno';
  numero: number;
  nombre: string;
  grupo: Grupo;
  precio: number;
  alquileres: readonly [number, number, number, number, number, number];
  costoConstruccion: number;
}
export interface Transporte {
  tipo: 'transporte';
  numero: number;
  nombre: string;
  precio: number;
}
export interface Servicio {
  tipo: 'servicio';
  numero: number;
  nombre: string;
  precio: number;
}
export type Titulo = Terreno | Transporte | Servicio;

export type Mazo = 'caja' | 'cuenta';

export type Casilla =
  | { tipo: 'salida' }
  | { tipo: 'carcel' }
  | { tipo: 'estacionamiento' }
  | { tipo: 'vayaCarcel' }
  | { tipo: 'titulo'; titulo: number }
  | { tipo: 'carta'; mazo: Mazo }
  | { tipo: 'impuesto'; nombre: string; monto: number };

export type EfectoCarta =
  | { tipo: 'cobrar'; monto: number }
  | { tipo: 'pagar'; monto: number }
  | { tipo: 'cobrarACadaUno'; monto: number }
  | { tipo: 'reparar'; casa: number; hotel: number }
  | { tipo: 'irATitulo'; titulo: number }
  | { tipo: 'irASalida' }
  | { tipo: 'irACarcel' }
  | { tipo: 'retroceder'; casillas: number }
  | { tipo: 'elegir'; monto: number }
  | { tipo: 'libreDeCarcel' };

export interface Carta {
  texto: string;
  efecto: EfectoCarta;
  /** Ilustración que muestra el cliente. */
  imagen?: 'estafa' | 'apostala' | 'bache' | 'santoTomas';
}

export interface Config {
  cobroAlquiler: 'reclamo' | 'automatico';
  limiteMinutos: 30 | 60 | 90 | null;
}

export interface Jugador {
  id: string;
  nombre: string;
  efectivo: number;
  posicion: number;
  preso: boolean;
  /** Tiradas sin doble que lleva en la cárcel. */
  intentosCarcel: number;
  /** Mazo de origen de cada carta "Queda libre de la Cárcel" que tiene. */
  cartasLibre: Mazo[];
  quebrado: boolean;
  desconectadoDesde: number | null;
}

export interface EstadoTitulo {
  dueno: string | null;
  hipotecado: boolean;
  /** 0 a 4 casas; 5 es un hotel. */
  nivel: number;
}

export interface Oferta {
  jugador: string;
  monto: number;
}

export interface PedidoCasas {
  jugador: string;
  /** Un número de título por cada casa pedida, en orden de construcción. */
  titulos: number[];
}

/** Lo que espera el turno en curso. */
export type FaseTurno =
  | { tipo: 'tirar' }
  | { tipo: 'comprar'; titulo: number }
  | { tipo: 'elegirCarta'; monto: number }
  | { tipo: 'fin' }
  /** Con más de un ganador es un empate: terminaron el tiempo con la misma fortuna. */
  | { tipo: 'terminada'; ganadores: string[] };

/** Lo que interrumpe al turno hasta resolverse. Se atiende siempre la última. */
export type Interrupcion =
  | {
      tipo: 'subasta';
      titulo: number;
      cola: number[];
      ronda: number;
      mejor: Oferta | null;
      /** Quienes avisaron que ya no ofertan por este título. */
      fuera: string[];
      vence: number;
    }
  | {
      tipo: 'deuda';
      deudor: string;
      /** `null` es el banco. */
      acreedor: string | null;
      monto: number;
      /** Casillas que avanza el deudor después de pagar (multa del tercer turno preso). */
      avanzarDespues: number | null;
      vence: number;
    }
  | { tipo: 'herencia'; jugador: string; titulos: number[]; vence: number }
  | { tipo: 'avisoCasas'; pedidos: PedidoCasas[]; esperando: string[]; vence: number }
  | {
      tipo: 'subastaCasa';
      pedidos: PedidoCasas[];
      ronda: number;
      mejor: Oferta | null;
      fuera: string[];
      vence: number;
    };

export interface AlquilerPendiente {
  id: number;
  titulo: number;
  dueno: string;
  deudor: string;
  monto: number;
  /** Hasta cuándo no puede tirar otro jugador: el dueño tiene que verlo y reclamarlo. Pasada la hora, sigue vigente hasta que tire otro. */
  vence: number;
}

export interface ParteTrato {
  efectivo: number;
  titulos: number[];
  cartasLibre: number;
}

export interface Trato {
  id: number;
  de: string;
  a: string;
  ofrece: ParteTrato;
  pide: ParteTrato;
}

export interface Estado {
  config: Config;
  /** En orden de turno. */
  jugadores: Jugador[];
  titulos: Record<number, EstadoTitulo>;
  banco: { casas: number; hoteles: number };
  /** Índices en CARTAS; el primero es el de arriba. */
  mazos: Record<Mazo, number[]>;
  turno: number;
  /** Dobles seguidos del jugador en turno. */
  dobles: number;
  dados: [number, number] | null;
  fase: FaseTurno;
  interrupciones: Interrupcion[];
  turnoVence: number;
  /** Tiempo de turno guardado mientras hay una interrupción. */
  turnoRestante: number;
  partidaVence: number | null;
  alquileres: AlquilerPendiente[];
  /** Hasta cuándo calcula el servidor que las pantallas siguen mostrando lo que ya pasó. */
  pantallaHasta: number;
  tratos: Trato[];
  /** Queda en `true` desde que el banco vende el último título. */
  comercioAbierto: boolean;
  proximoId: number;
}

export type Accion =
  | { tipo: 'tirar'; jugador: string }
  | { tipo: 'pagarMulta'; jugador: string }
  | { tipo: 'usarCartaLibre'; jugador: string }
  | { tipo: 'comprar'; jugador: string }
  | { tipo: 'rechazarCompra'; jugador: string }
  | { tipo: 'elegirCarta'; jugador: string; opcion: 'carta' | 'pagar' }
  | { tipo: 'terminarTurno'; jugador: string }
  | { tipo: 'ofertar'; jugador: string; monto: number }
  | { tipo: 'salirDeSubasta'; jugador: string }
  | { tipo: 'reclamarAlquiler'; jugador: string; alquiler: number }
  | { tipo: 'construir'; jugador: string; titulos: number[] }
  | { tipo: 'pedirCasas'; jugador: string; titulos: number[] }
  | { tipo: 'noPedirCasas'; jugador: string }
  | { tipo: 'venderCasa'; jugador: string; titulo: number }
  | { tipo: 'venderGrupo'; jugador: string; grupo: Grupo }
  | { tipo: 'hipotecar'; jugador: string; titulo: number }
  | { tipo: 'levantarHipoteca'; jugador: string; titulo: number }
  | { tipo: 'resolverHerencia'; jugador: string; titulo: number; levantar: boolean }
  | { tipo: 'declararQuiebra'; jugador: string }
  | { tipo: 'proponerTrato'; jugador: string; a: string; ofrece: ParteTrato; pide: ParteTrato }
  | { tipo: 'aceptarTrato'; jugador: string; trato: number }
  | { tipo: 'cancelarTrato'; jugador: string; trato: number }
  | { tipo: 'desconectar'; jugador: string }
  | { tipo: 'reconectar'; jugador: string }
  /** El servidor la envía cuando vence un plazo. */
  | { tipo: 'reloj' };

export type Evento =
  | { tipo: 'dados'; jugador: string; dados: [number, number] }
  | { tipo: 'movimiento'; jugador: string; posicion: number }
  | { tipo: 'salida'; jugador: string }
  | { tipo: 'carta'; jugador: string; mazo: Mazo; carta: number }
  | { tipo: 'preso'; jugador: string }
  | { tipo: 'libre'; jugador: string }
  | { tipo: 'pago'; de: string | null; a: string | null; monto: number; motivo: string }
  | { tipo: 'titulo'; jugador: string; titulo: number; monto: number }
  | { tipo: 'subasta'; titulo: number; ronda: number }
  | { tipo: 'fueraDeSubasta'; jugador: string }
  | { tipo: 'sinOfertas'; titulo: number }
  | { tipo: 'oferta'; jugador: string; monto: number }
  | { tipo: 'alquilerPendiente'; alquiler: AlquilerPendiente }
  | { tipo: 'construccion'; jugador: string; titulo: number; nivel: number }
  | { tipo: 'hipoteca'; jugador: string; titulo: number; hipotecado: boolean }
  | { tipo: 'trato'; trato: Trato }
  | { tipo: 'quiebra'; jugador: string; acreedor: string | null }
  | { tipo: 'turno'; jugador: string }
  | { tipo: 'fin'; ganadores: string[] };

export interface Contexto {
  /** Milisegundos; siempre el reloj del servidor. */
  ahora: number;
  /** Número en [0, 1). El servidor debe usar una fuente que no se pueda predecir. */
  azar: () => number;
}

export class ErrorRegla extends Error {
  override name = 'ErrorRegla';
}
