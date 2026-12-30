import { type ReactNode, useEffect, useRef, useState } from 'react';

interface Props {
  titulo: string;
  cerrar: () => void;
  /** Ancho, si no alcanza el de siempre. */
  clase?: string;
  /** Entra deslizándose desde el borde: desde abajo con el celular parado y desde la derecha en lo demás. */
  hoja?: boolean;
  children: ReactNode;
}

/** Lo que tarda la hoja en irse (ver `.hoja` en turno.css). */
const SALIDA = 180;

export function Dialogo({ titulo, cerrar, clase = 'w-[min(94vw,30rem)]', hoja = false, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [yendose, setYendose] = useState(false);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  useEffect(() => {
    if (!yendose) return;
    const t = setTimeout(cerrar, SALIDA);
    return () => clearTimeout(t);
  }, [yendose]);
  const salir = () => (hoja ? setYendose(true) : cerrar());
  return (
    <dialog
      ref={ref}
      aria-label={titulo}
      onCancel={(e) => {
        e.preventDefault();
        salir();
      }}
      onClick={(e) => e.target === ref.current && salir()}
      className={`overflow-y-auto bg-papel p-0 text-tinta shadow-2xl ${
        hoja ? `hoja ${yendose ? 'yendose' : ''}` : `m-auto max-h-[96dvh] rounded-2xl ${clase}`
      }`}
    >
      <div className="flex min-h-full flex-col gap-4 p-5 bajo:gap-2 bajo:p-3">
        <header className={`flex items-start justify-between gap-3 ${hoja ? 'sticky top-0 -m-3 bg-papel p-3' : ''}`}>
          <h2 className="font-rotulo text-2xl leading-tight">{titulo}</h2>
          {hoja ? (
            <button className="boton-suave -my-2 size-11 shrink-0 rounded-full p-0" aria-label="Cerrar" onClick={salir}>
              <svg viewBox="0 0 24 24" className="size-5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden>
                <path d="M5 5l14 14M19 5 5 19" />
              </svg>
            </button>
          ) : (
            <button className="boton-suave -mt-1 -mr-1 shrink-0" onClick={salir}>
              Cerrar
            </button>
          )}
        </header>
        {children}
      </div>
    </dialog>
  );
}
