import {
  type AlquilerPendiente,
  enTurno,
  formatearGs,
  type Interrupcion,
  interrupcionActual,
  jugadorDe,
  tituloDe,
  titulosDe,
  type VistaSala,
} from '@malo-bank/shared';
import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import { Ajustes } from './Ajustes';
import { Ayuda } from './Ayuda';
import type { Mesa, Suceso } from './conexion';
import { Construir, terrenosEdificables } from './Construir';
import { ContextoPartida, type Partida, usePartida, useSegundos } from './contexto';
import { Dialogo } from './Dialogo';
import { DialogoTitulo } from './DialogoTitulo';
import { describirParte, DialogoTrato } from './DialogoTrato';
import { BotonHistorial, Historial, UltimaNovedad } from './Historial';
import { PanelAccion, TitulosPropios } from './PanelAccion';
import { COLORES, Ficha } from './piezas';
import type { Secuencia } from './secuencia';
import { Tablero } from './Tablero';
import { esperaA, TuTurno } from './TuTurno';

interface Props {
  mesa: Mesa;
  sala: VistaSala;
  secuencia: Secuencia;
  yo: string;
}

type Abierto = { tipo: 'titulo'; numero: number } | { tipo: 'trato' | 'construir' | 'historial' | 'ayuda' } | null;

export function Juego({ mesa, sala, secuencia, yo }: Props) {
  const { e, historia, posiciones, actual } = secuencia;
  const [abierto, setAbierto] = useState<Abierto>(null);
  const cerrar = () => setAbierto(null);
  const { desfase } = mesa;
  // Un doble toque en "Tirar los dados" podría tirar dos veces: se manda de a una jugada.
  const enviando = useRef(false);
  const jugar: Mesa['jugar'] = async (accion) => {
    if (enviando.current) return false;
    enviando.current = true;
    const ok = await mesa.jugar(accion);
    enviando.current = false;
    return ok;
  };

  const contexto = useMemo<Partida>(
    () => ({
      e,
      posiciones,
      actual,
      yo,
      mio: jugadorDe(e, yo),
      nombre: (id) => e.jugadores.find((j) => j.id === id)?.nombre ?? '',
      indice: (id) => sala.miembros.find((m) => m.id === id)?.ficha ?? 0,
      jugar,
      desfase,
      verTitulo: (numero) => setAbierto({ tipo: 'titulo', numero }),
    }),
    // `jugar` se crea de nuevo en cada render, pero siempre usa la misma conexión.
    [e, posiciones, actual, yo, desfase, sala.miembros],
  );

  // En una subasta hay que ver los botones: se cierra lo que esté tapando.
  const actualInterrupcion = interrupcionActual(e);
  const interrupcion = actualInterrupcion?.tipo;
  const subastado = actualInterrupcion?.tipo === 'subasta' ? actualInterrupcion.titulo : null;
  useEffect(() => {
    if (interrupcion) setAbierto(null);
  }, [interrupcion, subastado]);

  const puedeActuar = e.fase.tipo !== 'terminada' && !contexto.mio.quebrado;
  return (
    <ContextoPartida value={contexto}>
      {/* `me-toca` pinta de tu color el borde de la pantalla, también detrás de una ventana abierta. */}
      <div className={`contents ${esperaA(e, yo) ? 'me-toca' : ''}`} style={{ '--turno': COLORES[contexto.indice(yo)] } as CSSProperties}>
        <main className="mx-auto flex min-h-full max-w-[1900px] flex-col gap-2 p-2 lado:h-(--alto) lado:flex-row lado:items-start lg:gap-4 lg:p-4">
          {/* Parado, el tablero queda fijo arriba y el panel se desliza por debajo. */}
          <div className="sticky top-[env(safe-area-inset-top,0px)] z-30 -mx-2 -mt-2 bg-niebla p-2 pb-1 lado:static lado:m-0 lado:p-0">
            <div
              className={`relative mx-auto transition-[max-width,width] duration-300 lado:w-[min(calc(var(--alto)-1rem),calc(100vw-20rem))] lado:max-w-none lg:w-[min(calc(var(--alto)-2rem),calc(100vw-25rem))] ${
                // En una subasta el tablero se achica para que entren todos los botones.
                interrupcion
                  ? 'max-w-[max(7rem,calc(100svh-29.5rem))] bajo:w-[min(calc(var(--alto)-1rem),max(8rem,calc(100vw-29.5rem)))]'
                  : 'max-w-[calc(100svh-17rem)] sm:max-w-[calc(100svh-22rem)]'
              }`}
            >
              <Tablero historia={historia} />
              <TuTurno />
            </div>
          </div>
          <aside className="flex min-w-0 flex-1 flex-col gap-2 lado:max-h-full lado:self-stretch lado:overflow-y-auto lg:gap-3">
            <section className="flex shrink-0 flex-col gap-2 rounded-2xl bg-papel p-3 lg:gap-3 lg:p-4">
              <div className="flex items-center gap-2">
                <Plazo historia={historia} />
                <BotonHistorial historia={historia} abierto={abierto?.tipo === 'historial'} abrir={() => setAbierto({ tipo: 'historial' })} />
                <div className="relative shrink-0">
                  <Ajustes verAyuda={() => setAbierto({ tipo: 'ayuda' })} salir={() => void mesa.salir()} />
                </div>
              </div>
              <Alquileres vigentes={sala.partida!.alquileres} />
              <PanelAccion historia={historia} organizo={sala.anfitrion === yo} jugarOtra={() => void mesa.jugarOtra()} />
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
          </aside>
        </main>

        {abierto?.tipo === 'titulo' && <DialogoTitulo numero={abierto.numero} cerrar={cerrar} />}
        {abierto?.tipo === 'trato' && <DialogoTrato cerrar={cerrar} />}
        {abierto?.tipo === 'historial' && <Historial historia={historia} cerrar={cerrar} />}
        {abierto?.tipo === 'ayuda' && <Ayuda cerrar={cerrar} />}
        {abierto?.tipo === 'construir' && (
          <Dialogo titulo="Construir" cerrar={cerrar}>
            <Construir
              textoConfirmar="Construir"
              confirmar={(titulos) => void jugar({ tipo: 'construir', titulos }).then((ok) => ok && cerrar())}
            />
          </Dialogo>
        )}
      </div>
    </ContextoPartida>
  );
}

/** Segundos de cada plazo y para qué son. */
const PLAZOS: Record<Interrupcion['tipo'], [total: number, para: string]> = {
  subasta: [15, 'Tiempo para ofertar'],
  subastaCasa: [15, 'Tiempo para ofertar'],
  avisoCasas: [10, 'Tiempo para contestar'],
  deuda: [60, 'Tiempo para juntar la plata'],
  herencia: [60, 'Tiempo para decidir'],
};

/** Cuánto tiempo queda y, abajo, lo último que pasó: así no hace falta un renglón aparte. */
function Plazo({ historia }: { historia: Suceso[] }) {
  const { e, actual: enCurso, desfase } = usePartida();
  const actual = interrupcionActual(e);
  const segundos = useSegundos(actual?.vence ?? e.turnoVence, desfase, enCurso !== null);
  const minutos = Math.ceil(useSegundos(e.partidaVence, desfase) / 60);
  const [total, para] = actual ? PLAZOS[actual.tipo] : [60, 'Tiempo del turno'];
  if (e.fase.tipo === 'terminada') return <p className="flex-1 font-semibold text-gris">Terminó la partida</p>;
  // Con algo en curso no hay nada que decidir: el reloj está parado y sin alarma.
  const apura = !enCurso && segundos <= Math.min(10, total / 3);
  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-2">
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-humo">
          <div
            className={`h-full rounded-full transition-[width] duration-300 ease-linear ${apura ? 'bg-alerta' : enCurso ? 'bg-[#9dbcb1]' : 'bg-menta'}`}
            style={{ width: `${Math.min(100, (segundos / total) * 100)}%` }}
          />
        </div>
        <span className={`w-10 text-right text-lg leading-6 font-bold tabular-nums ${apura ? 'text-alerta' : ''}`}>
          {enCurso && segundos === 0 ? '' : `${segundos} s`}
        </span>
      </div>
      <UltimaNovedad historia={historia}>
        {e.partidaVence === null ? para : minutos > 0 ? `Quedan ${minutos} min de partida` : 'Último turno de la partida'}
      </UltimaNovedad>
    </div>
  );
}

/** `vigentes` son los que el servidor todavía acepta: puede saber de una tirada que acá aún se está viendo. */
function Alquileres({ vigentes }: { vigentes: AlquilerPendiente[] }) {
  const { e, yo, nombre, jugar } = usePartida();
  const bloqueado = interrupcionActual(e) !== undefined;
  return e.alquileres
    .filter((a) => a.dueno === yo)
    .map((a) => (
      <button
        key={a.id}
        className="boton min-h-16 flex-col gap-0 bg-sol text-lg text-tinta hover:bg-[#ffd768]"
        disabled={bloqueado || !vigentes.some((v) => v.id === a.id)}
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
