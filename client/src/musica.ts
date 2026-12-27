/** Música de fondo (archivos en `public/musica`). Tiene su propio silencio, aparte de los efectos. */
export type Pista = 'inicio' | 'partida' | 'subasta' | 'victoria';

const CLAVE = 'malo-bank:musica';
const VOLUMEN = 0.3;
let activa = typeof localStorage === 'undefined' ? true : localStorage.getItem(CLAVE) !== 'no';
const oyentes = new Set<() => void>();
let actual: { pista: Pista; audio: HTMLAudioElement } | null = null;
let deseada: Pista | null = null;

export const musicaActiva = () => activa;
export function suscribirMusica(f: () => void) {
  oyentes.add(f);
  return () => void oyentes.delete(f);
}
export function alternarMusica() {
  activa = !activa;
  localStorage.setItem(CLAVE, activa ? 'si' : 'no');
  oyentes.forEach((f) => f());
  ponerPista(deseada);
}

function desvanecer(audio: HTMLAudioElement) {
  const paso = setInterval(() => {
    audio.volume = Math.max(0, audio.volume - 0.05);
    if (audio.volume <= 0) {
      clearInterval(paso);
      audio.pause();
    }
  }, 40);
}

/** Cambia la pista que suena; `null` la apaga. Si el navegador no deja sonar todavía, reintenta al primer toque. */
export function ponerPista(pista: Pista | null) {
  deseada = pista;
  if (actual && (!activa || actual.pista !== pista)) {
    desvanecer(actual.audio);
    actual = null;
  }
  if (!activa || !pista || actual) return;
  const audio = new Audio(`/musica/${pista}.mp3`);
  audio.loop = pista !== 'victoria';
  audio.volume = VOLUMEN;
  actual = { pista, audio };
  audio.play().catch(() => {
    // Sin toque previo el navegador lo bloquea: se reintenta con el primero.
    addEventListener('pointerdown', () => {
      if (actual?.audio === audio) void audio.play().catch(() => undefined);
    }, { once: true });
  });
}

/** Una pieza corta (cárcel, quiebra) sobre la música, que baja un momento. */
export function pieza(nombre: 'derrota') {
  if (!activa) return;
  const fondo = actual?.audio;
  if (fondo) fondo.volume = VOLUMEN / 3;
  const audio = new Audio(`/musica/${nombre}.mp3`);
  audio.volume = 0.6;
  audio.addEventListener('ended', () => {
    if (fondo && actual?.audio === fondo) fondo.volume = VOLUMEN;
  });
  void audio.play().catch(() => undefined);
}
