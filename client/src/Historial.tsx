import type { Suceso } from './conexion';
import { usePartida } from './contexto';
import { Dialogo } from './Dialogo';
import { Ficha } from './piezas';
import { textoEvento } from './textos';

/** Botón con lo último que pasó; al tocarlo se ve todo. */
export function BotonHistorial({ historia, abrir }: { historia: Suceso[]; abrir: () => void }) {
  const { nombre } = usePartida();
  const ultimo = historia.findLast(({ evento }) => textoEvento(evento, nombre));
  return (
    <button
      className="flex min-h-12 shrink-0 items-center gap-3 rounded-xl bg-bosque-hondo px-4 text-left text-white hover:bg-bosque"
      onClick={abrir}
    >
      <span className="font-rotulo text-lg">Historial</span>
      <span className="min-w-0 flex-1 truncate text-[15px] text-white/80">
        {ultimo && textoEvento(ultimo.evento, nombre)}
      </span>
    </button>
  );
}

interface Turno {
  id: number;
  jugador: string | null;
  lineas: { id: number; texto: string }[];
}

/** Todo lo que pasó, separado por turnos: el más nuevo va primero. */
export function DialogoHistorial({ historia, cerrar }: { historia: Suceso[]; cerrar: () => void }) {
  const { nombre, indice } = usePartida();
  const turnos: Turno[] = [{ id: -1, jugador: null, lineas: [] }];
  for (const { id, evento } of historia) {
    if (evento.tipo === 'turno') turnos.push({ id, jugador: evento.jugador, lineas: [] });
    const texto = textoEvento(evento, nombre);
    if (texto) turnos.at(-1)!.lineas.push({ id, texto });
  }
  const conAlgo = turnos.filter((t) => t.lineas.length > 0).reverse();
  return (
    <Dialogo titulo="Historial" cerrar={cerrar}>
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
