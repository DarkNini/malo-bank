import { type Casilla, situacion, TABLERO, tituloDe } from '@malo-bank/shared';
import { useMemo } from 'react';
import { Construido } from './Construcciones';
import { usePartida } from './contexto';
import { type Lado, lugar } from './geometria';
import { COLORES, Icono } from './piezas';
import { miles, NOMBRE_MAZO, nombreChico, nombreCorto } from './textos';

const HACIA_CENTRO: Record<Lado, string> = {
  arriba: 'flex-col-reverse',
  abajo: 'flex-col',
  derecha: 'flex-row',
  izquierda: 'flex-row-reverse',
};

type Esquina = Exclude<Casilla['tipo'], 'titulo' | 'carta' | 'impuesto'>;

const ESQUINAS: Record<Esquina, { texto: string; chico: string; clase: string }> = {
  salida: { texto: 'Salida', chico: 'Salida', clase: 'bg-menta text-bosque-hondo' },
  carcel: { texto: 'Cárcel', chico: 'Cárcel', clase: 'bg-[#cddad5]' },
  estacionamiento: { texto: 'Estacionamiento gratuito', chico: 'Estac. gratuito', clase: 'bg-celeste' },
  vayaCarcel: { texto: 'Vaya a la Cárcel', chico: 'Vaya a la Cárcel', clase: 'bg-bosque text-white' },
};

/** El nombre en un tablero de celular, en su propia letra: las medidas están en `tablero.css`. */
const Chico = ({ children, letra = 2.7, className = '' }: { children: string; letra?: number; className?: string }) => (
  <span className={`chico ${className}`} style={{ fontSize: `max(7px, ${letra}cqw)` }} aria-hidden>
    {children}
  </span>
);

interface Situacion {
  dueno: { nombre: string; color: string } | null;
  hipotecado: boolean;
  nivel: number;
}

function CasillaTitulo({ posicion, titulo, dueno, hipotecado, nivel, abrir }: Situacion & { posicion: number; titulo: number; abrir: (titulo: number) => void }) {
  const t = tituloDe(titulo);
  const [chico, letra] = nombreChico(titulo);
  const { fila, columna, lado } = lugar(posicion);
  const acostada = lado === 'derecha' || lado === 'izquierda';
  return (
    <button
      style={{ gridRow: fila, gridColumn: columna, background: dueno ? `color-mix(in srgb, ${dueno.color} 16%, white)` : undefined }}
      onClick={() => abrir(titulo)}
      aria-label={`${t.nombre}${dueno ? `, de ${dueno.nombre}` : ''}${hipotecado ? ', hipotecada' : ''}`}
      className={`casilla flex items-stretch overflow-hidden rounded-[.4cqw] bg-papel text-center ${HACIA_CENTRO[lado]}`}
    >
      {t.tipo === 'terreno' && (
        <span
          className={`flex shrink-0 items-center justify-center ${acostada ? 'w-[25%]' : 'h-[24%]'}`}
          style={{ background: `var(--color-${t.grupo})` }}
        >
          {dueno && <Construido nivel={nivel} color={dueno.color} parado={acostada} className="[--casa:1.92cqw]" />}
        </span>
      )}
      <span className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-[.35cqw] ${hipotecado ? 'opacity-45 @max-[560px]:line-through @max-[560px]:opacity-65' : ''}`}>
        {t.tipo !== 'terreno' && (
          <Icono de={`t${t.numero}`} className={`text-bosque @max-[560px]:w-[4.6cqw] ${acostada ? 'w-[2.6cqw]' : 'w-[3.2cqw]'}`} />
        )}
        <span className="detalle flex-col items-center gap-[.25cqw] px-[.2cqw]">
          <span className="font-bold">{nombreCorto(titulo)}</span>
          <span>{hipotecado ? 'Hipotecada' : miles(t.precio)}</span>
        </span>
        <Chico letra={letra}>{chico}</Chico>
      </span>
      {dueno && <span className={`shrink-0 ${acostada ? 'w-[.9cqw]' : 'h-[.9cqw]'}`} style={{ background: dueno.color }} />}
    </button>
  );
}

function CasillaFija({ posicion, casilla }: { posicion: number; casilla: Exclude<Casilla, { tipo: 'titulo' }> }) {
  const { fila, columna, lado } = lugar(posicion);
  const sitio = { gridRow: fila, gridColumn: columna };

  if (casilla.tipo === 'carta') {
    const clase = casilla.mazo === 'caja' ? 'bg-[#cdeadb] text-[#14603a]' : 'bg-[#cfe3f7] text-[#174a80]';
    return (
      <div style={sitio} className={`casilla flex flex-col items-center justify-center gap-[.4cqw] overflow-hidden rounded-[.4cqw] text-center font-bold ${clase}`}>
        <Icono de={casilla.mazo} className="w-[3.4cqw] @max-[560px]:w-[4.6cqw]" />
        <span className="detalle">{NOMBRE_MAZO[casilla.mazo]}</span>
        <Chico letra={2.4}>{casilla.mazo === 'caja' ? 'Ahorro' : 'Cta. Cte.'}</Chico>
      </div>
    );
  }

  if (casilla.tipo === 'impuesto') {
    // En las columnas de un celular no hay alto para todo: el dibujo va al costado.
    const acostada = lado === 'derecha' || lado === 'izquierda';
    return (
      <div
        style={sitio}
        className={`casilla flex flex-col items-center justify-center gap-[.4cqw] overflow-hidden rounded-[.4cqw] bg-[#f3dcd9] text-center font-bold text-alerta ${acostada ? '@max-[560px]:flex-row' : ''}`}
      >
        <Icono de="impuesto" className="w-[3.4cqw] @max-[560px]:w-[4cqw]" />
        <span className="detalle flex-col">
          {casilla.nombre}
          <span className="font-semibold">{miles(casilla.monto)}</span>
        </span>
        <span>
          <Chico>{casilla.nombre.replace('Impuesto a la ', '')}</Chico>
          <Chico letra={2.4}>{miles(casilla.monto)}</Chico>
        </span>
      </div>
    );
  }

  const { texto, chico, clase } = ESQUINAS[casilla.tipo];
  return (
    <div style={sitio} className={`casilla flex flex-col items-center justify-center gap-[.5cqw] overflow-hidden rounded-[.7cqw] text-center ${clase}`}>
      <Icono de={casilla.tipo} className="w-[5cqw]" />
      <span className="detalle font-rotulo text-[1.45cqw]">{texto}</span>
      <Chico className="font-rotulo">{chico}</Chico>
    </div>
  );
}

/** Las 40 casillas, alrededor del centro. */
export function Casillas() {
  const { e, indice, nombre, verTitulo } = usePartida();
  return useMemo(
    () =>
      TABLERO.map((casilla, i) => {
        if (casilla.tipo !== 'titulo') return <CasillaFija key={i} posicion={i} casilla={casilla} />;
        const { dueno, hipotecado, nivel } = situacion(e, casilla.titulo);
        return (
          <CasillaTitulo
            key={i}
            posicion={i}
            titulo={casilla.titulo}
            dueno={dueno ? { nombre: nombre(dueno), color: COLORES[indice(dueno)]! } : null}
            hipotecado={hipotecado}
            nivel={nivel}
            abrir={verTitulo}
          />
        );
      }),
    // Mientras alguien camina cambia todo el contexto 5 veces por segundo, pero `e` queda igual: así no se redibujan.
    [e],
  );
}
