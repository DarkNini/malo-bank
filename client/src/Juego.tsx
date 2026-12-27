import {
  enTurno,
  type EstadoPublico,
  formatearGs,
  interrupcionActual,
  jugadorDe,
  tituloDe,
  titulosDe,
  type VistaSala,
} from '@malo-bank/shared';
import { useEffect, useMemo, useState } from 'react';
import { Ayuda } from './Ayuda';
import type { Mesa } from './conexion';
import { Construir, terrenosEdificables } from './Construir';
import { ContextoPartida, type Partida, usePartida, useSegundos } from './contexto';
import { Controles } from './Controles';
import { Dialogo } from './Dialogo';
import { DialogoTitulo } from './DialogoTitulo';
import { describirParte, DialogoTrato } from './DialogoTrato';
import { BotonHistorial, DialogoHistorial } from './Historial';
import { PanelAccion, TitulosPropios } from './PanelAccion';
import { Ficha } from './piezas';
import { Tablero } from './Tablero';

interface Props {
  mesa: Mesa;
  sala: VistaSala;
  partida: EstadoPublico;
  yo: string;
}

type Abierto = { tipo: 'titulo'; numero: number } | { tipo: 'trato' | 'construir' | 'historial' | 'ayuda' } | null;

export function Juego({ mesa, sala, partida: e, yo }: Props) {
  const [abierto, setAbierto] = useState<Abierto>(null);
  const cerrar = () => setAbierto(null);
  const { jugar, desfase } = mesa;

  const contexto = useMemo<Partida>(
    () => ({
      e,
      yo,
      mio: jugadorDe(e, yo),
      nombre: (id) => e.jugadores.find((j) => j.id === id)?.nombre ?? '',
      indice: (id) => sala.miembros.find((m) => m.id === id)?.ficha ?? 0,
      jugar,
      desfase,
      verTitulo: (numero) => setAbierto({ tipo: 'titulo', numero }),
    }),
    // `jugar` se crea de nuevo en cada render, pero siempre usa la misma conexión.
    [e, yo, desfase, sala.miembros],
  );

  // En una subasta hay que ver los botones: se cierra lo que esté tapando.
  const interrupcion = interrupcionActual(e)?.tipo;
  useEffect(() => {
    if (interrupcion) setAbierto(null);
  }, [interrupcion]);

  const puedeActuar = e.fase.tipo !== 'terminada' && !contexto.mio.quebrado;
  return (
    <ContextoPartida value={contexto}>
      <main className="mx-auto flex min-h-full max-w-[1900px] flex-col gap-2 p-2 lado:h-dvh lado:flex-row lado:items-start lg:gap-4 lg:p-4">
        {/* Parado, el tablero queda fijo arriba y el panel se desliza por debajo. */}
        <div className="sticky top-0 z-30 -mx-2 -mt-2 bg-niebla p-2 pb-1 lado:static lado:m-0 lado:p-0">
          <div
            className={`mx-auto transition-[max-width] duration-300 lado:w-[min(calc(100dvh-1rem),calc(100vw-20rem))] lado:max-w-none lg:w-[min(calc(100dvh-2rem),calc(100vw-25rem))] ${
              // En una subasta el tablero se achica para que entren todos los botones.
              interrupcion ? 'max-w-[max(12rem,calc(100svh-29.5rem))]' : 'max-w-[calc(100svh-17rem)] sm:max-w-[calc(100svh-22rem)]'
            }`}
          >
            <Tablero historia={mesa.historia} />
          </div>
        </div>
        <aside className="flex min-w-0 flex-1 flex-col gap-2 lado:max-h-full lado:self-stretch lado:overflow-y-auto lg:gap-3">
          <section className="flex shrink-0 flex-col gap-2 rounded-2xl bg-papel p-3 lg:gap-3 lg:p-4">
            <Plazo />
            <Alquileres />
            <PanelAccion organizo={sala.anfitrion === yo} jugarOtra={() => void mesa.jugarOtra()} />
            <Tratos />
            {puedeActuar && !interrupcion && (
              <div className="flex flex-wrap gap-2 border-t-2 border-humo pt-2 lg:pt-3">
                {terrenosEdificables(e, yo).length > 0 && (
                  <button className="boton-suave flex-1" onClick={() => setAbierto({ tipo: 'construir' })}>
                    Construir
                  </button>
                )}
                <button className="boton-suave flex-1" onClick={() => setAbierto({ tipo: 'trato' })}>
                  Proponer trato
                </button>
              </div>
            )}
          </section>
          <Jugadores sala={sala} />
          <BotonHistorial historia={mesa.historia} abrir={() => setAbierto({ tipo: 'historial' })} />
          <div className="flex shrink-0 flex-wrap items-center justify-center gap-x-6">
            <Controles />
            <button className="min-h-11 font-semibold text-bosque underline" onClick={() => setAbierto({ tipo: 'ayuda' })}>
              ¿Cómo se juega?
            </button>
            <button className="min-h-11 font-semibold text-bosque underline" onClick={() => void mesa.salir()}>
              Salir de la partida
            </button>
          </div>
        </aside>
      </main>

      {abierto?.tipo === 'titulo' && <DialogoTitulo numero={abierto.numero} cerrar={cerrar} />}
      {abierto?.tipo === 'trato' && <DialogoTrato cerrar={cerrar} />}
      {abierto?.tipo === 'historial' && <DialogoHistorial historia={mesa.historia} cerrar={cerrar} />}
      {abierto?.tipo === 'ayuda' && <Ayuda cerrar={cerrar} />}
      {abierto?.tipo === 'construir' && (
        <Dialogo titulo="Construir" cerrar={cerrar}>
          <Construir
            textoConfirmar="Construir"
            confirmar={(titulos) => void jugar({ tipo: 'construir', titulos }).then((ok) => ok && cerrar())}
          />
        </Dialogo>
      )}
    </ContextoPartida>
  );
}

const TOTAL = { subasta: 15, subastaCasa: 15, avisoCasas: 10, deuda: 60, herencia: 60 } as const;

function Plazo() {
  const { e, desfase } = usePartida();
  const actual = interrupcionActual(e);
  const segundos = useSegundos(actual?.vence ?? e.turnoVence, desfase);
  const minutos = useSegundos(e.partidaVence, desfase) / 60;
  if (e.fase.tipo === 'terminada') return null;
  const total = actual ? TOTAL[actual.tipo] : 60;
  const apura = segundos <= Math.min(10, total / 3);
  return (
    <div className="flex items-center gap-3">
      <div className="h-3 flex-1 overflow-hidden rounded-full bg-humo">
        <div
          className={`h-full rounded-full transition-[width] duration-300 ease-linear ${apura ? 'bg-alerta' : 'bg-menta'}`}
          style={{ width: `${Math.min(100, (segundos / total) * 100)}%` }}
        />
      </div>
      <span className={`w-10 text-right text-lg font-bold tabular-nums ${apura ? 'text-alerta' : ''}`}>{segundos} s</span>
      {e.partidaVence !== null && (
        <span className="text-gris">{minutos > 0 ? `Quedan ${Math.ceil(minutos)} min` : 'Último turno'}</span>
      )}
    </div>
  );
}

function Alquileres() {
  const { e, yo, nombre, jugar } = usePartida();
  const bloqueado = interrupcionActual(e) !== undefined;
  return e.alquileres
    .filter((a) => a.dueno === yo)
    .map((a) => (
      <button
        key={a.id}
        className="boton min-h-16 flex-col gap-0 bg-sol text-lg text-tinta hover:bg-[#ffd768]"
        disabled={bloqueado}
        onClick={() => void jugar({ tipo: 'reclamarAlquiler', alquiler: a.id })}
      >
        ¡Reclamar {formatearGs(a.monto)} a {nombre(a.deudor)}!
        <span className="text-[15px] font-medium">Cayó en {tituloDe(a.titulo).nombre}</span>
      </button>
    ));
}

function Tratos() {
  const { e, yo, nombre, jugar } = usePartida();
  return e.tratos
    .filter((t) => t.a === yo || t.de === yo)
    .map((t) => (
      <div key={t.id} className="flex flex-col gap-2 rounded-lg bg-humo p-3">
        {t.a === yo ? (
          <p>
            <b>{nombre(t.de)}</b> te da <b>{describirParte(t.ofrece)}</b> a cambio de <b>{describirParte(t.pide)}</b>.
          </p>
        ) : (
          <p>
            Le ofreciste a <b>{nombre(t.a)}</b>: {describirParte(t.ofrece)} por {describirParte(t.pide)}.
          </p>
        )}
        <div className="flex gap-2">
          {t.a === yo && (
            <button className="boton-principal flex-1" onClick={() => void jugar({ tipo: 'aceptarTrato', trato: t.id })}>
              Aceptar
            </button>
          )}
          <button className="boton flex-1 bg-white" onClick={() => void jugar({ tipo: 'cancelarTrato', trato: t.id })}>
            {t.a === yo ? 'Rechazar' : 'Retirar'}
          </button>
        </div>
      </div>
    ));
}

function Jugadores({ sala }: { sala: VistaSala }) {
  const { e, yo, indice } = usePartida();
  const [abierto, setAbierto] = useState(yo);
  const conectado = (id: string) => sala.miembros.find((m) => m.id === id)?.conectado ?? false;
  return (
    <ul className="flex shrink-0 flex-col gap-1.5">
      {e.jugadores.map((j) => {
        const turno = e.fase.tipo !== 'terminada' && enTurno(e).id === j.id;
        const titulos = titulosDe(e, j.id).length;
        const estado = j.quebrado
          ? 'Quebró'
          : !conectado(j.id)
            ? 'Se desconectó'
            : j.preso
              ? 'En la Cárcel'
              : `${titulos} ${titulos === 1 ? 'título' : 'títulos'}`;
        const desplegado = abierto === j.id && titulos > 0;
        return (
          <li key={j.id} className={`rounded-xl ${turno ? 'bg-menta' : 'bg-papel'} ${j.quebrado ? 'opacity-55' : ''}`}>
            <button
              className="flex min-h-13 w-full items-center gap-2.5 px-3 text-left"
              aria-expanded={desplegado}
              onClick={() => setAbierto(abierto === j.id ? '' : j.id)}
            >
              <Ficha indice={indice(j.id)} className="size-9" />
              <span className="min-w-0 flex-1 leading-tight">
                <b className="block truncate">{j.nombre}{j.id === yo && ' (vos)'}</b>
                <span className={`text-sm ${turno ? 'text-tinta' : 'text-gris'}`}>
                  {estado}
                  {j.cartasLibre.length > 0 && ', carta de la Cárcel'}
                </span>
              </span>
              <span className="font-rotulo text-xl whitespace-nowrap tabular-nums">{formatearGs(j.efectivo)}</span>
            </button>
            {desplegado && (
              <div className="flex flex-wrap gap-1.5 rounded-b-xl bg-papel px-3 pt-2 pb-3">
                <TitulosPropios id={j.id} />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
