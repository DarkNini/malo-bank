import { type Carta, CARTAS, type Mazo } from '@malo-bank/shared';
import { type CSSProperties, useEffect, useId, useState } from 'react';
import type { Suceso } from './conexion';
import { usePartida } from './contexto';
import { centro, lugar } from './geometria';
import apostala from './imagenes/apostala.webp';
import bache from './imagenes/bache.webp';
import estafa from './imagenes/estafa.webp';
import reversoCaja from './imagenes/reverso-caja.webp';
import reversoCuenta from './imagenes/reverso-cuenta.webp';
import santoTomas from './imagenes/santo-tomas.webp';
import { NOMBRE_MAZO, textoEfecto } from './textos';

/** Lo que queda la carta en el medio, contando el salto. Si antes alguien tira, se guarda ahí. */
const EN_MESA = 6_500;
/** Lo que tarda en volver (ver `guardar-carta` en centro.css). */
const GUARDAR = 800;

const IMAGENES: Record<NonNullable<Carta['imagen']>, string> = { estafa, apostala, bache, santoTomas };
const REVERSOS: Record<Mazo, string> = { caja: reversoCaja, cuenta: reversoCuenta };
const TINTA: Record<Mazo, string> = { caja: '#1c7f4b', cuenta: '#1b5a9e' };

type CartaVista = Extract<Suceso['evento'], { tipo: 'carta' }> & { id: number };

/** El dorso de cada mazo: un chanchito para la Caja de Ahorro y un cheque para la Cuenta Corriente. */
function Dorso({ mazo }: { mazo: Mazo }) {
  const recorte = useId();
  const [arriba, abajo] = mazo === 'caja' ? ['CAJA DE', 'AHORRO'] : ['CUENTA', 'CORRIENTE'];
  return (
    <svg viewBox="0 0 180 120" preserveAspectRatio="none" className="block size-full" aria-hidden>
      {/* El dibujo termina debajo del borde blanco, para que no asome por fuera de las esquinas redondeadas. */}
      <clipPath id={recorte}>
        <rect x="2" y="2" width="176" height="116" rx="10" />
      </clipPath>
      <image href={REVERSOS[mazo]} width="180" height="120" preserveAspectRatio="none" clipPath={`url(#${recorte})`} />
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
