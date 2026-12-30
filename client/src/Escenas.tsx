import { type EstadoPublico, HOTEL, titulosDe } from '@malo-bank/shared';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import type { Suceso } from './conexion';
import { usePartida } from './contexto';
import { Ganador } from './Ganador';
import { HotelNuevo } from './HotelNuevo';
import { IdaCarcel } from './IdaCarcel';
import { Peligro } from './Peligro';
import { Quiebra } from './Quiebra';

type Escena = { id: number } & (
  | { tipo: 'carcel'; jugador: string }
  | { tipo: 'hotel'; jugador: string; titulos: number[] }
  | { tipo: 'quiebra'; jugador: string; acreedor: string | null; titulos: number[] }
  | { tipo: 'ganador'; ganadores: string[] }
);

/** Lo que queda a la vista cada escena, en milisegundos. */
const DURACION: Record<Escena['tipo'], number> = { carcel: 4_200, hotel: 3_800, quiebra: 5_000, ganador: 10_000 };
/** Si mientras tanto alguien ya tiró los dados, la escena se va antes para no taparlos. */
const APURADA = 2_200;
/** Lo que tarda en irse. Es lo mismo que dura `escena-irse` en escenas.css. */
const SALIDA = 250;

/** Las escenas que corresponden a los sucesos nuevos. `antes` es el estado previo: ahí están los bienes de quien quebró. */
function escenasDe(nuevos: Suceso[], antes: EstadoPublico): Escena[] {
  const escenas: Escena[] = [];
  for (const { id, evento } of nuevos) {
    const ultima = escenas.at(-1);
    if (evento.tipo === 'preso') {
      escenas.push({ id, tipo: 'carcel', jugador: evento.jugador });
    } else if (evento.tipo === 'construccion' && evento.nivel === HOTEL) {
      // Los hoteles que alguien compra juntos entran en una sola escena.
      if (ultima?.tipo === 'hotel' && ultima.jugador === evento.jugador) ultima.titulos.push(evento.titulo);
      else escenas.push({ id, tipo: 'hotel', jugador: evento.jugador, titulos: [evento.titulo] });
    } else if (evento.tipo === 'quiebra') {
      const titulos = titulosDe(antes, evento.jugador).map((t) => t.numero);
      escenas.push({ id, tipo: 'quiebra', jugador: evento.jugador, acreedor: evento.acreedor, titulos });
    } else if (evento.tipo === 'fin') {
      escenas.push({ id, tipo: 'ganador', ganadores: evento.ganadores });
    }
  }
  return escenas;
}

function dibujo(escena: Escena): ReactNode {
  switch (escena.tipo) {
    case 'carcel':
      return <IdaCarcel jugador={escena.jugador} />;
    case 'hotel':
      return <HotelNuevo jugador={escena.jugador} titulos={escena.titulos} />;
    case 'quiebra':
      return <Quiebra jugador={escena.jugador} acreedor={escena.acreedor} titulos={escena.titulos} />;
    case 'ganador':
      return <Ganador ganadores={escena.ganadores} />;
  }
}

/** Ocupa solo el tablero, así los botones del costado se pueden seguir usando. Se cierra sola o tocándola. */
function Marco({ duracion, terminar, children }: { duracion: number; terminar: () => void; children: ReactNode }) {
  const { actual } = usePartida();
  const [empezo] = useState(() => Date.now());
  const [seVa, setSeVa] = useState(false);
  const total = actual ? Math.min(APURADA, duracion) : duracion;

  useEffect(() => {
    const t = setTimeout(() => setSeVa(true), total - (Date.now() - empezo));
    return () => clearTimeout(t);
  }, [total, empezo]);
  useEffect(() => {
    if (!seVa) return;
    const t = setTimeout(terminar, SALIDA);
    return () => clearTimeout(t);
  }, [seVa, terminar]);

  return (
    <div
      className={`escena ${seVa ? 'se-va' : ''} absolute inset-0 z-30 cursor-pointer overflow-hidden rounded-[1.2%]`}
      onClick={() => setSeVa(true)}
      aria-hidden
    >
      <svg viewBox="0 0 400 400" className="size-full">
        {children}
      </svg>
    </div>
  );
}

/** Lo que se muestra encima del tablero en los momentos fuertes. Si coinciden varias escenas, van de a una. */
export function Escenas({ historia, alTapar }: { historia: Suceso[]; alTapar: (tapado: boolean) => void }) {
  const { e } = usePartida();
  const [cola, setCola] = useState<Escena[]>([]);
  // Al entrar a una partida empezada no se repite lo viejo.
  const visto = useRef(historia.at(-1)?.id ?? -1);
  const antes = useRef(e);

  useEffect(() => {
    const nuevas = escenasDe(historia.filter((s) => s.id > visto.current), antes.current);
    visto.current = historia.at(-1)?.id ?? visto.current;
    antes.current = e;
    if (nuevas.length > 0) setCola((c) => [...c, ...nuevas]);
  }, [historia, e]);

  const terminar = useCallback(() => setCola((c) => c.slice(1)), []);
  const escena = cola[0];
  const tapa = escena !== undefined;
  useEffect(() => alTapar(tapa), [tapa, alTapar]);
  return (
    <>
      <Peligro historia={historia} />
      {escena && (
        <Marco key={escena.id} duracion={DURACION[escena.tipo]} terminar={terminar}>
          {dibujo(escena)}
        </Marco>
      )}
    </>
  );
}
