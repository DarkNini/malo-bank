import { CARTAS, enTurno, type EstadoPublico, jugadorDe, TABLERO, tituloDe } from '@malo-bank/shared';
import { type ReactNode, useState } from 'react';
import type { Suceso } from './conexion';
import { usePartida } from './contexto';
import { Ficha } from './piezas';
import { nombreCasilla, NOMBRE_MAZO } from './textos';

/** La cara de alguien y, en dos renglones, qué está haciendo. Mide siempre lo mismo. */
export function Renglon({ de, titulo, children }: { de: string; titulo: string; children: ReactNode }) {
  const { indice } = usePartida();
  return (
    <div className="flex items-center gap-3" role="status">
      <Ficha indice={indice(de)} className="size-12" />
      <div className="min-w-0 flex-1 leading-tight">
        <h2 className="truncate font-rotulo text-xl leading-tight">{titulo}</h2>
        <p className="truncate">{children}</p>
      </div>
    </div>
  );
}

function rumbo(posicion: number): string {
  const casilla = TABLERO[posicion]!;
  switch (casilla.tipo) {
    case 'carcel':
      return 'de visita a la Cárcel';
    case 'vayaCarcel':
      return 'derecho a la Cárcel';
    case 'impuesto':
      return 'a pagar impuestos';
    default:
      return `camino a ${nombreCasilla(posicion)}`;
  }
}

/** Lo que se está viendo en el tablero (con el suceso como `key`). Los dados se cuentan recién cuando dejaron de rodar. */
export function EnCurso({ suceso: { evento }, historia }: { suceso: Suceso; historia: Suceso[] }) {
  const { e, yo, nombre, desfase } = usePartida();
  // Si el plazo ya había vencido cuando salió la tirada, no la hizo la persona.
  const [vencido] = useState(() => e.turnoVence <= Date.now() + desfase);
  if (evento.tipo !== 'dados' && evento.tipo !== 'carta' && evento.tipo !== 'movimiento') return null;
  const { jugador } = evento;
  const mio = jugador === yo;
  const quien = nombre(jugador);

  if (evento.tipo === 'dados') {
    const detalle = () => {
      if (vencido) return mio ? 'Se te acabó el tiempo: tira el juego' : `A ${quien} se le acabó el tiempo`;
      if (jugadorDe(e, jugador).preso) return mio ? 'Con un doble salís de la Cárcel' : `${quien} busca un doble para salir`;
      if (e.dobles === 2) return mio ? 'Ojo: con otro doble vas a la Cárcel' : `${quien}: otro doble y a la Cárcel`;
      return mio ? '¡Suerte!' : `Tira ${quien}`;
    };
    return <Renglon de={jugador} titulo="Ruedan los dados…">{detalle()}</Renglon>;
  }
  if (evento.tipo === 'carta') {
    return (
      <Renglon de={jugador} titulo={mio ? 'Leé tu carta…' : 'Lee su carta…'}>
        {mio ? 'Sacaste' : `${quien} sacó`} {NOMBRE_MAZO[evento.mazo]}
      </Renglon>
    );
  }
  // Camina por los dados o porque lo manda una carta.
  const causa = historia.findLast((s) => s.evento.tipo === 'dados' || s.evento.tipo === 'carta')?.evento;
  const titulo =
    causa?.tipo === 'dados'
      ? `${mio ? 'Sacaste' : 'Sacó'} ${causa.dados[0]} y ${causa.dados[1]}`
      : causa?.tipo === 'carta' && CARTAS[causa.mazo][causa.carta]!.efecto.tipo === 'retroceder'
        ? '¡Marcha atrás!'
        : '¡La carta manda!';
  return (
    <Renglon de={jugador} titulo={titulo}>
      {mio ? 'Vas' : `${quien} va`} {rumbo(evento.posicion)}…
    </Renglon>
  );
}

/** Mientras juega otra persona: quién y qué está por decidir. */
export function JuegaOtro() {
  const { e, mio, nombre } = usePartida();
  const { id, preso, intentosCarcel } = enTurno(e);
  return (
    <Renglon de={id} titulo={`Juega ${nombre(id)}`}>
      {mio.quebrado ? 'Quedaste fuera, pero podés seguir mirando' : queDecide(e, preso ? intentosCarcel + 1 : 0)}
    </Renglon>
  );
}

function queDecide({ fase, dobles }: EstadoPublico, intento: number): string {
  switch (fase.tipo) {
    case 'tirar':
      return intento > 0 ? `En la Cárcel, intento ${intento} de 3` : dobles > 0 ? 'Sacó doble: tira otra vez' : 'Le toca tirar los dados';
    case 'comprar':
      return `Piensa si compra ${tituloDe(fase.titulo).nombre}`;
    case 'elegirCarta':
      return 'Piensa si se arriesga con otra carta';
    default:
      return 'Está por terminar su turno';
  }
}
