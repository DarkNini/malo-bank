import { useEffect, useState } from 'react';
import { Icono } from './Iconos';
import { esAplicacion, esIphone, useMedia } from './pantalla';

/** Lee y guarda sin fallar donde no hay almacenamiento: a lo sumo, el aviso sale otra vez. */
const leer = (donde: 'localStorage' | 'sessionStorage', clave: string) => {
  try {
    return window[donde].getItem(clave);
  } catch {
    return null;
  }
};
const guardar = (donde: 'localStorage' | 'sessionStorage', clave: string, valor: string) => {
  try {
    window[donde].setItem(clave, valor);
  } catch {
    // Nada que hacer.
  }
};

const CLAVE_IPHONE = 'malo-bank:aviso-iphone';

/** Cómo jugar a pantalla completa en un iPhone. Sale una sola vez, arriba del inicio y sin tapar nada. */
export function AvisoIphone() {
  const [visible, setVisible] = useState(() => esIphone && !esAplicacion && !leer('localStorage', CLAVE_IPHONE));
  useEffect(() => {
    if (visible) guardar('localStorage', CLAVE_IPHONE, 'visto');
  }, [visible]);
  return (
    visible && (
      <aside className="flex items-center gap-2 bg-menta py-1 pr-1 pl-4 text-bosque-hondo">
        <p className="flex-1 leading-snug text-pretty">
          <b>Jugá a pantalla completa:</b> tocá Compartir <Icono nombre="compartir" className="inline size-5 -translate-y-0.5" /> y
          después «Agregar a Inicio».
        </p>
        <button className="flex size-11 shrink-0 items-center justify-center" aria-label="Cerrar el aviso" onClick={() => setVisible(false)}>
          <Icono nombre="cerrar" />
        </button>
      </aside>
    )
  );
}

const CLAVE_GIRO = 'malo-bank:aviso-giro';
/** Cuánto se queda el aviso si nadie lo toca, en milisegundos. */
const DURACION_GIRO = 7_000;
/** Si estuvo a la vista al menos esto, ya se leyó y no vuelve. */
const LEIDO = 2_500;

/**
 * Sugiere girar el celular. Sale una vez por partida en el medio del tablero, donde no hay botones, y
 * espera a que esté `quieto`: no tapa los dados ni las cartas.
 */
export function AvisoGiro({ codigo, quieto }: { codigo: string; quieto: boolean }) {
  const parado = useMedia('(pointer: coarse) and (orientation: portrait) and (width < 35rem)');
  const [visto, setVisto] = useState(() => leer('sessionStorage', CLAVE_GIRO) === codigo);
  const visible = parado && quieto && !visto;
  const cerrar = () => {
    guardar('sessionStorage', CLAVE_GIRO, codigo);
    setVisto(true);
  };
  useEffect(() => {
    if (!visible) return;
    const desde = Date.now();
    const reloj = setTimeout(cerrar, DURACION_GIRO);
    return () => {
      clearTimeout(reloj);
      if (Date.now() - desde > LEIDO) cerrar();
    };
  }, [visible]);
  return (
    visible && (
      <div className="aviso-giro pointer-events-none fixed inset-x-0 z-40 grid place-items-center">
        <div className="pointer-events-auto flex w-56 flex-col items-center gap-2 rounded-2xl bg-papel p-3 text-center shadow-[0_6px_28px_rgb(1_42_38/.55)]" role="status">
          <svg viewBox="0 0 64 64" className="size-20" aria-hidden>
            <path d="M50 10A28 28 0 0 1 60 32M60 32L55.5 27M60 32L63 26" fill="none" stroke="#22ce83" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M14 54A28 28 0 0 1 4 32M4 32L8.5 37M4 32L1 38" fill="none" stroke="#22ce83" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <g className="celular">
              <rect x="19" y="8" width="26" height="48" rx="5" fill="#024f48" />
              <rect x="22" y="13" width="20" height="38" rx="1.5" fill="#eaf5ef" />
              <rect x="23.5" y="14.5" width="17" height="17" rx="1" fill="#22ce83" />
              <rect x="23.5" y="34" width="17" height="6" rx="1" fill="#ffc83a" />
              <path d="M24 44H40M24 48H34" stroke="#9dbcb1" strokeWidth="2.4" strokeLinecap="round" />
            </g>
          </svg>
          <p className="leading-tight">
            <b className="block text-lg">Girá el celular</b>
            El tablero y los botones entran juntos, sin deslizar.
          </p>
          <button className="boton-suave w-full" onClick={cerrar}>
            Seguir así
          </button>
        </div>
      </div>
    )
  );
}
