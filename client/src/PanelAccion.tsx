import {
  costoLevantarHipoteca,
  enTurno,
  formatearGs,
  fortunaNeta,
  type Interrupcion,
  interesHipoteca,
  interrupcionActual,
  maximoReunible,
  MULTA_CARCEL,
  situacion,
  tituloDe,
  titulosDe,
} from '@malo-bank/shared';
import { type ReactNode, useLayoutEffect, useRef } from 'react';
import type { Suceso } from './conexion';
import { Construido } from './Construcciones';
import { Construir } from './Construir';
import { usePartida, useSegundos } from './contexto';
import { EnCurso, JuegaOtro, Renglon } from './EnCurso';
import { COLORES, Ficha } from './piezas';
import { Subasta } from './Subasta';
import { nombreCorto, textoFinal } from './textos';

const Titular = ({ children }: { children: ReactNode }) => (
  <h2 className="font-rotulo text-2xl leading-tight">{children}</h2>
);

interface Props {
  historia: Suceso[];
  organizo: boolean;
  jugarOtra: () => void;
}

export function PanelAccion(props: Props) {
  const { actual } = usePartida();
  const caja = useRef<HTMLDivElement>(null);
  const alto = useRef(0);
  // Mientras hay algo en curso conserva el alto que tenía, así no salta lo que está abajo.
  useLayoutEffect(() => {
    if (!actual) alto.current = caja.current!.offsetHeight;
  });
  return (
    <div ref={caja} className="flex flex-col justify-center" style={{ minHeight: actual ? alto.current : undefined }}>
      <Contenido {...props} />
    </div>
  );
}

function Contenido({ historia, organizo, jugarOtra }: Props) {
  const { e, yo, mio, actual: enCurso } = usePartida();
  if (e.fase.tipo === 'terminada') {
    return <Final ganadores={e.fase.ganadores} organizo={organizo} jugarOtra={jugarOtra} />;
  }
  // Los botones salen recién cuando la ficha llegó.
  if (enCurso) return <EnCurso key={enCurso.id} suceso={enCurso} historia={historia} />;
  const interrupcion = interrupcionActual(e);
  if (interrupcion) return <Interrumpido actual={interrupcion} />;
  if (mio.quebrado || enTurno(e).id !== yo) return <JuegaOtro />;
  return <MiTurno />;
}

/** El dueño de una propiedad en la que se cayó tiene hasta 5 s (desde que ve su botón) para reclamar antes de que tire el que sigue. */
function Tirar() {
  const { e, yo, jugar, nombre, desfase } = usePartida();
  const espera = e.alquileres.find((a) => a.deudor !== yo && a.dueno !== yo);
  const segundos = useSegundos(espera?.vence ?? null, desfase);
  if (espera && segundos > 0) {
    return (
      <button className="boton-principal min-h-14 lg:min-h-16 text-lg" disabled>
        <span className="truncate">Esperando a {nombre(espera.dueno)}…</span>
        <span className="tabular-nums">{segundos} s</span>
      </button>
    );
  }
  return (
    <button className="boton-principal min-h-14 lg:min-h-16 font-rotulo text-2xl font-normal" onClick={() => void jugar({ tipo: 'tirar' })}>
      Tirar los dados
    </button>
  );
}

function MiTurno() {
  const { e, mio, jugar, verTitulo } = usePartida();
  const { fase } = e;
  switch (fase.tipo) {
    case 'tirar':
      return (
        <div className="flex flex-col gap-2 lg:gap-3">
          <Titular>
            {mio.preso ? 'Estás en la Cárcel' : e.dobles > 0 ? '¡Doble! Tirás de nuevo' : 'Es tu turno'}
          </Titular>
          {mio.preso && <p>Intento {mio.intentosCarcel + 1} de 3. Con un doble salís gratis.</p>}
          <Tirar />
          {mio.preso && (
            <div className="flex flex-wrap gap-2">
              <button
                className="boton-suave flex-1"
                disabled={mio.efectivo < MULTA_CARCEL}
                onClick={() => void jugar({ tipo: 'pagarMulta' })}
              >
                Pagar {formatearGs(MULTA_CARCEL)}
              </button>
              {mio.cartasLibre.length > 0 && (
                <button className="boton-suave flex-1" onClick={() => void jugar({ tipo: 'usarCartaLibre' })}>
                  Usar la carta
                </button>
              )}
            </div>
          )}
        </div>
      );
    case 'comprar': {
      const t = tituloDe(fase.titulo);
      const alcanza = mio.efectivo >= t.precio;
      return (
        <div className="flex flex-col gap-2 lg:gap-3">
          <div>
            <Titular>¿Comprás {t.nombre}?</Titular>
            <p>
              Si no la comprás, se subasta.{' '}
              <button className="font-semibold text-bosque underline" onClick={() => verTitulo(t.numero)}>
                Ver título
              </button>
            </p>
          </div>
          <button
            className="boton-principal min-h-14 lg:min-h-16 font-rotulo text-xl font-normal"
            disabled={!alcanza}
            onClick={() => void jugar({ tipo: 'comprar' })}
          >
            Comprar por {formatearGs(t.precio)}
          </button>
          {!alcanza && <p>Te faltan {formatearGs(t.precio - mio.efectivo)}. Podés hipotecar otra propiedad.</p>}
          <button className="boton-suave" onClick={() => void jugar({ tipo: 'rechazarCompra' })}>
            No comprar y subastar
          </button>
        </div>
      );
    }
    case 'elegirCarta':
      return (
        <div className="flex flex-col gap-2 lg:gap-3">
          <Titular>¿Te arriesgás?</Titular>
          <button className="boton-principal" onClick={() => void jugar({ tipo: 'elegirCarta', opcion: 'carta' })}>
            Sacar una carta de Caja de Ahorro
          </button>
          <button className="boton-suave" onClick={() => void jugar({ tipo: 'elegirCarta', opcion: 'pagar' })}>
            Pagar {formatearGs(fase.monto)}
          </button>
        </div>
      );
    default:
      return (
        <div className="flex flex-col gap-2 lg:gap-3">
          <Titular>{mio.preso ? 'Quedaste en la Cárcel' : 'Terminá cuando quieras'}</Titular>
          <button className="boton-principal min-h-14 lg:min-h-16 font-rotulo text-2xl font-normal" onClick={() => void jugar({ tipo: 'terminarTurno' })}>
            Terminar turno
          </button>
        </div>
      );
  }
}

function Interrumpido({ actual }: { actual: Interrupcion }) {
  const { e, yo, mio, nombre, jugar } = usePartida();
  switch (actual.tipo) {
    case 'subasta':
      // Con otra propiedad la suma vuelve a empezar.
      return <Subasta key={actual.titulo} subasta={actual} />;
    case 'subastaCasa':
      return <Subasta key={`casa-${e.banco.casas}`} subasta={actual} />;
    case 'deuda': {
      const acreedor = actual.acreedor ? `a ${nombre(actual.acreedor)}` : 'al banco';
      if (actual.deudor !== yo) {
        return (
          <Renglon de={actual.deudor} titulo={`Debe ${formatearGs(actual.monto)}`}>
            {nombre(actual.deudor)} tiene que juntar la plata
          </Renglon>
        );
      }
      const alcanza = maximoReunible(e, yo) >= actual.monto;
      return (
        <div className="flex flex-col gap-2 lg:gap-3">
          <Titular>Debés {formatearGs(actual.monto)} {acreedor}</Titular>
          <p>
            Te faltan <b>{formatearGs(actual.monto - mio.efectivo)}</b>.{' '}
            {alcanza
              ? 'Tocá una propiedad para hipotecarla o vender lo construido.'
              : 'Ni vendiendo todo te alcanza.'}
          </p>
          <div className="flex flex-wrap gap-1.5">
            <TitulosPropios />
          </div>
          {!alcanza && (
            <button className="boton-peligro" onClick={() => void jugar({ tipo: 'declararQuiebra' })}>
              Declararme en quiebra
            </button>
          )}
        </div>
      );
    }
    case 'herencia':
      if (actual.jugador !== yo) {
        return (
          <Renglon de={actual.jugador} titulo="Recibió hipotecas">
            {nombre(actual.jugador)} decide qué hacer con ellas
          </Renglon>
        );
      }
      return (
        <div className="flex flex-col gap-2 lg:gap-3">
          <Titular>Recibiste propiedades hipotecadas</Titular>
          {actual.titulos.map((n) => {
            const { precio, nombre: calle } = tituloDe(n);
            const costo = costoLevantarHipoteca(precio);
            return (
              <div key={n} className="flex flex-col gap-2 rounded-lg bg-humo p-3">
                <b>{calle}</b>
                <button
                  className="boton-principal"
                  disabled={mio.efectivo < costo}
                  onClick={() => void jugar({ tipo: 'resolverHerencia', titulo: n, levantar: true })}
                >
                  Levantarla por {formatearGs(costo)}
                </button>
                <button
                  className="boton bg-white"
                  onClick={() => void jugar({ tipo: 'resolverHerencia', titulo: n, levantar: false })}
                >
                  Pagar {formatearGs(interesHipoteca(precio))} y dejarla hipotecada
                </button>
              </div>
            );
          })}
        </div>
      );
    case 'avisoCasas': {
      // Puede no quedar ninguno si quien las pidió se fue de la partida.
      const pide = actual.pedidos[0]?.jugador;
      if (!actual.esperando.includes(yo)) {
        return (
          <Renglon de={pide ?? enTurno(e).id} titulo="Quedan pocas casas">
            Esperando si alguien más quiere
          </Renglon>
        );
      }
      return (
        <div className="flex flex-col gap-2 lg:gap-3">
          <Titular>{pide ? nombre(pide) : 'Alguien'} compra casas y quedan pocas. ¿Vos también querés?</Titular>
          <Construir soloCasas textoConfirmar="Pedir" confirmar={(titulos) => void jugar({ tipo: 'pedirCasas', titulos })} />
          <button className="boton-suave" onClick={() => void jugar({ tipo: 'noPedirCasas' })}>
            No quiero
          </button>
        </div>
      );
    }
  }
}

export function TitulosPropios({ id }: { id?: string }) {
  const { e, yo, indice, verTitulo } = usePartida();
  const dueno = id ?? yo;
  return titulosDe(e, dueno).map((t) => {
    const { hipotecado, nivel } = situacion(e, t.numero);
    return (
      <button
        key={t.numero}
        onClick={() => verTitulo(t.numero)}
        className={`flex min-h-9 items-center gap-1.5 rounded-md bg-humo pr-2.5 text-[15px] font-semibold hover:bg-[#d3e6dd] ${hipotecado ? 'text-gris line-through' : ''}`}
        title={hipotecado ? 'Hipotecada' : undefined}
      >
        <span
          className="h-9 w-2.5 rounded-l-md"
          style={{ background: t.tipo === 'terreno' ? `var(--color-${t.grupo})` : 'var(--color-bosque)' }}
        />
        {nombreCorto(t.numero)}
        {nivel > 0 && <Construido nivel={nivel} color={COLORES[indice(dueno)]!} className="[--casa:1rem]" />}
      </button>
    );
  });
}

function Final({ ganadores, organizo, jugarOtra }: { ganadores: string[]; organizo: boolean; jugarOtra: () => void }) {
  const { e, yo, nombre, indice } = usePartida();
  const tabla = e.jugadores
    .map((j) => ({ ...j, fortuna: j.quebrado ? 0 : fortunaNeta(e, j.id) }))
    .sort((a, b) => b.fortuna - a.fortuna);
  return (
    <div className="flex flex-col gap-2 lg:gap-3">
      <Titular>{ganadores.length === 1 && ganadores[0] === yo ? '¡Ganaste!' : textoFinal(ganadores, nombre)}</Titular>
      <ol className="flex flex-col gap-1.5">
        {tabla.map((j) => (
          <li key={j.id} className={`flex items-center gap-2 rounded-lg px-3 py-2 ${ganadores.includes(j.id) ? 'bg-menta' : 'bg-humo'}`}>
            <Ficha indice={indice(j.id)} />
            <b className="min-w-0 flex-1 truncate">{j.nombre}</b>
            <span className="tabular-nums">{j.quebrado ? 'Quebró' : formatearGs(j.fortuna)}</span>
          </li>
        ))}
      </ol>
      {organizo ? (
        <button className="boton-principal" onClick={jugarOtra}>Jugar otra</button>
      ) : (
        <p className="text-gris">Quien organiza puede empezar otra partida.</p>
      )}
    </div>
  );
}
