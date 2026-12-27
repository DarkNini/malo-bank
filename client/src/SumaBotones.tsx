import { BOTONES_OFERTA } from '@malo-bank/shared';
import { miles } from './textos';

interface Props {
  suma: number;
  /** Cuánto se puede sumar todavía sin pasarse del efectivo. */
  disponible: number;
  cambiar: (suma: number) => void;
}

/** Un botón por billete; se pueden pulsar varias veces y combinar. */
export function SumaBotones({ suma, disponible, cambiar }: Props) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {BOTONES_OFERTA.map((valor) => (
        <button
          key={valor}
          type="button"
          className="boton min-h-12 bg-bosque px-1 text-lg text-white tabular-nums hover:bg-bosque-claro"
          disabled={valor > disponible}
          onClick={() => cambiar(suma + valor)}
        >
          +{miles(valor)}
        </button>
      ))}
    </div>
  );
}
