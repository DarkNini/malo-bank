const GESTOS = ['pointerup', 'touchend', 'click', 'keydown'] as const;

/**
 * Los navegadores recién dejan sonar después de un gesto de la persona. Se prueba con cada toque, clic o
 * tecla hasta que `intentar` conteste que sí: en el celular, apoyar el dedo (`pointerdown`) o deslizar no alcanza.
 */
export function alPrimerGesto(intentar: () => Promise<boolean>) {
  const probar = async (e: Event) => {
    // En un botón se espera al clic, que llega cuando el botón ya hizo lo suyo: si no, el de la música la prendería y la apagaría.
    if (e.type !== 'click' && e.target instanceof Element && e.target.closest('button:enabled')) return;
    if (await intentar()) GESTOS.forEach((g) => removeEventListener(g, probar));
  };
  GESTOS.forEach((g) => addEventListener(g, probar));
}
