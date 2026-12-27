import type { Evento } from '@malo-bank/shared';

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
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Los navegadores solo dejan sonar después de un toque o clic. */
if (typeof window !== 'undefined') {
  const despertar = () => void audio();
  window.addEventListener('pointerdown', despertar, { once: true });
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
  | 'oferta' | 'sinOfertas' | 'alquiler' | 'construir' | 'hipoteca' | 'trato' | 'quiebra' | 'turno' | 'fin' | 'ding';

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
};

export function reproducir(s: Sonido, retraso = 0) {
  if (!activo) return;
  const c = audio();
  if (!c) return;
  sintesis[s](c, c.currentTime + retraso + 0.02);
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
    case 'construccion': return 'construir';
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
