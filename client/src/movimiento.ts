import { useSyncExternalStore } from 'react';

/**
 * Si el juego se mueve. Al principio hace caso al equipo: muchas compus de oficina tienen apagados los efectos de
 * animación de Windows. Lo que la persona elige en el juego vale más y queda guardado. Con `data-quieto` en la
 * página se enteran los estilos.
 */
const CLAVE = 'malo-bank:animaciones';
/** Sin navegador, en los tests, no hay nada que mirar. */
const enPagina = typeof document !== 'undefined';
const delEquipo = enPagina ? matchMedia('(prefers-reduced-motion: reduce)') : null;
const oyentes = new Set<() => void>();
let elegido = enPagina ? localStorage.getItem(CLAVE) : null;

export const animado = () => (elegido ? elegido === 'si' : !delEquipo?.matches);

function avisar() {
  document.documentElement.toggleAttribute('data-quieto', !animado());
  oyentes.forEach((f) => f());
}
export function alternarAnimaciones() {
  elegido = animado() ? 'no' : 'si';
  localStorage.setItem(CLAVE, elegido);
  avisar();
}
function suscribir(f: () => void) {
  oyentes.add(f);
  return () => void oyentes.delete(f);
}
export const useAnimado = () => useSyncExternalStore(suscribir, animado);

if (delEquipo) {
  delEquipo.addEventListener('change', avisar);
  avisar();
}
