import { useEffect, useRef, useState } from 'react';
import { ESCENAS } from './AyudaEscenas';
import { Dialogo } from './Dialogo';
import { Personaje } from './piezas';

/** Guía para aprender jugando: en cada paso hay algo para tocar. */
export function Ayuda({ cerrar }: { cerrar: () => void }) {
  const [paso, setPaso] = useState(0);
  const [guia, setGuia] = useState<number | null>(null);
  const [logrados, setLogrados] = useState<ReadonlySet<number>>(new Set());
  const { titulo, Escena } = ESCENAS[paso]!;
  const ultimo = paso === ESCENAS.length - 1;
  const listo = logrados.has(paso);
  // Cada paso empieza a verse desde arriba.
  const arriba = useRef<HTMLOListElement>(null);
  useEffect(() => {
    arriba.current?.closest('dialog')?.scrollTo(0, 0);
  }, [paso]);

  return (
    <Dialogo titulo={titulo} cerrar={cerrar} clase="w-[min(94vw,38rem)] bajo:w-[min(94vw,50rem)]">
      {/* El personaje avanza una casilla por cada paso. */}
      <ol ref={arriba} className="flex gap-1 pt-6 bajo:hidden" aria-label={`Paso ${paso + 1} de ${ESCENAS.length}`}>
        {ESCENAS.map((e, i) => (
          <li key={e.titulo} className="relative flex-1">
            {i === paso && (
              <span className="pointer-events-none absolute bottom-0.5 left-1/2 -translate-x-1/2">
                <Personaje indice={guia ?? 0} gesto="salta" className="block h-12" />
              </span>
            )}
            <button
              className={`h-6 w-full rounded-md text-sm font-bold ${i === paso ? 'bg-menta' : logrados.has(i) ? 'bg-bosque text-white' : 'bg-humo text-gris'}`}
              aria-label={`Paso ${i + 1}: ${e.titulo}`}
              aria-current={i === paso ? 'step' : undefined}
              onClick={() => setPaso(i)}
            >
              {i !== paso && (logrados.has(i) ? '✓' : i + 1)}
            </button>
          </li>
        ))}
      </ol>

      <Escena
        key={paso}
        guia={guia ?? 0}
        elegido={guia !== null}
        elegir={setGuia}
        lograr={() => setLogrados((antes) => new Set(antes).add(paso))}
      />

      <footer className="sticky bottom-0 -mx-5 -mb-5 flex gap-2 bg-papel px-5 pt-2 pb-4 bajo:-mx-3 bajo:-mb-3 bajo:px-3 bajo:pt-1 bajo:pb-3">
        <button className="boton-suave" disabled={paso === 0} onClick={() => setPaso(paso - 1)}>
          Atrás
        </button>
        <button
          className={`${listo ? 'boton-principal' : 'boton-suave'} flex-1`}
          onClick={() => (ultimo ? cerrar() : setPaso(paso + 1))}
        >
          {ultimo ? (listo ? '¡Listo, a jugar!' : 'Terminar') : listo ? 'Siguiente' : 'Saltar este paso'}
        </button>
      </footer>
    </Dialogo>
  );
}
