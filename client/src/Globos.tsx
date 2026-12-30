import type { Jugador } from '@malo-bank/shared';
import { useEffect, useState } from 'react';
import { useSonido } from './EscenasComun';
import { porCasilla, type Ubicacion } from './ubicaciones';

/** Lo que se dicen dos personajes: uno habla y el otro contesta. */
type Charla = readonly [string, string?];

const CHARLAS: Charla[] = [
  ['¿Quién trajo el tereré?', 'Yo traje la guampa nomás.'],
  ['¡Nde, qué calor!', 'Y eso que estamos a la sombra.'],
  ['¿Te sobra un billete?', 'Me sobran cuentas, socio.'],
  ['¿Comprás o mirás nomás?', 'Miro con ganas de comprar.'],
  ['¿Querés una chipa?', 'Si invitás vos, dos.'],
  ['¡Qué caro está todo!', 'Y vos subiendo el alquiler…'],
  ['Acá falta un árbol.', 'Plantá un lapacho, pues.'],
  ['¿Viniste en colectivo?', 'En dados, llega más rápido.'],
  ['Prestame para el pasaje.', 'Andá a pie, hace bien.'],
  ['¿Hacemos una vaquita?', 'Poné vos y yo aplaudo.'],
  ['Mañana te pago.', 'Eso me dijiste ayer.'],
  ['¿Quién va ganando?', 'El banco, como siempre.'],
  ['¿Siesta o negocios?', 'Siesta. Después vemos.'],
  ['¿Adelgazaste?', 'Yo no, mi billetera.'],
  ['¿Llueve hoy?', 'Si lavaste el auto, seguro.'],
  ['Correte, que no entro.', 'Comprate tu vereda.'],
  ['Linda casilla, ¿no?', 'Linda, hasta que te cobran.'],
  ['¡Qué tráfico hay acá!', 'Es hora pico, paciencia.'],
  ['¿Sopa o chipa guasu?', 'Las dos, no me hagas elegir.'],
  ['¿Qué hacés por acá?', 'Me trajeron los dados.'],
  ['¿Un truco después?', 'Dale, pero sin plata.'],
  ['Vos tirás muy despacio.', 'Es que les hablo a los dados.'],
];

/** Quien está de visita carga un poco al preso, que le contesta. */
const VISITAS: Charla[] = [
  ['¿Te traigo una chipa?', 'Traeme un doble, mejor.'],
  ['¡Linda tu pieza!', 'Te la alquilo, si querés.'],
  ['Sonreí para la foto.', 'Ja, ja. Qué risa…'],
  ['Yo vengo de visita nomás.', 'Eso dije yo también…'],
  ['¿Y qué tal el menú?', 'Fideo sin salsa, otra vez.'],
  ['Todos te mandan saludos.', 'Que manden 25.000.'],
  ['¿Tenés señal ahí?', 'Cuatro barras… de hierro.'],
  ['¡Qué lindo día hace!', 'No me cuentes, pues…'],
  ['¿Te guardo el lugar?', 'Guardame tereré, mejor.'],
  ['¡Fuerza, ya vas a salir!', 'Prestame 25.000 y salgo.'],
];

const PRESOS: Charla[] = [
  ['¿Cuánto te falta?', 'Un doble. ¿Y a vos?'],
  ['¿Y vos por qué caíste?', 'Por los dados, como todos.'],
  ['¿Hacemos un túnel?', '¿Con qué? ¿Con la cuchara?'],
  ['Mi cama es una piedra…', 'La mía ni es cama…'],
  ['¿Quién ronca acá?', 'Vos, toda la siesta.'],
  ['Extraño el tereré…', 'Y yo, la vereda…'],
];

const PRESO_SOLO: Charla[] = [
  ['Un doble nomás pido…'],
  ['Quiero mi tereré…'],
  ['¿Nadie me visita?'],
  ['25.000 y salgo, pues…'],
  ['Extraño la vereda…'],
  ['Acá ni siesta se puede…'],
];

/** Lo que queda por decir de cada lista: nada se repite hasta que se dijo todo. */
const quedan = new Map<Charla[], Charla[]>();
function sacar(charlas: Charla[]): Charla {
  const sinDecir = quedan.get(charlas) ?? [];
  const lista = sinDecir.length > 0 ? sinDecir : charlas;
  const charla = lista[Math.floor(Math.random() * lista.length)]!;
  quedan.set(charlas, lista.filter((c) => c !== charla));
  return charla;
}

const alAzar = <T,>(lista: T[]): T => lista[Math.floor(Math.random() * lista.length)]!;

interface Dicho {
  jugador: string;
  texto: string;
}

/** Elige quiénes hablan en una casilla y qué se dicen. */
function charlar(grupo: Jugador[]): Dicho[] {
  const uno = alAzar(grupo);
  const otros = grupo.filter((j) => j !== uno);
  // Si hay presos y visitas, siempre empieza una visita y contesta un preso.
  const presos = grupo.filter((j) => j.preso);
  const visitas = grupo.filter((j) => !j.preso);
  const [habla, contesta, charlas] =
    presos.length === 0
      ? [uno, alAzar(otros), CHARLAS]
      : visitas.length > 0
        ? [alAzar(visitas), alAzar(presos), VISITAS]
        : otros.length > 0
          ? [uno, alAzar(otros), PRESOS]
          : [uno, uno, PRESO_SOLO];
  const [frase, respuesta] = sacar(charlas);
  return [{ jugador: habla.id, texto: frase }, ...(respuesta ? [{ jugador: contesta.id, texto: respuesta }] : [])];
}

const ESPERA = 1_500;
const LECTURA = 2_600;
const PAUSA = 8_000;

/**
 * Los que coinciden en una casilla charlan, de a uno por vez. Devuelve lo que se está diciendo.
 * `tranquilo` es que nadie camina, no hay subasta y no se está leyendo nada.
 */
export function useCharla(jugadores: Jugador[], casilla: (id: string) => number, tranquilo: boolean): Dicho | null {
  const [dicho, setDicho] = useState<Dicho | null>(null);
  const grupos = [...porCasilla(jugadores, (j) => casilla(j.id)).values()]
    // Un preso se queja aunque esté solo.
    .filter((g) => g.length > 1 || g[0]!.preso);
  const clave = tranquilo ? grupos.map((g) => g.map((j) => j.id + (j.preso ? '#' : '')).join()).join('|') : '';

  useEffect(() => {
    if (!clave) return;
    let t: ReturnType<typeof setTimeout>;
    const empezar = () => decir(charlar(alAzar(grupos)));
    const decir = ([ahora, ...despues]: Dicho[]) => {
      setDicho(ahora ?? null);
      t = ahora ? setTimeout(decir, LECTURA, despues) : setTimeout(empezar, PAUSA);
    };
    t = setTimeout(empezar, ESPERA);
    return () => {
      clearTimeout(t);
      setDicho(null);
    };
    // Se empieza de nuevo cuando cambia quién está con quién, no en cada cambio de la partida.
  }, [clave]);
  return dicho;
}

/** Los globitos van siempre del lado del medio, para no tapar los nombres de las casillas. */
const BORDE = 13.5;
const YA = [0];

export function Globo({ texto, x, y, escala }: Ubicacion & { texto: string }) {
  useSonido('globo', YA);
  const abajo = y < 40;
  const cabeza = `var(--ancho-ficha) * ${escala * 0.8} + 1cqw`;
  const alto = `max(${BORDE}%, calc(${abajo ? y : 100 - y}% + ${cabeza}))`;
  const vertical = abajo ? { top: alto } : { bottom: alto };
  const horizontal =
    x < 33 ? { left: `max(${BORDE}%, ${x - 4}%)` } : x > 67 ? { right: `max(${BORDE}%, ${96 - x}%)` } : { left: `${x}%`, translate: '-50%' };
  return (
    <>
      <span className={`ficha-globo ${abajo ? 'origin-top' : 'origin-bottom'}`} style={{ ...vertical, ...horizontal }}>
        {texto}
      </span>
      <span className={`ficha-cola ${abajo ? '' : 'invertida'}`} style={{ ...vertical, left: `clamp(${BORDE + 2.5}%, ${x}%, ${97.5 - BORDE}%)` }} />
    </>
  );
}
