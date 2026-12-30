import { type CSSProperties, useContext, useEffect, useRef, useState } from 'react';
import { ContextoPartida } from './contexto';
import { useControles } from './Controles';
import { Icono } from './Iconos';

/** El menú se guarda solo después de este tiempo sin uso, en milisegundos. */
const ESPERA = 5_000;
/** Lo que ocupa el menú entero, con su separación, en píxeles. */
const ALTO = 250;
const RENGLON = 'flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left font-semibold hover:bg-humo';

/** La ruedita: guarda lo que casi no se toca, para que no ocupe pantalla. */
export function Ajustes({ verAyuda, salir }: { verAyuda: () => void; salir: () => void }) {
  /** Dónde se despliega el menú, o `null` si está guardado. */
  const [lugar, setLugar] = useState<CSSProperties | null>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const abierto = lugar !== null;

  const abrir = () => {
    const { top, bottom, right } = boton.current!.getBoundingClientRect();
    const abajo = innerHeight - bottom;
    setLugar({
      right: document.documentElement.clientWidth - right,
      // Se abre hacia arriba si abajo no entra.
      ...(abajo >= ALTO || abajo >= top
        ? { top: bottom + 6, maxHeight: abajo - 12, transformOrigin: 'top right' }
        : { bottom: innerHeight - top + 6, maxHeight: top - 12, transformOrigin: 'bottom right' }),
    });
  };
  const cerrar = () => {
    // Quien venía con el teclado sigue desde la ruedita.
    if (menu.current?.contains(document.activeElement)) boton.current?.focus({ preventScroll: true });
    setLugar(null);
  };

  useEffect(() => {
    if (!abierto) return;
    const m = menu.current!;
    // En la capa de arriba no lo recorta el panel ni lo tapa nada. Sin `popover` (iPhone viejos) se ve igual, por ser fijo.
    if ('showPopover' in m && !m.matches(':popover-open')) m.showPopover();
    let reloj = setTimeout(cerrar, ESPERA);
    const revisar = (e: Event) => {
      const adentro = m.contains(e.target as Node);
      if (adentro) {
        clearTimeout(reloj);
        reloj = setTimeout(cerrar, ESPERA);
      } else if (e.type !== 'pointermove' && e.type !== 'keydown' && !boton.current!.contains(e.target as Node)) {
        cerrar();
      }
      if (e instanceof KeyboardEvent && e.key === 'Escape') cerrar();
    };
    // Si la página se desliza o la pantalla cambia, el menú ya no queda al lado de la ruedita.
    const sucesos = ['pointerdown', 'pointermove', 'keydown', 'scroll'] as const;
    sucesos.forEach((s) => document.addEventListener(s, revisar, true));
    addEventListener('resize', cerrar);
    return () => {
      clearTimeout(reloj);
      sucesos.forEach((s) => document.removeEventListener(s, revisar, true));
      removeEventListener('resize', cerrar);
    };
  }, [abierto]);

  return (
    <>
      <button
        ref={boton}
        className={`flex size-11 shrink-0 items-center justify-center rounded-full ${abierto ? 'bg-bosque text-white' : 'bg-humo text-bosque hover:bg-[#d3e6dd]'}`}
        aria-label="Ajustes"
        aria-expanded={abierto}
        onClick={abierto ? cerrar : abrir}
      >
        <Icono nombre="ajustes" className={`ruedita size-7 ${abierto ? 'abierta' : ''}`} />
      </button>
      {lugar && (
        <div
          ref={menu}
          role="group"
          aria-label="Ajustes"
          popover="manual"
          style={lugar}
          className="ajustes fixed inset-auto z-50 w-64 overflow-y-auto rounded-2xl bg-papel p-1.5 text-tinta shadow-[0_6px_28px_rgb(1_42_38/.45)]"
        >
          <Menu
            verAyuda={() => {
              cerrar();
              verAyuda();
            }}
            salir={salir}
          />
        </div>
      )}
    </>
  );
}

function Menu({ verAyuda, salir }: { verAyuda: () => void; salir: () => void }) {
  const partida = useContext(ContextoPartida);
  const [saliendo, setSaliendo] = useState(false);
  const lugar = partida ? 'partida' : 'sala';
  const jugando = partida && partida.e.fase.tipo !== 'terminada' && !partida.mio.quebrado;
  return (
    <>
      <div className={saliendo ? 'invisible' : ''}>
        {useControles().map(({ icono, texto, encendido, alternar }) => (
          <button key={texto} role="switch" aria-checked={encendido} className={RENGLON} onClick={alternar}>
            <Icono nombre={icono} />
            <span className="flex-1">{texto}</span>
            <span className={`flex h-6 w-10 rounded-full p-0.5 transition-colors ${encendido ? 'bg-[#0f9a60]' : 'bg-[#9dbcb1]'}`} aria-hidden>
              <span className={`size-5 rounded-full bg-white transition-transform ${encendido ? 'translate-x-4' : ''}`} />
            </span>
          </button>
        ))}
        <button className={RENGLON} onClick={verAyuda}>
          <Icono nombre="ayuda" />
          ¿Cómo se juega?
        </button>
        <button className={`${RENGLON} text-alerta`} onClick={() => setSaliendo(true)}>
          <Icono nombre="salir" />
          Salir de la {lugar}
        </button>
      </div>
      {saliendo && (
        // Los botones no quedan donde estaba "Salir": tocar dos veces sin querer no saca a nadie.
        <div role="group" aria-label="Confirmar la salida" className="absolute inset-0 flex flex-col justify-center p-4 pb-12">
          <p className="text-lg leading-tight font-bold">¿Salir de la {lugar}?</p>
          {jugando && <p className="mt-1 leading-tight text-gris">Tenés 3 minutos para volver antes de quedar en quiebra.</p>}
          <div className="mt-3 flex gap-2">
            <button className="boton-suave flex-1 px-2" autoFocus onClick={() => setSaliendo(false)}>
              Quedarme
            </button>
            <button className="boton-peligro flex-1 px-2" onClick={salir}>
              Sí, salir
            </button>
          </div>
        </div>
      )}
    </>
  );
}
