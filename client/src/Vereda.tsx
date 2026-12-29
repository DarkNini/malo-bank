import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { Caminata, CUERPOS, Personaje } from './piezas';

/** Todo se mide en `cqw`: el ancho del dibujo de la fachada, que crece y se achica con ellos. */
const ALTO = 17;
/** Los dibujos de la caminata miden 320 × 382, y los de frente, 264 × 382. */
const ANCHO = (ALTO * 320) / 382;
/** Un carril para cada uno: el que pisa más abajo pasa por delante. */
const CARRILES = [2.4, 4.6, 1.3, 3.5, 5.6, 0.5];
/**
 * Lo que avanza cada uno en una vuelta de sus 4 dibujos, en anchos de dibujo: es la distancia entre las
 * puntas de sus pies al dar el paso. Con esa velocidad los pies no patinan.
 */
const ZANCADAS = [0.79, 0.58, 0.73, 0.69, 0.86, 0.68];
/** Segundos de cada vuelta de la caminata: paso de paseo, más lento que en el tablero. */
const VUELTA = 0.9;

/** Dónde se paran a charlar, de a dos, y a qué distancia del medio se pone cada uno. */
const LUGARES = [20, 50, 80];
const SEPARACION = 6.5;
/** Hasta acá caminan para que no se los vea entrar ni salir. */
const BORDES = { '1': 100 + ANCHO, '-1': -ANCHO };

/** Habla primero el que llega, y después se turnan. */
const CHARLAS = [
  ['¿Me prestás para la luz?', '¿Otra vez, che?', 'La última, te juro.'],
  ['¿Un tereré?', '¡Dale! ¿Quién ceba?', 'El que perdió ayer.'],
  ['Me debés el alquiler.', '¿Quién? ¿Yo?', 'Sí, vos. No mires atrás.'],
  ['¡Mba’éichapa!', '¡Iporã! ¿Y vos?', 'Acá, juntando para Palma.'],
  ['Caí en Mcal. López…', '¿Con hotel?', 'Con hotel.', 'Uh, mis condolencias.'],
  ['¿Me vendés Calle Estrella?', 'Ni loco, kape.', '¿Y si pongo la chipa?', 'Hablemos.'],
  ['¡Qué calor, che!', 'Y eso que es de noche.'],
  ['¿Y el colectivo?', 'Ya viene, dice.', '¿Quién dice?', 'Él, ayer.'],
  ['Hipotequé todo.', '¿El termo también?', '¡El termo jamás!'],
  ['Hoy pagás vos.', 'Ayer también pagué yo.', 'Y qué lindo te quedó.'],
  ['Me salió la cuenta de ANDE.', '¿Mucho?', 'Apagué hasta la luna.'],
  ['Cuatro casas y nadie cae.', 'Poné chipa en la puerta.'],
];

type Rumbo = 1 | -1;
interface Paseante {
  pose: 'fuera' | 'camina' | 'parado';
  rumbo: Rumbo;
}
/** Una charla: el primero llega y espera, y el segundo viene del otro lado. */
interface Cita {
  lugar: number;
  rumbo: Rumbo;
  primero: number;
  segundo?: number;
  terminada?: boolean;
}
interface Globo {
  texto: string;
  quien: number;
  /** De qué lado de la charla está el que habla. */
  lado: Rumbo;
}

const entre = (desde: number, hasta: number) => desde + Math.random() * (hasta - desde);
const mezclar = <T,>(lista: readonly T[]) => lista.map((v) => [Math.random(), v] as const).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

/**
 * Pone a pasear a los personajes. Tanto caminar como esperar son animaciones del navegador: no hay cuentas
 * en cada cuadro, y se pausan o se cortan todas juntas. Devuelve cómo cortarlas.
 */
function pasear(cuerpos: HTMLElement[], mostrar: (i: number, p: Paseante) => void, decir: (lugar: number, globo: Globo | null) => void) {
  const vivas = new Set<Animation>();
  const citas = new Set<Cita>();
  let charlas: string[][] = [];

  const animar = async (i: number, cuadros: Keyframe[] | null, ms: number) => {
    const animacion = cuerpos[i]!.animate(cuadros, ms);
    vivas.add(animacion);
    if (document.hidden) animacion.pause();
    await animacion.finished;
    vivas.delete(animacion);
  };
  const esperar = (i: number, ms: number) => animar(i, null, ms);

  const caminar = async (i: number, desde: number, hasta: number) => {
    const en = (x: number) => `translateX(${x}cqw)`;
    mostrar(i, { pose: 'camina', rumbo: hasta > desde ? 1 : -1 });
    cuerpos[i]!.style.transform = en(hasta);
    const velocidad = (ZANCADAS[i]! * ANCHO) / VUELTA;
    await animar(i, [{ transform: en(desde) }, { transform: en(hasta) }], (Math.abs(hasta - desde) / velocidad) * 1000);
  };

  const charlar = async (cita: Cita, i: number) => {
    if (charlas.length === 0) charlas = mezclar(CHARLAS);
    await esperar(i, 350);
    for (const [n, texto] of charlas.pop()!.entries()) {
      const responde = n % 2 === 1;
      decir(cita.lugar, { texto, quien: responde ? cita.primero : i, lado: responde ? (-cita.rumbo as Rumbo) : cita.rumbo });
      await esperar(i, 1_300 + texto.length * 45);
      decir(cita.lugar, null);
      await esperar(i, 250);
    }
  };

  /** A quién va a ver: a alguien que esté solo o, si no hay, se para en un lugar libre. A veces pasa de largo. */
  const citar = (i: number): Cita | null => {
    const solo = [...citas].find((c) => c.segundo === undefined && !c.terminada);
    if (solo) {
      solo.segundo = i;
      return solo;
    }
    const libres = LUGARES.map((_, n) => n).filter((n) => ![...citas].some((c) => c.lugar === n));
    if (libres.length === 0 || Math.random() < 0.15) return null;
    const cita: Cita = { lugar: mezclar(libres)[0]!, rumbo: Math.random() < 0.5 ? 1 : -1, primero: i };
    citas.add(cita);
    return cita;
  };

  const vivir = async (i: number, demora: number) => {
    await esperar(i, demora);
    for (;;) {
      const cita = citar(i);
      const invitado = cita?.segundo === i;
      const rumbo = (cita ? (invitado ? -cita.rumbo : cita.rumbo) : Math.random() < 0.5 ? 1 : -1) as Rumbo;
      let x = BORDES[`${-rumbo as Rumbo}`];
      if (cita) {
        const punto = LUGARES[cita.lugar]! - rumbo * SEPARACION;
        await caminar(i, x, punto);
        x = punto;
        mostrar(i, { pose: 'parado', rumbo });
        if (invitado) {
          await charlar(cita, i);
        } else {
          // Espera compañía un rato; si alguien ya está viniendo, lo que haga falta.
          for (let n = 0; !cita.terminada && (n < 16 || cita.segundo !== undefined); n++) await esperar(i, 500);
        }
        cita.terminada = true;
        await esperar(i, entre(100, 900));
        citas.delete(cita);
      }
      // Casi siempre sigue de largo; cada tanto pega la vuelta.
      const salida = (cita && Math.random() < 0.25 ? -rumbo : rumbo) as Rumbo;
      await caminar(i, x, BORDES[`${salida}`]);
      mostrar(i, { pose: 'fuera', rumbo });
      await esperar(i, entre(1_000, 6_000));
    }
  };

  // Entran de a uno y cada vez en otro orden. Al cortar, la animación avisa con un error y ahí termina todo.
  mezclar(cuerpos.map((_, i) => i)).forEach((i, orden) => void vivir(i, 500 + orden * 1_900 + entre(0, 700)).catch(() => undefined));

  const segunPestana = () => vivas.forEach((a) => (document.hidden ? a.pause() : a.play()));
  document.addEventListener('visibilitychange', segunPestana);
  return () => {
    document.removeEventListener('visibilitychange', segunPestana);
    vivas.forEach((a) => a.cancel());
  };
}

const TODOS = CUERPOS.map((_, i) => i);

function Paseo() {
  const cuerpos = useRef<HTMLDivElement[]>([]);
  const [paseantes, setPaseantes] = useState<Paseante[]>(TODOS.map(() => ({ pose: 'fuera', rumbo: 1 })));
  const [globos, setGlobos] = useState<(Globo | null)[]>(LUGARES.map(() => null));

  useEffect(
    () =>
      pasear(
        cuerpos.current,
        (i, p) => setPaseantes((todos) => todos.with(i, p)),
        (lugar, globo) => setGlobos((todos) => todos.with(lugar, globo)),
      ),
    [],
  );

  const habla = (i: number) => globos.some((g) => g?.quien === i);
  return (
    <div className="vereda pointer-events-none absolute inset-0" style={{ '--vuelta': `${VUELTA}s` } as CSSProperties} aria-hidden>
      {paseantes.map(({ pose, rumbo }, i) => (
        <div
          key={i}
          ref={(el) => void (el && (cuerpos.current[i] = el))}
          className="paseante"
          style={{ width: `${ANCHO}cqw`, bottom: `${CARRILES[i]}cqw`, zIndex: Math.round(60 - CARRILES[i]! * 10) }}
        >
          {pose === 'camina' && <Caminata indice={i} haciaIzquierda={rumbo < 0} />}
          {pose === 'parado' && (
            <div className="parado">
              <img src={CUERPOS[i]} alt="" draggable={false} className={`personaje ${habla(i) ? 'habla' : 'respira'}`} style={{ animationDelay: `${i * -0.7}s` }} />
            </div>
          )}
        </div>
      ))}
      {globos.map(
        (g, lugar) =>
          g && (
            <p
              key={g.texto}
              className="globo"
              style={{ left: `${LUGARES[lugar]}cqw`, bottom: `${CARRILES[g.quien]! + ALTO + 1.9}cqw`, '--punta': `${g.lado * SEPARACION}cqw` } as CSSProperties}
            >
              {g.texto}
            </p>
          ),
      )}
    </div>
  );
}

/** Los personajes pasean por la vereda del banco y charlan de a dos. Con menos movimiento, quedan parados en fila. */
export function Vereda() {
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) return <Paseo />;
  return (
    <div className="absolute bottom-[3%] left-[5%] flex gap-2" aria-hidden>
      {TODOS.map((i) => (
        <Personaje key={i} indice={i} className="h-18 lg:h-[clamp(6rem,17vh,11rem)]" />
      ))}
    </div>
  );
}
