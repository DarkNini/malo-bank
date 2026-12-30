import { formatearGs, type Interrupcion, terrenoDe, tituloDe } from '@malo-bank/shared';
import { useState } from 'react';
import { usePartida } from './contexto';
import { SumaBotones } from './SumaBotones';

type EnSubasta = Extract<Interrupcion, { tipo: 'subasta' | 'subastaCasa' }>;

export function Subasta({ subasta }: { subasta: EnSubasta }) {
  const { yo, mio, nombre, jugar, verTitulo } = usePartida();
  const [suma, setSuma] = useState(0);
  const { mejor, fuera } = subasta;

  const pedido = subasta.tipo === 'subastaCasa' ? subasta.pedidos.find((p) => p.jugador === yo) : null;
  const sali = fuera.includes(yo);
  const participo = !mio.quebrado && !sali && (subasta.tipo === 'subasta' || pedido);
  // Por una casa se ofrece como mínimo su precio.
  const minimo = pedido ? terrenoDe(pedido.titulos[0]!).costoConstruccion : 0;
  const base = Math.max(mejor?.monto ?? 0, minimo);
  const total = base + suma;
  const voyGanando = mejor?.jugador === yo;
  const valida = total > (mejor?.monto ?? 0) && total <= mio.efectivo && !voyGanando;

  const otrosFuera = fuera.filter((id) => id !== yo);

  const ofertar = async () => {
    if (await jugar({ tipo: 'ofertar', monto: total })) setSuma(0);
  };

  return (
    <div className="flex flex-col gap-1.5 lg:gap-3">
      <div>
        <h2 className="font-rotulo text-2xl leading-tight">
          {subasta.tipo === 'subasta' ? `Se subasta ${tituloDe(subasta.titulo).nombre}` : 'Se subasta una casa'}
        </h2>
        {subasta.tipo === 'subasta' ? (
          <p>
            Precio del tablero: {formatearGs(tituloDe(subasta.titulo).precio)}.{' '}
            <button className="font-semibold text-bosque underline" onClick={() => verTitulo(subasta.titulo)}>
              Ver título
            </button>
          </p>
        ) : (
          <p>No alcanzan las casas del banco para todos.</p>
        )}
      </div>

      <p className={`rounded-lg px-3 py-1.5 text-lg lg:py-2.5 ${voyGanando ? 'bg-sol' : 'bg-humo'}`}>
        {mejor ? (
          <>
            {voyGanando ? 'Tu oferta va ganando: ' : `${nombre(mejor.jugador)} ofrece `}
            <b className="whitespace-nowrap">{formatearGs(mejor.monto)}</b>
          </>
        ) : (
          <>Nadie ofertó todavía. Ronda {subasta.ronda} de 3.</>
        )}
      </p>

      {participo ? (
        !voyGanando && (
          <>
            <SumaBotones suma={suma} disponible={mio.efectivo - total} cambiar={setSuma} />
            {/* Acostado va todo en un renglón; parado, cada botón grande tiene el suyo. */}
            <div className="flex flex-wrap items-center gap-1.5 lg:gap-3 bajo:flex-nowrap">
              <p className="min-w-0 flex-1 text-lg bajo:flex-none bajo:text-sm bajo:leading-tight">
                Tu oferta: <b className="font-rotulo text-2xl font-normal whitespace-nowrap bajo:block bajo:text-xl">{formatearGs(total)}</b>
              </p>
              <button className="boton-suave bajo:px-3" disabled={suma === 0} onClick={() => setSuma(0)}>
                Borrar
              </button>
              <button
                className="boton-principal min-h-14 basis-full font-rotulo text-2xl font-normal lg:min-h-16 bajo:flex-1 bajo:basis-0 bajo:px-2"
                disabled={!valida}
                onClick={() => void ofertar()}
              >
                Ofertar
              </button>
              <button
                className="boton basis-full border-2 border-alerta text-alerta hover:bg-alerta hover:text-white bajo:min-h-14 bajo:flex-1 bajo:basis-0 bajo:px-1 bajo:text-sm"
                onClick={() => void jugar({ tipo: 'salirDeSubasta' })}
              >
                Quedar fuera de la subasta
              </button>
            </div>
            {base >= mio.efectivo && <p className="text-gris">No te alcanza el efectivo para superar la oferta.</p>}
          </>
        )
      ) : (
        <p className="text-gris">
          {sali ? 'Quedaste fuera: tu plata está a salvo. Esperá a que termine.' : 'Esperá a que termine la subasta.'}
        </p>
      )}
      {otrosFuera.length > 0 && <p className="text-gris">Ya no ofertan: {otrosFuera.map(nombre).join(', ')}.</p>}
    </div>
  );
}
