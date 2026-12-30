import { type Evento, HOTEL } from '@malo-bank/shared';
import { alPrimerGesto } from './gestos';

/**
 * Sonidos sintetizados con Web Audio: no hay archivos que descargar ni derechos de autor.
 * Cada función recibe el contexto y el momento (en segundos) en que debe empezar.
 */

const CLAVE = 'malo-bank:sonido';
let ctx: AudioContext | null = null;
let maestro: GainNode | null = null;
let activo = typeof localStorage === 'undefined' ? true : localStorage.getItem(CLAVE) !== 'no';
const oyentes = new Set<() => void>();

export const sonidoActivo = () => activo;
export function alternarSonido() {
  activo = !activo;
  localStorage.setItem(CLAVE, activo ? 'si' : 'no');
  oyentes.forEach((f) => f());
  if (activo) reproducir('ding');
}
export function suscribirSonido(f: () => void) {
  oyentes.add(f);
  return () => void oyentes.delete(f);
}

function audio() {
  if (!ctx) {
    const Clase = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Clase) return null;
    ctx = new Clase();
    maestro = ctx.createGain();
    maestro.gain.value = 0.5;
    maestro.connect(ctx.destination);
  }
  if (ctx.state !== 'running') void ctx.resume();
  return ctx;
}

if (typeof window !== 'undefined') {
  alPrimerGesto(async () => {
    // Sin permiso, `resume` queda esperando: se sigue probando con los próximos gestos.
    await audio()?.resume();
    return true;
  });
}

function tono(c: AudioContext, t: number, frec: number, dur: number, o: { tipo?: OscillatorType; vol?: number; hasta?: number } = {}) {
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = o.tipo ?? 'sine';
  osc.frequency.setValueAtTime(frec, t);
  if (o.hasta) osc.frequency.exponentialRampToValueAtTime(o.hasta, t + dur);
  const vol = o.vol ?? 0.3;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(maestro!);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function ruido(c: AudioContext, t: number, dur: number, o: { vol?: number; filtro?: number; q?: number } = {}) {
  const largo = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, largo, c.sampleRate);
  const datos = buf.getChannelData(0);
  for (let i = 0; i < largo; i++) datos[i] = Math.random() * 2 - 1;
  const fuente = c.createBufferSource();
  fuente.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = o.filtro ?? 2000;
  f.Q.value = o.q ?? 1;
  const g = c.createGain();
  g.gain.setValueAtTime(o.vol ?? 0.3, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  fuente.connect(f).connect(g).connect(maestro!);
  fuente.start(t);
}

const notas = (c: AudioContext, t: number, frecs: number[], paso: number, dur: number, o?: Parameters<typeof tono>[4]) =>
  frecs.forEach((f, i) => tono(c, t + i * paso, f, dur, o));

export type Sonido =
  | 'dados' | 'paso' | 'salida' | 'carta' | 'preso' | 'libre' | 'cobro' | 'pago' | 'compra' | 'subasta'
  | 'oferta' | 'sinOfertas' | 'alquiler' | 'construir' | 'hipoteca' | 'trato' | 'quiebra' | 'turno' | 'fin' | 'ding'
  | 'globo' | 'reja' | 'alarma' | 'martillo';

const sintesis: Record<Sonido, (c: AudioContext, t: number) => void> = {
  dados(c, t) {
    for (let i = 0; i < 7; i++) ruido(c, t + i * 0.07 + Math.random() * 0.03, 0.05, { filtro: 1500 + Math.random() * 2500, q: 3, vol: 0.4 });
    tono(c, t + 0.55, 180, 0.12, { tipo: 'triangle', vol: 0.25, hasta: 120 });
  },
  paso: (c, t) => tono(c, t, 520, 0.05, { tipo: 'triangle', vol: 0.12 }),
  salida(c, t) {
    notas(c, t, [659, 784, 988, 1319], 0.08, 0.25, { tipo: 'triangle', vol: 0.25 });
  },
  carta(c, t) {
    ruido(c, t, 0.18, { filtro: 3500, q: 0.7, vol: 0.35 });
    tono(c, t + 0.15, 880, 0.15, { vol: 0.15 });
  },
  preso(c, t) {
    tono(c, t, 300, 0.6, { tipo: 'sawtooth', vol: 0.2, hasta: 70 });
    ruido(c, t + 0.5, 0.2, { filtro: 600, vol: 0.5 });
    tono(c, t + 0.55, 90, 0.3, { tipo: 'square', vol: 0.2 });
  },
  libre: (c, t) => notas(c, t, [392, 523, 659, 784], 0.09, 0.25, { tipo: 'triangle', vol: 0.25 }),
  cobro(c, t) {
    notas(c, t, [1568, 2093], 0.07, 0.3, { vol: 0.2 });
    ruido(c, t, 0.08, { filtro: 6000, vol: 0.15 });
  },
  pago(c, t) {
    notas(c, t, [440, 330], 0.1, 0.25, { tipo: 'triangle', vol: 0.25 });
  },
  compra(c, t) {
    tono(c, t, 200, 0.1, { tipo: 'square', vol: 0.15 });
    notas(c, t + 0.1, [1047, 1568], 0.1, 0.5, { vol: 0.25 });
  },
  subasta(c, t) {
    for (let i = 0; i < 3; i++) tono(c, t + i * 0.25, 880, 0.5, { vol: 0.2 });
  },
  oferta: (c, t) => tono(c, t, 1200, 0.08, { tipo: 'triangle', vol: 0.2 }),
  sinOfertas: (c, t) => tono(c, t, 200, 0.4, { tipo: 'triangle', vol: 0.25, hasta: 130 }),
  alquiler: (c, t) => notas(c, t, [988, 784], 0.12, 0.3, { tipo: 'triangle', vol: 0.2 }),
  construir(c, t) {
    for (let i = 0; i < 3; i++) {
      ruido(c, t + i * 0.13, 0.06, { filtro: 900, vol: 0.5 });
      tono(c, t + i * 0.13, 160, 0.08, { tipo: 'square', vol: 0.15 });
    }
  },
  hipoteca(c, t) {
    ruido(c, t, 0.08, { filtro: 400, vol: 0.6 });
    tono(c, t, 120, 0.15, { tipo: 'square', vol: 0.2 });
  },
  trato: (c, t) => notas(c, t, [659, 880], 0.12, 0.4, { vol: 0.2 }),
  quiebra: (c, t) => notas(c, t, [392, 370, 349, 311], 0.3, 0.45, { tipo: 'sawtooth', vol: 0.15 }),
  turno: (c, t) => notas(c, t, [784, 1047], 0.13, 0.3, { vol: 0.25 }),
  fin(c, t) {
    notas(c, t, [523, 523, 523, 659, 784, 1047], 0.15, 0.4, { tipo: 'triangle', vol: 0.25 });
  },
  ding: (c, t) => tono(c, t, 1047, 0.3, { vol: 0.25 }),
  // Un «plop» de burbuja: la nota sube de golpe.
  globo: (c, t) => tono(c, t, 260, 0.09, { vol: 0.22, hasta: 780 }),
  reja(c, t) {
    ruido(c, t, 0.05, { filtro: 2800, q: 0.7, vol: 0.6 });
    tono(c, t, 130, 0.18, { tipo: 'triangle', vol: 0.4, hasta: 60 });
    // El hierro suena con varias notas que no combinan entre sí; las graves quedan más tiempo.
    [287, 463, 742, 1186, 1871, 2790].forEach((f, i) => tono(c, t, f, 0.9 - i * 0.13, { vol: 0.17 - i * 0.02 }));
    // Rebota una vez contra el marco.
    ruido(c, t + 0.13, 0.04, { filtro: 3200, q: 1, vol: 0.25 });
    tono(c, t + 0.13, 463, 0.3, { vol: 0.07 });
  },
  alarma(c, t) {
    for (let i = 0; i < 2; i++) notas(c, t + i * 0.24, [988, 740], 0.12, 0.13, { tipo: 'square', vol: 0.11 });
  },
  martillo(c, t) {
    // Cada golpe sale un poco distinto, como a mano.
    const f = 0.92 + Math.random() * 0.16;
    ruido(c, t, 0.03, { filtro: 1900 * f, q: 0.8, vol: 0.6 });
    tono(c, t, 420 * f, 0.07, { tipo: 'triangle', vol: 0.35, hasta: 170 });
    tono(c, t, 2600 * f, 0.12, { vol: 0.05 });
  },
};

export function reproducir(s: Sonido, retraso = 0) {
  if (!activo) return;
  const c = audio();
  if (!c) return;
  sintesis[s](c, c.currentTime + retraso + 0.02);
}

/** Pide permiso para sonar. Da `false` si el navegador espera un toque o los efectos están apagados. */
export async function puedeSonar(espera = 200): Promise<boolean> {
  const c = activo ? audio() : null;
  if (!c) return false;
  // Sin permiso, `resume` queda esperando y no contesta nunca.
  return Promise.race([c.resume().then(() => true, () => false), new Promise<false>((r) => setTimeout(r, espera, false))]);
}

/** Los sonidos de Carga.tsx, con los mismos momentos que su animación en estilos/inicio.css. Devuelve cómo callarlos. */
export function sonarPresentacion(): () => void {
  const c = activo ? audio() : null;
  if (!c || !maestro) return () => undefined;
  const general = maestro;
  const propio = c.createGain();
  propio.connect(general);
  maestro = propio;
  const t = c.currentTime + 0.02;
  // Se arma el cuadrado, pieza por pieza, y encaja.
  for (let i = 0; i < 12; i++) {
    ruido(c, t + 0.4 + i * 0.035, 0.05, { filtro: 1400 + i * 160, q: 3, vol: 0.4 });
    tono(c, t + 0.4 + i * 0.035, 260 + i * 34, 0.06, { tipo: 'triangle', vol: 0.12 });
  }
  notas(c, t + 0.92, [392, 784], 0.03, 0.22, { tipo: 'triangle', vol: 0.3 });
  // Pasa la moneda, con su brillo de estrella fugaz.
  tono(c, t + 1.15, 700, 0.8, { vol: 0.12, hasta: 2600 });
  ruido(c, t + 1.15, 0.75, { filtro: 5200, q: 0.8, vol: 0.2 });
  [1.36, 1.46, 1.54, 1.64].forEach((m, i) => tono(c, t + m, [1568, 1976, 2349, 2637][i]!, 0.3, { vol: 0.13 }));
  notas(c, t + 1.84, [2093, 3136], 0.05, 0.5, { vol: 0.18 });
  // Dos golpes desde adentro, que rajan la tapa…
  for (const m of [1.98, 2.2]) {
    tono(c, t + m, 150, 0.12, { tipo: 'triangle', vol: 0.45, hasta: 70 });
    for (let i = 0; i < 3; i++) ruido(c, t + m + 0.02 + i * 0.04, 0.035, { filtro: 2600 + Math.random() * 1600, q: 2, vol: 0.45 });
  }
  // …y se rompe: un crujido corto y los pedacitos que caen.
  ruido(c, t + 2.42, 0.16, { filtro: 2400, q: 0.8, vol: 0.5 });
  tono(c, t + 2.42, 190, 0.12, { tipo: 'triangle', vol: 0.3, hasta: 90 });
  [2.56, 2.66, 2.73, 2.84, 2.9].forEach((m, i) => ruido(c, t + m, 0.03, { filtro: 3000 + i * 350, q: 4, vol: 0.35 }));
  // Aparece el globo de la risa.
  sintesis.globo(c, t + 3.25);
  maestro = general;
  return () => {
    propio.gain.setTargetAtTime(0, c.currentTime, 0.03);
    setTimeout(() => propio.disconnect(), 250);
  };
}

/** Qué suena para cada cosa que pasa en la partida; `null` si no hace falta sonido. */
export function sonidoDe(e: Evento, yo: string | null): Sonido | null {
  switch (e.tipo) {
    case 'dados': return 'dados';
    case 'movimiento': return 'paso';
    case 'salida': return 'salida';
    case 'carta': return 'carta';
    case 'preso': return 'preso';
    case 'libre': return 'libre';
    case 'pago': return e.a === yo ? 'cobro' : e.de === yo ? 'pago' : e.monto >= 100_000 ? 'pago' : null;
    case 'titulo': return 'compra';
    case 'subasta': return 'subasta';
    case 'oferta': return 'oferta';
    case 'sinOfertas': return 'sinOfertas';
    case 'alquilerPendiente': return 'alquiler';
    // El hotel tiene su escena, con sus martillazos.
    case 'construccion': return e.nivel === HOTEL ? null : 'construir';
    case 'hipoteca': return 'hipoteca';
    case 'trato': return 'trato';
    case 'quiebra': return 'quiebra';
    case 'turno': return e.jugador === yo ? 'turno' : null;
    case 'fin': return 'fin';
    default: return null;
  }
}

/** Reproduce un lote de eventos de a uno, sin que se pisen. */
export function sonarEventos(eventos: Evento[], yo: string | null) {
  let retraso = 0;
  for (const ev of eventos.slice(-6)) {
    const s = sonidoDe(ev, yo);
    if (!s) continue;
    reproducir(s, retraso);
    retraso += s === 'dados' ? 1.2 : 0.35;
  }
}
