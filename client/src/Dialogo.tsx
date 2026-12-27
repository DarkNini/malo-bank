import { type ReactNode, useEffect, useRef } from 'react';

export function Dialogo({ titulo, cerrar, children }: { titulo: string; cerrar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={titulo}
      onCancel={(e) => {
        e.preventDefault();
        cerrar();
      }}
      onClick={(e) => e.target === ref.current && cerrar()}
      className="m-auto max-h-[92dvh] w-[min(94vw,30rem)] overflow-y-auto rounded-2xl bg-papel p-0 text-tinta shadow-2xl"
    >
      <div className="flex flex-col gap-4 p-5">
        <header className="flex items-start justify-between gap-3">
          <h2 className="font-rotulo text-2xl leading-tight">{titulo}</h2>
          <button className="boton-suave -mt-1 -mr-1 shrink-0" onClick={cerrar}>
            Cerrar
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
