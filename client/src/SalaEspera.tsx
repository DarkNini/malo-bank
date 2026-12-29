import { MAX_JUGADORES, MIN_JUGADORES, type VistaSala } from '@malo-bank/shared';
import { useState } from 'react';
import { Ajustes } from './Ajustes';
import { Ayuda } from './Ayuda';
import type { Mesa } from './conexion';
import { Opciones } from './Opciones';
import { Ficha, Nanduti, NOMBRES_FICHAS, Personaje } from './piezas';

export function SalaEspera({ mesa, sala, yo }: { mesa: Mesa; sala: VistaSala; yo: string }) {
  const [copiado, setCopiado] = useState(false);
  const [ayuda, setAyuda] = useState(false);
  const organizo = sala.anfitrion === yo;
  const listos = sala.miembros.filter((m) => m.conectado).length;
  const enlace = `${location.origin}/?sala=${sala.codigo}`;

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(enlace);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2_000);
    } catch {
      prompt('Copiá el enlace:', enlace);
    }
  };

  return (
    <main className="relative grid min-h-full content-center overflow-hidden px-4 py-8">
      <Nanduti className="absolute -right-40 -bottom-40 w-[42rem] text-bosque opacity-15" />
      <div className="relative mx-auto grid w-full max-w-4xl gap-6 md:grid-cols-2">
        <div className="absolute top-2 right-2 z-10">
          <Ajustes verAyuda={() => setAyuda(true)} salir={() => void mesa.salir()} />
        </div>
        <section className="flex flex-col items-center gap-4 rounded-2xl bg-menta p-6 text-center text-bosque-hondo">
          <h1 className="text-xl font-semibold">Código de la sala</h1>
          <p className="font-rotulo text-6xl tracking-[.1em]">{sala.codigo}</p>
          <button className="boton bg-bosque text-white hover:bg-bosque-claro" onClick={() => void copiar()}>
            {copiado ? '¡Enlace copiado!' : 'Copiar enlace para invitar'}
          </button>
          <ul className="mt-2 grid w-full grid-cols-2 gap-2 text-left">
            {Array.from({ length: MAX_JUGADORES }, (_, i) => {
              const m = sala.miembros[i];
              return (
                <li
                  key={m?.id ?? i}
                  className={`flex min-h-14 items-center gap-2 rounded-lg px-3 py-2 leading-tight ${m ? 'bg-white text-tinta' : 'border-2 border-dashed border-bosque/45 text-bosque-hondo'} ${m && !m.conectado ? 'opacity-60' : ''}`}
                >
                  {m ? (
                    <>
                      <Ficha indice={m.ficha} className="size-9" />
                      <span className="min-w-0">
                        <b className="block truncate">{m.nombre}</b>
                        <span className="text-sm text-gris">
                          {!m.conectado ? 'Se desconectó' : m.id === sala.anfitrion ? 'Organiza' : m.id === yo ? 'Vos' : 'Listo'}
                        </span>
                      </span>
                    </>
                  ) : (
                    'Lugar libre'
                  )}
                </li>
              );
            })}
          </ul>
          <fieldset className="mt-2 w-full">
            <legend className="mx-auto mb-2 font-semibold">Elegí tu personaje</legend>
            <div className="grid grid-cols-3 gap-2">
              {NOMBRES_FICHAS.map((nombre, ficha) => {
                const dueno = sala.miembros.find((m) => m.ficha === ficha);
                const mia = dueno?.id === yo;
                return (
                  <button
                    key={nombre}
                    className={`flex min-h-24 flex-col items-center gap-1 rounded-lg border-2 bg-white px-1 py-2 text-tinta ${mia ? 'border-bosque ring-4 ring-bosque' : 'border-transparent'} ${dueno && !mia ? 'opacity-45' : ''}`}
                    aria-pressed={mia}
                    disabled={dueno !== undefined && !mia}
                    onClick={() => void mesa.elegirFicha(ficha)}
                  >
                    <Personaje indice={ficha} className="h-24" />
                    <b className="text-sm leading-tight text-balance">{nombre}</b>
                    <span className="mt-auto max-w-full truncate text-xs text-gris">{mia ? 'El tuyo' : (dueno?.nombre ?? 'Libre')}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        </section>

        <section className="flex flex-col gap-6 rounded-2xl bg-papel p-6">
          <Opciones config={sala.config} cambiar={organizo ? (c) => void mesa.configurar(c) : undefined} />
          <div className="mt-auto flex flex-col gap-3">
            {organizo ? (
              <button
                className="boton-principal min-h-14 text-xl"
                disabled={listos < MIN_JUGADORES}
                onClick={() => void mesa.empezar()}
              >
                Empezar la partida
              </button>
            ) : (
              <p className="rounded-lg bg-humo p-4 text-center font-semibold">Esperando a que quien organiza empiece.</p>
            )}
            {organizo && listos < MIN_JUGADORES && (
              <p className="text-center text-gris">Falta al menos un jugador más.</p>
            )}
            <button className="boton-suave" onClick={() => setAyuda(true)}>
              ¿Cómo se juega?
            </button>
          </div>
        </section>
      </div>
      {ayuda && <Ayuda cerrar={() => setAyuda(false)} />}
    </main>
  );
}
