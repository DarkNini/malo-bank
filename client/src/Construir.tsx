import {
  type EstadoPublico,
  formatearGs,
  HOTEL,
  planificarConstruccion,
  situacion,
  type Terreno,
  terrenosDelGrupo,
  tieneGrupo,
  TITULOS,
} from '@malo-bank/shared';
import { useState } from 'react';
import { usePartida } from './contexto';
import { Construido } from './Construcciones';
import { COLORES } from './piezas';
import { nombreCorto } from './textos';

/** Terrenos donde el jugador puede construir hoy: grupos completos y sin hipotecas. */
export function terrenosEdificables(e: EstadoPublico, id: string): Terreno[] {
  return TITULOS.filter(
    (t): t is Terreno =>
      t.tipo === 'terreno' &&
      tieneGrupo(e, id, t.grupo) &&
      terrenosDelGrupo(t.grupo).every((x) => !situacion(e, x.numero).hipotecado),
  );
}

const contar = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

function intentar<T>(hacer: () => T): T | null {
  try {
    return hacer();
  } catch {
    return null;
  }
}

interface Props {
  confirmar: (titulos: number[]) => void;
  /** Cuando faltan casas solo se piden casas, no hoteles. */
  soloCasas?: boolean;
  textoConfirmar: string;
}

export function Construir({ confirmar, soloCasas = false, textoConfirmar }: Props) {
  const { e, yo, mio, indice } = usePartida();
  const [lista, setLista] = useState<number[]>([]);
  const plan = lista.length > 0 ? intentar(() => planificarConstruccion(e, yo, lista)) : null;

  const puede = (titulo: number) => {
    const p = intentar(() => planificarConstruccion(e, yo, [...lista, titulo]));
    if (!p || p.costo > mio.efectivo) return false;
    if (p.casas > 0 && p.hoteles > 0) return false;
    return p.casas <= e.banco.casas && p.hoteles <= (soloCasas ? 0 : e.banco.hoteles);
  };

  return (
    <div className="flex flex-col gap-3">
      <p>
        En el banco quedan {contar(e.banco.casas, 'casa', 'casas')} y {contar(e.banco.hoteles, 'hotel', 'hoteles')}. Hay que construir parejo.
      </p>
      <ul className="flex flex-col gap-1.5">
        {terrenosEdificables(e, yo).map((t) => {
          const nivel = Math.min(HOTEL, situacion(e, t.numero).nivel + lista.filter((x) => x === t.numero).length);
          return (
            <li key={t.numero} className="flex items-center gap-3 rounded-lg bg-humo pr-1.5">
              <span className="h-12 w-3 rounded-l-lg" style={{ background: `var(--color-${t.grupo})` }} />
              <span className="min-w-0 flex-1 truncate font-semibold">{nombreCorto(t.numero)}</span>
              <Construido nivel={nivel} color={COLORES[indice(yo)]!} className="[--casa:1.3rem]" />
              <button className="boton bg-white tabular-nums" disabled={!puede(t.numero)} onClick={() => setLista([...lista, t.numero])}>
                {nivel === HOTEL ? 'Completo' : nivel === HOTEL - 1 ? '+ Hotel' : '+ Casa'}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="flex gap-2">
        <button className="boton-suave" disabled={lista.length === 0} onClick={() => setLista([])}>
          Borrar
        </button>
        <button className="boton-principal flex-1" disabled={!plan} onClick={() => confirmar(lista)}>
          {textoConfirmar} {plan && `por ${formatearGs(plan.costo)}`}
        </button>
      </div>
    </div>
  );
}
