import { type CSSProperties, useEffect, useRef, useState } from 'react';
import type { Suceso } from './conexion';
import { miles } from './textos';
import { porCasilla, type Ubicacion } from './ubicaciones';

/** Dinero que cambia de manos. */
interface Cobro {
  id: number;
  /** Quienes pagan, o vacío si es el banco. */
  de: string[];
  /** Quien cobra, o `null` si es el banco. */
  a: string | null;
  /** Lo que pone cada uno. */
  monto: number;
  /** Quien compra también gasta, pero contento. */
  compra: boolean;
}

const COMPRAS = ['compra', 'construcción', 'levantar hipoteca', 'trato'];
/** Lo que se ve cada cobro (ver `ficha-cobro` en estilos/fichas.css). */
const DURACION = 2_000;
/** Si se juntan más, los más viejos no se muestran: ya son noticia vieja. */
const MAXIMO = 4;

function cobrosDe(sucesos: Suceso[]): Cobro[] {
  const cobros: Cobro[] = [];
  for (const { id, evento } of sucesos) {
    if (evento.tipo !== 'pago') continue;
    const { de, a, monto, motivo } = evento;
    const anterior = cobros.at(-1);
    // «Cada jugador te da»: varios le pagan lo mismo a uno, y se muestra todo junto.
    if (motivo === 'carta' && de && a && anterior?.a === a && anterior.de.length > 0 && anterior.monto === monto) anterior.de.push(de);
    else cobros.push({ id, de: de ? [de] : [], a, monto, compra: COMPRAS.includes(motivo) });
  }
  return cobros;
}

/** El cobro que se está mostrando. Si se juntan varios, van uno tras otro. */
export function useCobro(historia: Suceso[]): Cobro | undefined {
  const visto = useRef(historia.at(-1)?.id ?? -1);
  const [cola, setCola] = useState<Cobro[]>([]);
  useEffect(() => {
    const nuevos = cobrosDe(historia.filter((s) => s.id > visto.current));
    visto.current = historia.at(-1)?.id ?? visto.current;
    if (nuevos.length > 0) setCola((c) => [...c, ...nuevos].slice(-MAXIMO));
  }, [historia]);

  const cobro = cola[0];
  useEffect(() => {
    if (!cobro) return;
    const t = setTimeout(() => setCola((c) => c.filter((x) => x.id !== cobro.id)), DURACION);
    return () => clearTimeout(t);
  }, [cobro?.id]);
  return cobro;
}

/** El banco está en el medio del tablero. */
const BANCO: Ubicacion = { x: 50, y: 50, escala: 1 };
/** Medidas aproximadas de un cartel y de medio personaje, en porcentaje del tablero. */
const CARTEL = { ancho: 23, alto: 7 };
const MEDIO_PERSONAJE = 6.6;

interface Cartel {
  x: number;
  y: number;
  texto: string;
  gana: boolean;
}

/** Un cartel por cada casilla donde alguien paga o cobra, en el lugar libre más cercano a su cabeza. */
function cartelesDe({ de, a, monto }: Cobro, ubicaciones: ReadonlyMap<string, Ubicacion>, casilla: (id: string) => number): Cartel[] {
  const carteles: Cartel[] = [];
  const poner = (ids: string[], texto: string, gana: boolean) => {
    const lugares = ids.flatMap((id) => ubicaciones.get(id) ?? []);
    if (lugares.length === 0) return;
    const centro = lugares.reduce((suma, u) => suma + u.x, 0) / lugares.length;
    const x = Math.min(Math.max(centro, 1 + CARTEL.ancho / 2), 99 - CARTEL.ancho / 2);
    const arriba = Math.min(...lugares.map((u) => u.y)) - MEDIO_PERSONAJE - CARTEL.alto / 2;
    const abajo = Math.max(...lugares.map((u) => u.y)) + MEDIO_PERSONAJE + CARTEL.alto / 2;
    const alturas = [0, 1, 2, 3].flatMap((n) => [arriba - n * CARTEL.alto, abajo + n * CARTEL.alto]);
    const libre = (y: number) =>
      y > 4 && y < 96 && !carteles.some((c) => Math.abs(c.x - x) < CARTEL.ancho && Math.abs(c.y - y) < CARTEL.alto);
    carteles.push({ x, y: alturas.find(libre) ?? arriba, texto, gana });
  };
  for (const ids of porCasilla(de, casilla).values()) poner(ids, `−Gs. ${miles(monto)}${ids.length > 1 ? ' c/u' : ''}`, false);
  if (a) poner([a], `+Gs. ${miles(monto * Math.max(1, de.length))}`, true);
  return carteles;
}

/** Cuánto se cobra y se paga, sobre cada personaje, y la plata que va de uno a otro. */
export function CobroEnVuelo({ cobro, ubicaciones, casilla }: { cobro: Cobro; ubicaciones: ReadonlyMap<string, Ubicacion>; casilla: (id: string) => number }) {
  // Queda donde pasó, aunque después alguien siga caminando.
  const [{ carteles, vuelos }] = useState(() => {
    const hasta = (cobro.a && ubicaciones.get(cobro.a)) || BANCO;
    const desde = cobro.de.length > 0 ? cobro.de.map((id) => ubicaciones.get(id) ?? BANCO) : [BANCO];
    return { carteles: cartelesDe(cobro, ubicaciones, casilla), vuelos: desde.map((d) => ({ desde: d, hasta })) };
  });
  const piezas = vuelos.length > 1 ? 2 : cobro.monto >= 100_000 ? 7 : cobro.monto >= 25_000 ? 5 : 3;
  return (
    <>
      {vuelos.flatMap(({ desde, hasta }, v) =>
        Array.from({ length: piezas }, (_, i) => (
          <span
            key={`${v}-${i}`}
            className="ficha-plata"
            style={
              {
                left: `${desde.x}%`,
                top: `${desde.y}%`,
                '--dx': `${hasta.x - desde.x}cqw`,
                '--dy': `${hasta.y - desde.y}cqw`,
                '--giro': `${((i * 67) % 50) - 25}deg`,
                '--espera': `${i * 70}ms`,
              } as CSSProperties
            }
          >
            <Plata moneda={i % 3 === 1} />
          </span>
        )),
      )}
      {carteles.map((c) => (
        <span key={`${c.x} ${c.y}`} className={`ficha-cobro font-rotulo ${c.gana ? 'gana text-[#0f9a53]' : 'text-alerta'}`} style={{ left: `${c.x}%`, top: `${c.y}%` }}>
          {c.texto}
        </span>
      ))}
    </>
  );
}

function Plata({ moneda }: { moneda: boolean }) {
  return moneda ? (
    <svg viewBox="0 0 40 40" className="w-[72%]">
      <circle cx="20" cy="20" r="17" fill="#ffc83a" stroke="#8a5a00" strokeWidth="3" />
      <circle cx="20" cy="20" r="11" fill="none" stroke="#fff3c4" strokeWidth="3" />
    </svg>
  ) : (
    <svg viewBox="0 0 60 34" className="w-full">
      <rect x="2" y="2" width="56" height="30" rx="4" fill="#2bd98e" stroke="#024f48" strokeWidth="3" />
      <rect x="8" y="8" width="44" height="18" rx="2" fill="none" stroke="#eafff5" strokeWidth="2" />
      <circle cx="30" cy="17" r="7" fill="#eafff5" />
    </svg>
  );
}
