import {
  DURACION_DADOS,
  formatearGs,
  HOTEL,
  MULTA_CARCEL,
  PAGO_SALIDA,
  TABLERO,
  terrenoDe,
  terrenosDelGrupo,
  tituloDe,
  valorHipoteca,
} from '@malo-bank/shared';
import { type ComponentType, type ReactNode, useEffect, useState } from 'react';
import { Dados } from './Dados';
import { Construido } from './Construcciones';
import { COLORES, Icono, NOMBRES_FICHAS, Personaje } from './piezas';
import { SumaBotones } from './SumaBotones';
import { nombreCasilla, nombreCorto } from './textos';

interface Props {
  /** Personaje de quien aprende. */
  guia: number;
  elegido: boolean;
  elegir: (ficha: number) => void;
  /** Avisa que ya hizo lo que pedía el paso. */
  lograr: () => void;
}

const rivalDe = (guia: number): number => (guia === 2 ? 1 : 2);

/** El dibujo arriba y, abajo, lo que cambia cuando se toca algo. */
function Cuadro({ children, mensaje, acciones }: { children: ReactNode; mensaje: ReactNode; acciones?: ReactNode }) {
  return (
    <div className="grid gap-3 bajo:grid-cols-2 bajo:items-start">
      <div className="@container relative flex min-h-40 flex-col items-center justify-center gap-3 overflow-hidden rounded-xl bg-bosque p-3 text-white">
        {children}
      </div>
      <div className="flex min-h-24 flex-col gap-2 leading-snug">
        <p aria-live="polite">{mensaje}</p>
        {acciones && <div className="flex flex-col gap-2">{acciones}</div>}
      </div>
    </div>
  );
}

const Plata = ({ monto, nota }: { monto: number; nota?: string }) => (
  <p className="self-stretch text-center">
    Tu plata: <b className="font-rotulo text-xl font-normal whitespace-nowrap tabular-nums">{formatearGs(monto)}</b>
    {nota && <b className="ml-2 whitespace-nowrap text-sol">{nota}</b>}
  </p>
);

/** Un título chiquito, con el color de su grupo y el de su dueño. */
function Calle({ titulo, dueno, pie, children }: { titulo: number; dueno?: number; pie: ReactNode; children?: ReactNode }) {
  const t = tituloDe(titulo);
  return (
    <div
      className="w-36 max-w-full overflow-hidden rounded-lg bg-papel text-center leading-tight text-tinta"
      style={dueno === undefined ? undefined : { boxShadow: `0 0 0 4px ${COLORES[dueno]}` }}
    >
      <div
        className="flex h-9 items-center justify-center"
        style={{ background: t.tipo === 'terreno' ? `var(--color-${t.grupo})` : 'var(--color-bosque-claro)' }}
      >
        {children}
      </div>
      <div className="px-1 py-2 text-[15px]">
        <b className="block text-balance">{nombreCorto(titulo)}</b>
        <span className="text-sm whitespace-nowrap">{pie}</span>
      </div>
    </div>
  );
}

function Objetivo({ guia, elegido, elegir, lograr }: Props) {
  return (
    <Cuadro
      mensaje={
        elegido ? (
          <>
            ¡Listo! Vas a aprender con <b>{NOMBRES_FICHAS[guia]}</b>. Tocá «Siguiente».
          </>
        ) : (
          <>
            Comprá calles, cobrá alquiler y dejá a los demás sin plata: <b>gana el último que queda en pie</b>. Para
            empezar, elegí un personaje.
          </>
        )
      }
    >
      <div className="grid w-full grid-cols-3 justify-items-center gap-1.5 sm:grid-cols-6 bajo:grid-cols-3">
        {NOMBRES_FICHAS.map((nombre, i) => (
          <button
            key={nombre}
            aria-label={nombre}
            aria-pressed={elegido && guia === i}
            className={`flex w-full justify-center rounded-lg p-1.5 ${elegido && guia === i ? 'bg-menta' : 'bg-white/10 hover:bg-white/20'}`}
            onClick={() => {
              elegir(i);
              lograr();
            }}
          >
            <Personaje indice={i} gesto={elegido && guia === i ? 'salta' : 'respira'} className="w-full max-w-14 sm:max-w-20 bajo:max-w-10" />
          </button>
        ))}
      </div>
    </Cuadro>
  );
}

const CAMINO = [37, 38, 39, 0, 1, 2, 3];
const TIRADA = [2, 3] as const;

function Avanzar({ guia, lograr }: Props) {
  const [paso, setPaso] = useState<number | null>(null);
  const [vez, setVez] = useState(0);
  const total = TIRADA[0] + TIRADA[1];
  const lugar = 1 + (paso ?? 0);
  const llego = paso === total;
  const paso0 = CAMINO.indexOf(0);
  useEffect(() => {
    if (paso === null) return;
    if (paso === total) return lograr();
    const t = setTimeout(() => setPaso(paso + 1), paso === 0 ? DURACION_DADOS + 200 : 380);
    return () => clearTimeout(t);
  }, [paso]);

  return (
    <Cuadro
      mensaje={
        llego ? (
          <>
            Sacaste 5 y avanzaste 5 casillas. Como pasaste por la <b>Salida</b>, el banco te dio{' '}
            <b>{formatearGs(PAGO_SALIDA)}</b>. Los botones para seguir aparecen cuando tu personaje
            llega. Con un doble volvés a tirar, pero con tres seguidos vas preso.
          </>
        ) : (
          'En tu turno tirás dos dados y avanzás lo que suman. Probá:'
        )
      }
      acciones={
        <button
          className="boton-principal"
          disabled={paso !== null && !llego}
          onClick={() => {
            setPaso(0);
            setVez(vez + 1);
          }}
        >
          {llego ? 'Tirar otra vez' : 'Tirar los dados'}
        </button>
      }
    >
      <div className="flex h-20 items-center [--lado-dado:3.2rem] bajo:h-16 bajo:[--lado-dado:2.8rem]">
        {paso === null ? (
          <Icono de="salida" className="w-12 text-menta" />
        ) : (
          <Dados key={vez} caras={TIRADA} />
        )}
      </div>
      <div className="relative grid w-full grid-cols-7 gap-1">
        {CAMINO.map((posicion) => {
          const casilla = TABLERO[posicion]!;
          const t = casilla.tipo === 'titulo' ? tituloDe(casilla.titulo) : null;
          return (
            <div
              key={posicion}
              title={nombreCasilla(posicion)}
              className={`flex h-14 flex-col items-center justify-end overflow-hidden rounded-md ${posicion === 0 ? 'bg-menta text-bosque-hondo' : 'bg-papel text-bosque'}`}
            >
              {t?.tipo === 'terreno' ? (
                <span className="h-4 w-full" style={{ background: `var(--color-${t.grupo})` }} />
              ) : (
                <Icono de={casilla.tipo === 'carta' ? casilla.mazo : casilla.tipo} className="mb-1 w-5" />
              )}
            </div>
          );
        })}
        <span
          className="absolute -top-4 w-[14.28%] px-1 transition-[left] duration-300"
          style={{ left: `${(lugar * 100) / CAMINO.length}%` }}
        >
          <Personaje indice={guia} gesto={paso !== null && !llego && paso > 0 ? 'camina' : 'respira'} className="w-full max-w-11" />
        </span>
      </div>
      <b className={`text-sol ${lugar >= paso0 ? '' : 'invisible'}`}>+{formatearGs(PAGO_SALIDA)}</b>
    </Cuadro>
  );
}

function Comprar({ guia, lograr }: Props) {
  const { precio, nombre } = tituloDe(2);
  const [eleccion, setEleccion] = useState<'compra' | 'pasa' | null>(null);
  const elegir = (e: 'compra' | 'pasa') => {
    setEleccion(e);
    lograr();
  };
  return (
    <Cuadro
      mensaje={
        eleccion === 'compra' ? (
          <>
            ¡Es tuya! El tablero la pinta de tu color, y desde ahora <b>quien caiga ahí te paga alquiler</b>. Tocá cualquier
            calle del tablero para ver cuánto cobra.
          </>
        ) : eleccion === 'pasa' ? (
          <>
            Entonces el banco la <b>subasta</b> y se la lleva quien más ofrezca. Vos también podés ofertar.
          </>
        ) : (
          <>Caíste en {nombre} y no tiene dueño. ¿Qué hacés?</>
        )
      }
      acciones={
        <>
          <button className="boton-principal" disabled={eleccion === 'compra'} onClick={() => elegir('compra')}>
            Comprar por {formatearGs(precio)}
          </button>
          <button className="boton-suave" disabled={eleccion === 'pasa'} onClick={() => elegir('pasa')}>
            No comprar y subastar
          </button>
        </>
      }
    >
      <div className="flex items-end gap-3">
        <Personaje indice={guia} gesto={eleccion === 'compra' ? 'salta' : 'respira'} className="h-24" />
        <Calle
          titulo={2}
          dueno={eleccion === 'compra' ? guia : undefined}
          pie={eleccion === 'compra' ? 'Es tuya' : eleccion === 'pasa' ? 'En subasta' : formatearGs(precio)}
        />
      </div>
      <Plata monto={750_000 - (eleccion === 'compra' ? precio : 0)} nota={eleccion === 'compra' ? `-${formatearGs(precio)}` : undefined} />
    </Cuadro>
  );
}

const EN_SUBASTA = 22;
/** Hasta dónde sube el rival de la práctica. */
const TOPE_RIVAL = 110_000;

function Subastar({ guia, lograr }: Props) {
  const rival = rivalDe(guia);
  const { precio } = tituloDe(EN_SUBASTA);
  const [suma, setSuma] = useState(0);
  const [mejor, setMejor] = useState({ mia: false, monto: 60_000 });
  const [fin, setFin] = useState<'gane' | 'sali' | null>(null);
  const plata = 750_000;

  // El rival contesta enseguida mientras le convenga.
  useEffect(() => {
    if (!mejor.mia || fin) return;
    const t = setTimeout(() => {
      if (mejor.monto < TOPE_RIVAL) setMejor({ mia: false, monto: mejor.monto + 5_000 });
      else {
        setFin('gane');
        lograr();
      }
    }, 1_100);
    return () => clearTimeout(t);
  }, [mejor, fin]);

  const reiniciar = () => {
    setSuma(0);
    setMejor({ mia: false, monto: 60_000 });
    setFin(null);
  };

  return (
    <Cuadro
      mensaje={
        fin === 'sali' ? (
          <>
            Quedaste fuera y {NOMBRES_FICHAS[rival]} la paga {formatearGs(mejor.monto)}. Salir a tiempo también es jugar
            bien: <b>tu plata sigue completa</b>.
          </>
        ) : fin === 'gane' ? (
          mejor.monto > precio ? (
            <>
              Te la llevaste por {formatearGs(mejor.monto)}, pero en el tablero vale {formatearGs(precio)}. ¡Ojo con los
              botones grandes!
            </>
          ) : (
            <>
              ¡Te la llevaste por {formatearGs(mejor.monto)}! En el tablero vale {formatearGs(precio)}.
            </>
          )
        ) : (
          <>
            Los botones se suman entre sí. En la partida tenés <b>15 segundos</b>, que se reinician con cada oferta.
          </>
        )
      }
      acciones={
        fin ? (
          <button className="boton-suave" onClick={reiniciar}>
            Probar otra vez
          </button>
        ) : (
          <>
            <SumaBotones suma={suma} disponible={mejor.mia ? 0 : plata - mejor.monto - suma} cambiar={setSuma} />
            <div className="flex flex-wrap gap-2">
              <button
                className="boton-principal flex-1 whitespace-nowrap"
                disabled={mejor.mia || suma === 0}
                onClick={() => {
                  setMejor({ mia: true, monto: mejor.monto + suma });
                  setSuma(0);
                }}
              >
                Ofertar {formatearGs(mejor.monto + suma)}
              </button>
              <button className="boton-suave" disabled={suma === 0} onClick={() => setSuma(0)}>
                Borrar
              </button>
              <button
                className="boton basis-full border-2 border-alerta text-alerta hover:bg-alerta hover:text-white bajo:basis-auto"
                disabled={mejor.mia}
                onClick={() => {
                  setFin('sali');
                  lograr();
                }}
              >
                Quedar fuera
              </button>
            </div>
          </>
        )
      }
    >
      <div className="flex items-end gap-3">
        <Personaje indice={guia} gesto={mejor.mia ? 'salta' : 'respira'} className="h-22" />
        <Calle titulo={EN_SUBASTA} dueno={fin === 'gane' ? guia : fin === 'sali' ? rival : undefined} pie={`Vale ${formatearGs(precio)}`} />
        <Personaje indice={rival} gesto={mejor.mia ? 'respira' : 'salta'} className="h-22" />
      </div>
      <p className="text-center">
        {mejor.mia ? 'Vas ganando con ' : `${NOMBRES_FICHAS[rival]} ofrece `}
        <b className="font-rotulo text-xl font-normal whitespace-nowrap">{formatearGs(mejor.monto)}</b>
      </p>
    </Cuadro>
  );
}

const TIEMPO_RECLAMO = 5_000;

function Cobrar({ guia, lograr }: Props) {
  const rival = rivalDe(guia);
  const calle = terrenoDe(28);
  const alquiler = calle.alquileres[0]!;
  const [estado, setEstado] = useState<'antes' | 'cayo' | 'cobro' | 'tarde'>('antes');
  useEffect(() => {
    if (estado !== 'cayo') return;
    const t = setTimeout(() => setEstado('tarde'), TIEMPO_RECLAMO);
    return () => clearTimeout(t);
  }, [estado]);

  return (
    <Cuadro
      mensaje={
        estado === 'cobro' ? (
          <>¡Bien ahí! Quien organiza la sala también puede elegir que los alquileres se cobren solos.</>
        ) : estado === 'tarde' ? (
          <>Se te pasó: el siguiente ya tiró los dados y ese alquiler se perdió. Probá de nuevo.</>
        ) : estado === 'cayo' ? (
          <>¡Cayó en tu calle! Apurate: el siguiente espera 5 segundos y después tira.</>
        ) : (
          <>
            {calle.nombre} es tuya. Cuando otro cae ahí, <b>tenés que reclamarle el alquiler</b> antes de que se tiren los
            dados de nuevo: el siguiente espera 5 segundos para dártelo.
          </>
        )
      }
      acciones={
        estado === 'cayo' ? (
          <button
            className="boton min-h-14 bg-sol text-lg text-tinta hover:bg-[#ffd768]"
            onClick={() => {
              setEstado('cobro');
              lograr();
            }}
          >
            ¡Reclamar {formatearGs(alquiler)}!
          </button>
        ) : (
          <button className={estado === 'cobro' ? 'boton-suave' : 'boton-principal'} onClick={() => setEstado('cayo')}>
            {estado === 'antes' ? `Que juegue ${NOMBRES_FICHAS[rival]}` : 'Otra vez'}
          </button>
        )
      }
    >
      <div className="relative">
        <Calle titulo={28} dueno={guia} pie={`Alquiler: ${formatearGs(alquiler)}`} />
        <span
          className={`absolute -bottom-2 transition-[left] duration-500 ${estado === 'antes' ? '-left-16' : 'left-[calc(100%-.5rem)]'}`}
        >
          <Personaje indice={rival} gesto={estado === 'cayo' ? 'salta' : 'respira'} className="h-20" />
        </span>
      </div>
      <div className="h-2.5 w-40 overflow-hidden rounded-full bg-white/20">
        {estado === 'cayo' && <div className="cuenta h-full bg-sol" style={{ animationDuration: `${TIEMPO_RECLAMO}ms` }} />}
      </div>
      <Plata monto={500_000 + (estado === 'cobro' ? alquiler : 0)} nota={estado === 'cobro' ? `+${formatearGs(alquiler)}` : undefined} />
    </Cuadro>
  );
}

const ROJOS = terrenosDelGrupo('rojo');

function Construir({ guia, lograr }: Props) {
  const [niveles, setNiveles] = useState([0, 0, 0]);
  const [aviso, setAviso] = useState<ReactNode>(null);
  const tocar = (i: number) => {
    const nivel = niveles[i]!;
    if (nivel === HOTEL) return setAviso('Un hotel es lo máximo que entra en cada calle.');
    if (nivel > Math.min(...niveles)) return setAviso(<><b>Se construye parejo:</b> primero ponele una casa a la que tiene menos.</>);
    const nuevos = niveles.with(i, nivel + 1);
    setNiveles(nuevos);
    const calle = ROJOS[i]!;
    const que = nivel + 1 === HOTEL ? 'el hotel' : nivel === 0 ? '1 casa' : `${nivel + 1} casas`;
    setAviso(
      <>
        Con {que}, {nombreCorto(calle.numero)} cobra <b>{formatearGs(calle.alquileres[nivel + 1]!)}</b>.
      </>,
    );
    if (Math.min(...nuevos) >= 1) lograr();
  };
  return (
    <Cuadro
      mensaje={
        aviso ?? (
          <>
            Si juntás <b>todas las calles de un color</b>, cobrás el doble y podés construir. Tocá las calles para
            ponerles casas de tu color: con 4 en cada una, lo que sigue es un hotel.
          </>
        )
      }
      acciones={
        Math.min(...niveles) >= 1 && (
          <button
            className="boton-suave"
            onClick={() => {
              setNiveles([0, 0, 0]);
              setAviso(null);
            }}
          >
            Empezar de nuevo
          </button>
        )
      }
    >
      <div className="grid w-full grid-cols-3 gap-2.5">
        {ROJOS.map((t, i) => (
          <button key={t.numero} className="flex justify-center transition-transform active:scale-95" onClick={() => tocar(i)}>
            <Calle titulo={t.numero} dueno={guia} pie={formatearGs(niveles[i] === 0 ? t.alquileres[0]! * 2 : t.alquileres[niveles[i]!]!)}>
              <Construido nivel={niveles[i]!} color={COLORES[guia]!} className="[--casa:1.3rem]" />
            </Calle>
          </button>
        ))}
      </div>
      <p className="text-center text-[15px]">Cada casa cuesta {formatearGs(ROJOS[0]!.costoConstruccion)}</p>
    </Cuadro>
  );
}

const alAzar = (): number => 1 + Math.floor(Math.random() * 6);

function Carcel({ guia, lograr }: Props) {
  const [intento, setIntento] = useState(0);
  const [dados, setDados] = useState<[number, number] | null>(null);
  const [rodando, setRodando] = useState(false);
  const [libre, setLibre] = useState<ReactNode>(null);

  useEffect(() => {
    if (!rodando || !dados) return;
    const t = setTimeout(() => {
      setRodando(false);
      if (dados[0] === dados[1]) salir('¡Doble! Salís gratis y avanzás lo que sumaron los dados.');
      else if (intento === 3) salir(`Fue el tercer intento: pagás ${formatearGs(MULTA_CARCEL)} y avanzás igual.`);
    }, DURACION_DADOS);
    return () => clearTimeout(t);
  }, [rodando]);

  const salir = (como: ReactNode) => {
    setLibre(como);
    lograr();
  };
  const probar = () => {
    setIntento(intento + 1);
    setDados([alAzar(), alAzar()]);
    setRodando(true);
  };
  const volver = () => {
    setIntento(0);
    setDados(null);
    setLibre(null);
  };

  return (
    <Cuadro
      mensaje={
        libre ??
        (rodando
          ? 'A ver, a ver…'
          : intento > 0
            ? `No salió doble. Te quedan ${3 - intento} ${intento === 2 ? 'intento' : 'intentos'}: en la partida es uno por turno.`
            : 'Caíste preso. Seguís cobrando alquileres, pero no avanzás. ¿Cómo salís?')
      }
      acciones={
        libre ? (
          <button className="boton-suave" onClick={volver}>
            Volver a caer preso
          </button>
        ) : (
          <>
            <button className="boton-principal" disabled={rodando} onClick={probar}>
              Probar suerte con un doble
            </button>
            <button className="boton-suave" disabled={rodando} onClick={() => salir(`Pagaste ${formatearGs(MULTA_CARCEL)} y ya podés tirar.`)}>
              Pagar {formatearGs(MULTA_CARCEL)}
            </button>
            <button
              className="boton-suave"
              disabled={rodando}
              onClick={() => salir('Usaste la carta «Queda libre de la Cárcel». Si te toca una, guardala o vendela.')}
            >
              Usar la carta de la Cárcel
            </button>
          </>
        )
      }
    >
      <div className="relative grid h-32 w-44 place-items-center overflow-hidden rounded-lg bg-[#cddad5]">
        <Personaje indice={guia} gesto={libre ? 'festeja' : 'triste'} className="h-28" />
        <span
          className={`absolute inset-0 flex justify-between px-2 transition-transform duration-500 ${libre ? '-translate-y-full' : ''}`}
          aria-hidden
        >
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className="h-full w-2.5 rounded-full bg-[#5c7470]" />
          ))}
        </span>
      </div>
      {dados && (
        <div className="flex h-13 items-center">
          <Dados key={intento} caras={dados} className="[--lado-dado:2.1rem]" />
        </div>
      )}
    </Cuadro>
  );
}

const DEUDA = 80_000;
const PROPIAS = [15, 11] as const;

function Deber({ guia, lograr }: Props) {
  const [hipotecadas, setHipotecadas] = useState<number[]>([]);
  const inicial = 15_000;
  const plata = inicial + hipotecadas.reduce((s, t) => s + valorHipoteca(tituloDe(t).precio), 0);
  const alcanza = plata >= DEUDA;
  const hipotecar = (t: number) => {
    const nuevas = [...hipotecadas, t];
    setHipotecadas(nuevas);
    if (nuevas.length === PROPIAS.length) lograr();
  };
  return (
    <Cuadro
      mensaje={
        alcanza ? (
          <>
            ¡Zafaste! Una calle hipotecada no cobra alquiler. Para recuperarla devolvés lo que te dieron más un 10 %. Si
            ni así te alcanza, <b>quebrás</b> y tus bienes pasan a quien le debías.
          </>
        ) : (
          <>
            Tenés que pagar <b>{formatearGs(DEUDA)}</b> y no te alcanza. Tocá tus propiedades para <b>hipotecarlas</b>: el
            banco te da la mitad de lo que valen.
          </>
        )
      }
      acciones={
        hipotecadas.length > 0 && (
          <button className="boton-suave" onClick={() => setHipotecadas([])}>
            Empezar de nuevo
          </button>
        )
      }
    >
      <div className="flex w-full items-end justify-center gap-3">
        {PROPIAS.map((t) => {
          const hipotecada = hipotecadas.includes(t);
          return (
            <button
              key={t}
              className={`flex min-w-0 justify-center transition active:scale-95 ${hipotecada ? 'opacity-55' : ''}`}
              disabled={hipotecada}
              onClick={() => hipotecar(t)}
            >
              <Calle titulo={t} dueno={guia} pie={hipotecada ? 'Hipotecada' : `Te dan ${formatearGs(valorHipoteca(tituloDe(t).precio))}`}>
                {tituloDe(t).tipo === 'transporte' && <Icono de={`t${t}`} className="w-7 text-white" />}
              </Calle>
            </button>
          );
        })}
      </div>
      <Plata monto={plata} nota={alcanza ? '¡Alcanza!' : `Faltan ${formatearGs(DEUDA - plata)}`} />
    </Cuadro>
  );
}

export const ESCENAS: readonly { titulo: string; Escena: ComponentType<Props> }[] = [
  { titulo: 'De qué se trata', Escena: Objetivo },
  { titulo: 'Tirá los dados y avanzá', Escena: Avanzar },
  { titulo: 'Comprá las calles libres', Escena: Comprar },
  { titulo: 'Peleá en las subastas', Escena: Subastar },
  { titulo: 'Reclamá tu alquiler', Escena: Cobrar },
  { titulo: 'Construí casas y hoteles', Escena: Construir },
  { titulo: 'Salí de la Cárcel', Escena: Carcel },
  { titulo: 'Si te quedás sin plata', Escena: Deber },
];
