import { type Casilla, situacion, TABLERO, tituloDe } from '@malo-bank/shared';
import { usePartida } from './contexto';
import { type Lado, lugar } from './geometria';
import { Construido } from './Construcciones';
import { COLORES, Icono } from './piezas';
import { miles, NOMBRE_MAZO, nombreCorto } from './textos';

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

/** Las 40 casillas, alrededor del centro. */
export function Casillas() {
  return TABLERO.map((_, i) => <CasillaTablero key={i} posicion={i} />);
}
