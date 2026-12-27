import type { Config } from '@malo-bank/shared';

interface Props {
  config: Config;
  cambiar?: (config: Config) => void;
}

const COBROS = [
  { valor: 'reclamo', texto: 'El dueño lo reclama' },
  { valor: 'automatico', texto: 'Automático' },
] as const;
const LIMITES = [
  { valor: null, texto: 'Sin límite' },
  { valor: 30, texto: '30 min' },
  { valor: 60, texto: '60 min' },
  { valor: 90, texto: '90 min' },
] as const;

export function Opciones({ config, cambiar }: Props) {
  const grupo = <T,>(titulo: string, valores: readonly { valor: T; texto: string }[], actual: T, elegir: (v: T) => Config) => (
    <fieldset disabled={!cambiar}>
      <legend className="mb-1.5 font-semibold">{titulo}</legend>
      <div className="flex flex-wrap gap-2">
        {valores.map(({ valor, texto }) => (
          <button
            key={texto}
            type="button"
            aria-pressed={valor === actual}
            onClick={() => cambiar?.(elegir(valor))}
            className={`min-h-11 rounded-lg px-3.5 font-semibold ${valor === actual ? 'bg-bosque text-white' : 'bg-humo text-tinta disabled:opacity-50'}`}
          >
            {texto}
          </button>
        ))}
      </div>
    </fieldset>
  );
  return (
    <div className="flex flex-col gap-4">
      {grupo<Config['cobroAlquiler']>('Cobro del alquiler', COBROS, config.cobroAlquiler, (cobroAlquiler) => ({ ...config, cobroAlquiler }))}
      {grupo<Config['limiteMinutos']>('Duración de la partida', LIMITES, config.limiteMinutos, (limiteMinutos) => ({ ...config, limiteMinutos }))}
    </div>
  );
}
