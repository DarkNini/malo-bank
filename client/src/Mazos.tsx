import { type Carta, CARTAS, type Mazo } from '@malo-bank/shared';
import { type CSSProperties, useEffect, useState } from 'react';
import type { Suceso } from './conexion';
import { usePartida } from './contexto';
import { centro, lugar } from './geometria';
import estafa from './imagenes/estafa.webp';
import { NOMBRE_MAZO, textoEfecto } from './textos';

/** Lo que queda la carta en el medio, contando el salto. Si antes alguien tira, se guarda ahí. */
const EN_MESA = 6_500;
/** Lo que tarda en volver (ver `guardar-carta` en centro.css). */
const GUARDAR = 800;

const IMAGENES: Record<NonNullable<Carta['imagen']>, string> = { estafa };
const TINTA: Record<Mazo, string> = { caja: '#1c7f4b', cuenta: '#1b5a9e' };

/** Rayitas en diagonal del dorso. */
const RAYAS = Array.from({ length: 13 }, (_, i) => `M${i * 20 - 90} 120l120-120`).join('');

type CartaVista = Extract<Suceso['evento'], { tipo: 'carta' }> & { id: number };

/** El dorso de cada mazo: un chanchito para la Caja de Ahorro y un cheque para la Cuenta Corriente. */
function Dorso({ mazo }: { mazo: Mazo }) {
  const [arriba, abajo] = mazo === 'caja' ? ['CAJA DE', 'AHORRO'] : ['CUENTA', 'CORRIENTE'];
  return (
    <svg viewBox="0 0 180 120" preserveAspectRatio="none" className="block size-full" aria-hidden>
      <rect x="3" y="3" width="174" height="114" rx="9" fill={TINTA[mazo]} />
      <path d={RAYAS} stroke="#fff" strokeWidth="5" opacity=".07" />
      <rect x="11" y="11" width="158" height="98" rx="5" fill="none" stroke="#fff" strokeWidth="1.2" opacity=".55" />
      {mazo === 'caja' ? (
        <g stroke="#0c4a2b" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
          <circle cx="88" cy="16.5" r="8" fill="#ffc83a" />
          <path d="M88 12.5v8" />
          <path d="M72 53v8h8v-6m16 0v6h8v-8" fill="#f2a3b4" />
          <path d="M61 41c0-10 11-16 25-16 7 0 13 1.5 17 4l8-4-1.5 8c2 2 3.5 4 4 6h5v9h-6c-4 6-13 9.5-24 9.5-15 0-27.5-6-27.5-16.5Z" fill="#f7b9c6" />
          <path d="M61.5 38c-5 1-8-2-6-5s5 0 3 3" fill="none" />
          <path d="M81 28.5h13" strokeWidth="3" />
          <circle cx="106" cy="37" r="1.6" fill="#0c4a2b" stroke="none" />
          <path d="M116 42v2" />
        </g>
      ) : (
        <g transform="rotate(-6 90 37)" stroke="#0f3766" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
          <rect x="56" y="18" width="68" height="38" rx="3" fill="#fff" />
          <path d="M56 27h68" strokeWidth="6" stroke="#ffc83a" strokeLinecap="butt" />
          <rect x="56" y="18" width="68" height="38" rx="3" fill="none" />
          <path d="M63 37h26M63 43h18" />
          <path d="M94 48c4-9 7-9 6-3s3 5 5 0 4-3 4 1 4 2 7-1" fill="none" stroke="#c8321f" />
        </g>
      )}
      <g className="font-rotulo" fill="#fff" textAnchor="middle" fontSize="23">
        <text x="90" y="82">{arriba}</text>
        <text x="90" y="102">{abajo}</text>
      </g>
      <rect x="3" y="3" width="174" height="114" rx="9" fill="none" stroke="#fff" strokeWidth="6" />
    </svg>
  );
}

/** Los dos mazos boca abajo: Cuenta Corriente arriba a la izquierda y Caja de Ahorro abajo a la derecha. */
export function Mazos() {
  return (['cuenta', 'caja'] as const).map((mazo) => (
    <div key={mazo} className={`mazo de-${mazo}`} role="img" aria-label={`Mazo de ${NOMBRE_MAZO[mazo]}`}>
      {[4, 3, 2, 1].map((n) => (
        <span key={n} style={{ '--n': n } as CSSProperties} />
      ))}
      <Dorso mazo={mazo} />
    </div>
  ));
}

/**
 * Las cartas que están fuera de su mazo: la del medio (`enMedio`) y, si salió otra detrás, la que va volviendo.
 * `vistos` incluye el suceso en curso, así la carta salta apenas llega el personaje.
 */
export function useCartas(vistos: Suceso[]) {
  // Al entrar a la partida, las cartas viejas ya están guardadas.
  const [guardada, setGuardada] = useState(() => vistos.at(-1)?.id ?? -1);
  const [leida, setLeida] = useState(-1);
  const afuera = vistos.flatMap(({ id, evento }): CartaVista[] => (evento.tipo === 'carta' && id > guardada ? [{ ...evento, id }] : []));
  const ultima = afuera.at(-1);
  const sigue = ultima && ultima.id > leida && !vistos.some((s) => s.id > ultima.id && s.evento.tipo === 'dados');
  return { afuera, enMedio: sigue ? ultima.id : null, leer: setLeida, guardar: setGuardada };
}

/** Una carta que salta de su mazo, se da vuelta y queda grande en el medio. Al terminar vuelve al fondo del mazo. */
export function CartaEnMesa({
  carta: { id, mazo, carta, jugador },
  vuelve,
  leer,
  guardar,
}: {
  carta: CartaVista;
  vuelve: boolean;
  leer: (id: number) => void;
  guardar: (id: number) => void;
}) {
  const { nombre, posiciones, actual } = usePartida();
  const { texto, efecto, imagen } = CARTAS[mazo][carta]!;
  // Si se juega tan rápido que ya pasó, no llega a salir del mazo.
  const [tarde] = useState(vuelve);
  useEffect(() => {
    const t = setTimeout(() => (vuelve ? guardar(id) : leer(id)), vuelve ? GUARDAR : EN_MESA);
    return () => clearTimeout(t);
  }, [id, vuelve, leer, guardar]);
  if (tarde) return null;

  // La de la Cárcel no vuelve: se la lleva el jugador.
  const seLaLleva = efecto.tipo === 'libreDeCarcel';
  const { fila, columna } = lugar(posiciones.get(jugador) ?? 0);
  const hasta = (n: number) => `${Math.max(-34, Math.min(34, centro(n) - 50))}cqw`;
  return (
    <article
      // El dorso se estira con la carta: con su alto se sabe cuánto achicarla para que calce en el mazo.
      ref={(el) => el?.style.setProperty('--alto', String(el.offsetHeight / el.offsetWidth))}
      // Mientras se lee va encima de los personajes; cuando el juego sigue, ellos pasan por delante.
      className={`carta de-${mazo} ${actual?.id === id ? 'z-25' : 'z-5'} ${vuelve ? (seLaLleva ? 'se-la-lleva' : 'vuelve') : ''}`}
      style={{ '--jugador-x': hasta(columna), '--jugador-y': hasta(fila), '--tinta': TINTA[mazo] } as CSSProperties}
    >
      <div className="frente">
        <h3 className="font-rotulo bg-(--tinta) py-[.9cqw] text-white">{NOMBRE_MAZO[mazo]}</h3>
        {imagen && <img src={IMAGENES[imagen]} alt="" className="aspect-[8/5] w-full object-cover object-[50%_17%] @max-[560px]:aspect-video @max-[560px]:object-[50%_27%]" />}
        <div className="flex grow flex-col justify-center gap-[1.2cqw] p-[2.2cqw] @max-[560px]:px-[4.5cqw]">
          <p>{texto}</p>
          <p className="font-rotulo text-[1.15em] text-(--tinta)">{textoEfecto(efecto)}</p>
          <p className="text-[.75em] text-gris">La sacó {nombre(jugador)}</p>
        </div>
      </div>
      <div className="dorso">
        <Dorso mazo={mazo} />
      </div>
    </article>
  );
}
