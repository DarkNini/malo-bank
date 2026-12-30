import type { Evento } from '@malo-bank/shared';
import { useEffect, useState } from 'react';
import type { Suceso } from './conexion';
import { usePartida } from './contexto';
import { Dialogo } from './Dialogo';
import { Ficha } from './piezas';
import { textoEvento } from './textos';

/** Lo que queda a la vista lo último que pasó. */
const DURACION_AVISO = 6_000;

/** Esto ya se ve en el tablero o en el panel: no hace falta contarlo aparte. */
const A_LA_VISTA: ReadonlySet<Evento['tipo']> = new Set(['dados', 'movimiento', 'carta', 'subasta', 'oferta', 'fueraDeSubasta']);
/** Pagos que son parte de una quiebra: la noticia es la quiebra. */
const DE_QUIEBRA = ['quiebra', 'construcciones'];

const esNovedad = (e: Evento) => !A_LA_VISTA.has(e.tipo) && !(e.tipo === 'pago' && DE_QUIEBRA.includes(e.motivo));

/** Un botón redondo con un puntito si pasó algo que todavía no se miró. */
export function BotonHistorial({ historia, abierto, abrir }: { historia: Suceso[]; abierto: boolean; abrir: () => void }) {
  const { nombre } = usePartida();
  const id = historia.findLast(({ evento }) => textoEvento(evento, nombre))?.id ?? -1;
  const [visto, setVisto] = useState(id);
  useEffect(() => {
    if (abierto) setVisto(id);
  }, [abierto, id]);
  const nuevo = id > visto;
  return (
    <button
      className="relative flex size-11 shrink-0 items-center justify-center rounded-full bg-humo text-bosque hover:bg-[#d3e6dd]"
      aria-label={nuevo ? 'Historial, hay novedades' : 'Historial'}
      onClick={abrir}
    >
      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M3.5 12a8.5 8.5 0 1 0 2.8-6.3L3.5 8.2M3.5 3.7v4.5H8M12 7.5V12l3.2 2" />
      </svg>
      {nuevo && <span className="absolute top-0 right-0 size-3.5 rounded-full border-2 border-papel bg-alerta" />}
    </button>
  );
}

/** Cuenta lo último que pasó y a los pocos segundos deja su lugar a `children`. */
export function UltimaNovedad({ historia, children }: { historia: Suceso[]; children: string }) {
  const { nombre } = usePartida();
  const ultimo = historia.findLast(({ evento }) => esNovedad(evento) && textoEvento(evento, nombre));
  const id = ultimo?.id ?? -1;
  const [visto, setVisto] = useState(id);
  useEffect(() => {
    const t = setTimeout(() => setVisto(id), DURACION_AVISO);
    return () => clearTimeout(t);
  }, [id]);
  const novedad = ultimo && id > visto ? textoEvento(ultimo.evento, nombre) : null;
  return (
    <p key={novedad ? id : -1} className={`novedad h-5 truncate text-sm leading-5 ${novedad ? 'font-semibold' : 'text-gris'}`}>
      {novedad ?? children}
    </p>
  );
}

interface Turno {
  id: number;
  jugador: string | null;
  lineas: { id: number; texto: string }[];
}

/** Todo lo que pasó, separado por turnos: el más nuevo va primero. */
export function Historial({ historia, cerrar }: { historia: Suceso[]; cerrar: () => void }) {
  const { nombre, indice } = usePartida();
  const turnos: Turno[] = [{ id: -1, jugador: null, lineas: [] }];
  for (const { id, evento } of historia) {
    if (evento.tipo === 'turno') turnos.push({ id, jugador: evento.jugador, lineas: [] });
    const texto = textoEvento(evento, nombre);
    if (texto) turnos.at(-1)!.lineas.push({ id, texto });
  }
  const conAlgo = turnos.filter((t) => t.lineas.length > 0).reverse();
  return (
    <Dialogo titulo="Historial" cerrar={cerrar} hoja>
      {conAlgo.length === 0 && <p>Todavía no pasó nada.</p>}
      <ol className="flex flex-col gap-4">
        {conAlgo.map((t) => (
          <li key={t.id}>
            <h3 className="mb-1 flex items-center gap-2 font-bold">
              {t.jugador ? (
                <>
                  <Ficha indice={indice(t.jugador)} className="size-7" />
                  Turno de {nombre(t.jugador)}
                </>
              ) : (
                'Antes'
              )}
            </h3>
            <ul className="ml-3 flex flex-col gap-1 border-l-2 border-humo pl-4">
              {t.lineas.map((l) => (
                <li key={l.id}>{l.texto}</li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </Dialogo>
  );
}
