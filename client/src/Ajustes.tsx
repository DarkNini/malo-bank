import { Controles } from './Controles';

/** Lo que casi no se toca durante la partida: música, sonidos, ayuda y salir. */
export function Ajustes({ verAyuda, salir }: { verAyuda: () => void; salir: () => void }) {
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-center gap-x-6">
      <Controles />
      <button className="min-h-11 font-semibold text-bosque underline" onClick={verAyuda}>
        ¿Cómo se juega?
      </button>
      <button className="min-h-11 font-semibold text-bosque underline" onClick={salir}>
        Salir de la partida
      </button>
    </div>
  );
}
