import { CARTAS, type Casilla, enTurno, situacion, TABLERO, tituloDe } from '@malo-bank/shared';
import { useEffect, useRef, useState } from 'react';
import type { Suceso } from './conexion';
import { usePartida } from './contexto';
import { IdaCarcel, useIdaCarcel } from './IdaCarcel';
import { COLORES, Construido, Dado, Ficha, Icono, Nanduti } from './piezas';
import { miles, NOMBRE_MAZO, nombreCorto, textoEfecto } from './textos';

type Lado = 'arriba' | 'derecha' | 'abajo' | 'izquierda';

/** La Salida va arriba a la izquierda y se avanza como las agujas del reloj. */
function lugar(posicion: number): { fila: number; columna: number; lado: Lado } {
  if (posicion <= 10) return { fila: 1, columna: posicion + 1, lado: 'arriba' };
  if (posicion <= 20) return { fila: posicion - 9, columna: 11, lado: 'derecha' };
  if (posicion <= 30) return { fila: 11, columna: 31 - posicion, lado: 'abajo' };
  return { fila: 41 - posicion, columna: 1, lado: 'izquierda' };
}

/** Centro de una fila o columna, en porcentaje: las esquinas miden 1,5. */
const centro = (n: number): number =>
  ((n === 1 ? 0.75 : n === 11 ? 11.25 : n) / 12) * 100;

const HACIA_CENTRO: Record<Lado, string> = {
  arriba: 'flex-col-reverse',
  abajo: 'flex-col',
  derecha: 'flex-row',
  izquierda: 'flex-row-reverse',
};

type Esquina = Exclude<Casilla['tipo'], 'titulo' | 'carta' | 'impuesto'>;

const ESQUINAS: Record<Esquina, { texto: string; clase: string }> = {
  salida: { texto: 'Salida', clase: 'bg-menta text-bosque-hondo' },
  carcel: { texto: 'Cárcel', clase: 'bg-[#cddad5]' },
  estacionamiento: { texto: 'Estacionamiento gratuito', clase: 'bg-celeste' },
  vayaCarcel: { texto: 'Vaya a la Cárcel', clase: 'bg-bosque text-white' },
};

function CasillaTablero({ posicion }: { posicion: number }) {
  const { e, indice, nombre, verTitulo } = usePartida();
  const casilla = TABLERO[posicion]!;
  const { fila, columna, lado } = lugar(posicion);
  const sitio = { gridRow: fila, gridColumn: columna };

  if (casilla.tipo !== 'titulo' && casilla.tipo !== 'carta' && casilla.tipo !== 'impuesto') {
    const esquina = ESQUINAS[casilla.tipo];
    return (
      <div style={sitio} className={`casilla flex flex-col items-center justify-center gap-[.5cqw] overflow-hidden rounded-[.7cqw] text-center ${esquina.clase}`}>
        <Icono de={casilla.tipo} className="w-[5cqw]" />
        <span className="detalle font-rotulo text-[1.45cqw]">{esquina.texto}</span>
      </div>
    );
  }

  if (casilla.tipo !== 'titulo') {
    const caja = casilla.tipo === 'carta' && casilla.mazo === 'caja';
    const clase = casilla.tipo === 'impuesto' ? 'bg-[#f3dcd9] text-alerta' : caja ? 'bg-[#cdeadb] text-[#14603a]' : 'bg-[#cfe3f7] text-[#174a80]';
    return (
      <div style={sitio} className={`casilla flex flex-col items-center justify-center gap-[.4cqw] overflow-hidden rounded-[.4cqw] text-center font-bold ${clase}`}>
        <Icono de={casilla.tipo === 'impuesto' ? 'impuesto' : casilla.mazo} />
        <span className="detalle flex-col">
          {casilla.tipo === 'carta' ? NOMBRE_MAZO[casilla.mazo] : casilla.nombre}
          {casilla.tipo === 'impuesto' && <span className="font-semibold">{miles(casilla.monto)}</span>}
        </span>
      </div>
    );
  }

  const t = tituloDe(casilla.titulo);
  const { dueno, hipotecado, nivel } = situacion(e, t.numero);
  const color = dueno ? COLORES[indice(dueno)] : undefined;
  const acostada = lado === 'derecha' || lado === 'izquierda';
  return (
    <button
      style={{ ...sitio, background: color && `color-mix(in srgb, ${color} 16%, white)` }}
      onClick={() => verTitulo(t.numero)}
      aria-label={`${t.nombre}${dueno ? `, de ${nombre(dueno)}` : ''}${hipotecado ? ', hipotecada' : ''}`}
      className={`casilla flex items-stretch overflow-hidden rounded-[.4cqw] bg-papel text-center ${HACIA_CENTRO[lado]}`}
    >
      {t.tipo === 'terreno' && (
        <span
          className={`flex shrink-0 items-center justify-center ${acostada ? 'w-[26%]' : 'h-[24%]'}`}
          style={{ background: `var(--color-${t.grupo})` }}
        >
          <Construido nivel={nivel} className={acostada ? 'h-[1.4cqw] flex-wrap' : 'h-[58%]'} />
        </span>
      )}
      <span className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-[.35cqw] px-[.2cqw] ${hipotecado ? 'opacity-45' : ''}`}>
        {t.tipo !== 'terreno' && <Icono de={`t${t.numero}`} className={`text-bosque ${acostada ? 'w-[2.6cqw]' : 'w-[3.2cqw]'}`} />}
        <span className="detalle flex-col items-center gap-[.25cqw]">
          <span className="font-bold">{nombreCorto(t.numero)}</span>
          <span>{hipotecado ? 'Hipotecada' : miles(t.precio)}</span>
        </span>
      </span>
      {color && <span className={`shrink-0 ${acostada ? 'w-[.9cqw]' : 'h-[.9cqw]'}`} style={{ background: color }} />}
    </button>
  );
}

/** Posición que se muestra de cada ficha: camina casilla por casilla hasta la real. */
function usePosiciones(): Map<string, number> {
  const { e } = usePartida();
  const [vistas, setVistas] = useState(() => new Map(e.jugadores.map((j) => [j.id, j.posicion])));
  const jugadores = useRef(e.jugadores);
  jugadores.current = e.jugadores;
  const pendientes = e.jugadores.some((j) => vistas.get(j.id) !== j.posicion);
  useEffect(() => {
    if (!pendientes) return;
    const t = setInterval(() => {
      setVistas(
        (antes) =>
          new Map(
            jugadores.current.map((j) => {
              const actual = antes.get(j.id) ?? j.posicion;
              const faltan = (j.posicion - actual + TABLERO.length) % TABLERO.length;
              // Los traslados largos (cartas, Cárcel) van directo.
              const siguiente = faltan > 12 || j.preso ? j.posicion : actual + Math.min(1, faltan);
              return [j.id, siguiente % TABLERO.length];
            }),
          ),
      );
    }, 170);
    return () => clearInterval(t);
  }, [pendientes]);
  return vistas;
}

/** Cuánto se corre la ficha hacia el centro para no tapar el nombre de la casilla. */
const ADENTRO: Record<Lado, [number, number]> = {
  arriba: [0, 7.4],
  abajo: [0, -7.4],
  derecha: [-7.4, 0],
  izquierda: [7.4, 0],
};

function Fichas() {
  const { e } = usePartida();
  const posiciones = usePosiciones();
  const activos = e.jugadores.map((j, i) => ({ ...j, i })).filter((j) => !j.quebrado);
  return activos.map((j) => {
    const posicion = posiciones.get(j.id) ?? j.posicion;
    const juntas = activos.filter((x) => (posiciones.get(x.id) ?? x.posicion) === posicion);
    const n = juntas.findIndex((x) => x.id === j.id);
    // Varias fichas en la misma casilla se reparten en dos columnas.
    const dx = juntas.length === 1 ? 0 : n % 2 === 0 ? -1.7 : 1.7;
    const dy = juntas.length <= 2 ? 0 : (Math.floor(n / 2) - (Math.ceil(juntas.length / 2) - 1) / 2) * 2.7;
    const { fila, columna, lado } = lugar(posicion);
    const [adentroX, adentroY] = posicion % 10 === 0 ? [0, 0] : ADENTRO[lado];
    const suTurno = enTurno(e).id === j.id;
    return (
      <span
        key={j.id}
        className={`ficha pointer-events-none absolute w-[4.2cqw] -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_.3cqw_.3cqw_rgb(0_0_0/.45)] ${suTurno ? 'z-20' : 'z-10'}`}
        style={{ left: `calc(${centro(columna)}% + ${dx + adentroX}cqw)`, top: `calc(${centro(fila)}% + ${dy + adentroY}cqw)` }}
      >
        <Ficha indice={j.i} className="w-full" />
      </span>
    );
  });
}

/** La última carta que salió, hasta que alguien vuelva a tirar. */
function ultimaCarta(historia: Suceso[]) {
  for (let i = historia.length - 1; i >= 0; i--) {
    const { id, evento } = historia[i]!;
    if (evento.tipo === 'dados') return null;
    if (evento.tipo === 'carta') return { ...evento, id };
  }
  return null;
}

export function Tablero({ historia }: { historia: Suceso[] }) {
  const { e, nombre } = usePartida();
  const carta = ultimaCarta(historia);
  const ida = useIdaCarcel(historia);
  // Con cada tirada cambia la clave y el dado vuelve a rodar.
  const tirada = historia.filter((s) => s.evento.tipo === 'dados').at(-1)?.id;

  return (
    <div className="tablero relative w-full rounded-[1.2%] bg-bosque-hondo">
      <div className="casillas">
        <div className="relative overflow-hidden rounded-[.6cqw] bg-bosque" style={{ gridArea: '2 / 2 / 11 / 11' }}>
          <Nanduti className="text-menta absolute inset-[-7%] size-[114%]" />
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-[1.8cqw]">
            {carta ? (
              <article key={carta.id} className="carta flex w-[44cqw] flex-col gap-[1cqw] rounded-[1.4cqw] bg-papel p-[2.4cqw] text-center shadow-[0_1cqw_0_var(--color-menta)]">
                <h3 className={`font-rotulo text-[2.6cqw] ${carta.mazo === 'caja' ? 'text-[#14603a]' : 'text-[#174a80]'}`}>{NOMBRE_MAZO[carta.mazo]}</h3>
                <p className="text-[2.5cqw] leading-tight">{CARTAS[carta.mazo][carta.carta]!.texto}</p>
                <p className="text-[2.5cqw] leading-tight font-bold">{textoEfecto(CARTAS[carta.mazo][carta.carta]!.efecto)}</p>
                <p className="text-[1.8cqw] text-gris">La sacó {nombre(carta.jugador)}</p>
              </article>
            ) : (
              <>
                <p className="font-rotulo text-center text-[7.4cqw] leading-[.86] text-white drop-shadow-[0_.6cqw_0_#0f9a60]">
                  Malo
                  <br />
                  Bank
                </p>
                {e.dados && (
                  <div key={tirada} className="flex gap-[1.4cqw]">
                    <Dado cara={e.dados[0]} />
                    <Dado cara={e.dados[1]} />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
        {TABLERO.map((_, i) => (
          <CasillaTablero key={i} posicion={i} />
        ))}
      </div>
      <div className="pointer-events-none absolute inset-[.6cqw]">
        <Fichas />
      </div>
      {ida.visible && <IdaCarcel key={ida.visible.id} jugador={ida.visible.jugador} cerrar={ida.cerrar} />}
    </div>
  );
}
