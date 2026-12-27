import { type Carta, CARTAS, type Casilla, enTurno, type Mazo, situacion, TABLERO, tituloDe } from '@malo-bank/shared';
import { useEffect, useRef, useState } from 'react';
import type { Suceso } from './conexion';
import { usePartida } from './contexto';
import { Dados, DURACION_DADOS } from './Dados';
import { IdaCarcel, useIdaCarcel } from './IdaCarcel';
import estafa from './imagenes/estafa.webp';
import { COLORES, Construido, Icono, Nanduti, Personaje } from './piezas';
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
function usePosiciones(esperar: boolean): Map<string, number> {
  const { e } = usePartida();
  const [vistas, setVistas] = useState(() => new Map(e.jugadores.map((j) => [j.id, j.posicion])));
  const jugadores = useRef(e.jugadores);
  jugadores.current = e.jugadores;
  const pendientes = e.jugadores.some((j) => vistas.get(j.id) !== j.posicion);
  useEffect(() => {
    if (!pendientes || esperar) return;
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
  }, [pendientes, esperar]);
  return vistas;
}

/** Cuánto se corre la ficha hacia el centro para no tapar el nombre de la casilla. */
const ADENTRO: Record<Lado, [number, number]> = {
  arriba: [0, 9.4],
  abajo: [0, -9.4],
  derecha: [-8, 0],
  izquierda: [8, 0],
};

function Fichas({ rodando }: { rodando: boolean }) {
  const { e, indice } = usePartida();
  // Primero se ven los dados y recién después caminan.
  const posiciones = usePosiciones(rodando);
  const activos = e.jugadores.filter((j) => !j.quebrado);
  return activos.map((j) => {
    const posicion = posiciones.get(j.id) ?? j.posicion;
    const juntas = activos.filter((x) => (posiciones.get(x.id) ?? x.posicion) === posicion);
    const n = juntas.findIndex((x) => x.id === j.id);
    // Hasta dos fichas van una al lado de la otra; si son más, se achican y van en filas de tres.
    const muchas = juntas.length > 2;
    const enFila = muchas ? 3 : juntas.length;
    const filas = Math.ceil(juntas.length / enFila);
    const deEstaFila = Math.min(enFila, juntas.length - Math.floor(n / enFila) * enFila);
    const dx = ((n % enFila) - (deEstaFila - 1) / 2) * (muchas ? 3.9 : 4.6);
    const dy = (Math.floor(n / enFila) - (filas - 1) / 2) * 4.6;
    const { fila, columna, lado } = lugar(posicion);
    const [haciaX, adentroY] = posicion % 10 === 0 ? [0, 0] : ADENTRO[lado];
    const adentroX = muchas ? haciaX * 1.45 : haciaX;
    const suTurno = e.fase.tipo !== 'terminada' && enTurno(e).id === j.id;
    const camina = !rodando && posicion !== j.posicion;
    return (
      <span
        key={j.id}
        className={`ficha pointer-events-none absolute ${muchas ? 'w-[3.7cqw] @max-[560px]:w-[4.3cqw]' : 'w-[5.2cqw] @max-[560px]:w-[6.6cqw]'} -translate-x-1/2 -translate-y-1/2 ${suTurno ? 'z-20' : 'z-10'}`}
        style={{ left: `calc(${centro(columna)}% + ${dx + adentroX}cqw)`, top: `calc(${centro(fila)}% + ${dy + adentroY}cqw)` }}
      >
        <Personaje indice={indice(j.id)} gesto={camina ? 'camina' : suTurno ? 'salta' : 'respira'} className="w-full" />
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

const IMAGENES: Record<NonNullable<Carta['imagen']>, string> = { estafa };

function CartaSacada({ mazo, carta, jugador }: { mazo: Mazo; carta: Carta; jugador: string }) {
  return (
    <article className="carta flex w-[46cqw] flex-col overflow-hidden rounded-[1.4cqw] bg-papel text-center text-[2.5cqw] leading-tight shadow-[0_1cqw_0_var(--color-menta)] @max-[560px]:w-[68cqw] @max-[560px]:text-[3.9cqw]">
      {carta.imagen && <img src={IMAGENES[carta.imagen]} alt="" className="aspect-[8/5] w-full object-cover object-[50%_17%]" />}
      <div className="flex flex-col gap-[1cqw] p-[2.2cqw]">
        <h3 className={`font-rotulo ${mazo === 'caja' ? 'text-[#14603a]' : 'text-[#174a80]'}`}>{NOMBRE_MAZO[mazo]}</h3>
        <p>{carta.texto}</p>
        <p className="font-bold">{textoEfecto(carta.efecto)}</p>
        <p className="text-[.75em] text-gris">La sacó {jugador}</p>
      </div>
    </article>
  );
}

/** Si los dados de la última tirada todavía están rodando. */
function useRodando(tirada: number | undefined): boolean {
  const [quieta, setQuieta] = useState(tirada);
  useEffect(() => {
    const sinAnimar = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = setTimeout(() => setQuieta(tirada), sinAnimar ? 0 : DURACION_DADOS);
    return () => clearTimeout(t);
  }, [tirada]);
  return tirada !== quieta;
}

export function Tablero({ historia }: { historia: Suceso[] }) {
  const { e, nombre } = usePartida();
  const ida = useIdaCarcel(historia);
  // Con cada tirada cambia la clave y el dado vuelve a rodar.
  const tirada = historia.filter((s) => s.evento.tipo === 'dados').at(-1)?.id;
  const rodando = useRodando(tirada);
  const carta = rodando ? null : ultimaCarta(historia);

  return (
    <div className="tablero relative w-full rounded-[1.2%] bg-bosque-hondo">
      <div className="casillas">
        <div className="relative overflow-hidden rounded-[.6cqw] bg-bosque" style={{ gridArea: '2 / 2 / 11 / 11' }}>
          <Nanduti className="absolute inset-[-7%] size-[114%] text-menta opacity-65" />
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-[1.8cqw]">
            {carta ? (
              <CartaSacada key={carta.id} mazo={carta.mazo} carta={CARTAS[carta.mazo][carta.carta]!} jugador={nombre(carta.jugador)} />
            ) : (
              <>
                <p className="font-rotulo text-center text-[7.4cqw] leading-[.86] text-white drop-shadow-[0_.6cqw_0_#0f9a60]">
                  Malo
                  <br />
                  Bank
                </p>
                {e.dados && (
                  <div key={tirada} className="relative mt-[1cqw]">
                    <Dados caras={e.dados} />
                    {e.dados[0] === e.dados[1] && (
                      <p className="doble font-rotulo absolute top-full left-1/2 mt-[1.6cqw] rounded-full bg-sol px-[2cqw] py-[.3cqw] text-[3.2cqw] whitespace-nowrap text-tinta">
                        ¡Doble!
                      </p>
                    )}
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
        <Fichas rodando={rodando} />
      </div>
      {ida.visible && <IdaCarcel key={ida.visible.id} jugador={ida.visible.jugador} cerrar={ida.cerrar} />}
    </div>
  );
}
