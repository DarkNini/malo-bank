import { enTurno, formatearGs, interrupcionActual, PAGO_SALIDA, situacion, TABLERO, type Titulo, tituloDe, TITULOS } from '@malo-bank/shared';
import type { Suceso } from './conexion';
import { usePartida } from './contexto';
import { lugar } from './geometria';
import { COLORES } from './piezas';
import { NOMBRE_MAZO, nombreChico, nombreCorto } from './textos';

const mismoGrupo = (a: Titulo, b: Titulo) => a.tipo === b.tipo && (a.tipo !== 'terreno' || b.tipo !== 'terreno' || a.grupo === b.grupo);

/** El color de un dueño; sin color, es del banco. */
const Punto = ({ color }: { color?: string }) => (
  <span className="size-2.5 shrink-0 rounded-full border border-gris" style={color ? { background: color, borderColor: color } : undefined} />
);

/**
 * Solo en el celular: con letra grande, la casilla a la que llega quien juega o el título que se subasta, y un marco
 * que la señala. Va dentro de la grilla de las casillas.
 */
export function Lupa({ historia }: { historia: Suceso[] }) {
  const { e, actual, posiciones, yo, nombre, indice, verTitulo } = usePartida();
  if (e.fase.tipo === 'terminada') return null;

  const interrupcion = interrupcionActual(e);
  const subastado = interrupcion?.tipo === 'subasta' ? interrupcion.titulo : null;
  const jugador = enTurno(e);
  const posicion =
    subastado !== null
      ? TABLERO.findIndex((c) => c.tipo === 'titulo' && c.titulo === subastado)
      : actual?.evento.tipo === 'movimiento'
        ? actual.evento.posicion
        : (posiciones.get(jugador.id) ?? jugador.posicion);
  const { fila, columna } = lugar(posicion);
  const marco = <span className="marco" style={{ gridRow: fila, gridColumn: columna }} />;

  // Cuando sale una carta, el centro es para ella hasta que juegue el siguiente.
  const vistos = actual ? [...historia, actual] : historia;
  const ultimo = vistos.findLast(({ evento }) => ['dados', 'carta', 'turno'].includes(evento.tipo));
  if (subastado === null && ultimo?.evento.tipo === 'carta') return marco;

  const casilla = TABLERO[posicion]!;
  if (casilla.tipo === 'titulo') {
    const t = tituloDe(casilla.titulo);
    const { dueno, hipotecado } = situacion(e, t.numero);
    return (
      <>
        {marco}
        <button className="lupa" style={{ borderColor: t.tipo === 'terreno' ? `var(--color-${t.grupo})` : undefined }} onClick={() => verTitulo(t.numero)}>
          <b>{nombreCorto(t.numero)}</b>
          {dueno ? (
            <span className="flex max-w-full items-center gap-1">
              <Punto color={COLORES[indice(dueno)]} />
              <span className="truncate">{hipotecado ? 'Hipotecada' : dueno === yo ? 'Es tuya' : nombre(dueno)}</span>
            </span>
          ) : (
            <span>{formatearGs(t.precio)}</span>
          )}
          {/* Se ve solo al costado de un tablero achicado, donde ya no se leen los nombres. */}
          <span className="lupa-grupo">
            {TITULOS.filter((x) => x !== t && mismoGrupo(x, t)).map((x) => {
              const otro = situacion(e, x.numero).dueno;
              return (
                <span key={x.numero} className="flex items-center gap-1">
                  <Punto color={otro ? COLORES[indice(otro)] : undefined} />
                  {nombreChico(x.numero)[0]}
                </span>
              );
            })}
          </span>
        </button>
      </>
    );
  }

  const [titulo, detalle] = ((): [string, string] => {
    switch (casilla.tipo) {
      case 'carta':
        return [NOMBRE_MAZO[casilla.mazo], 'Una carta'];
      case 'impuesto':
        return [casilla.nombre, `-${formatearGs(casilla.monto)}`];
      case 'salida':
        return ['Salida', `+${formatearGs(PAGO_SALIDA)}`];
      case 'carcel':
        return ['Cárcel', jugador.preso ? 'Preso' : 'De visita'];
      case 'estacionamiento':
        return ['Estac. gratuito', 'No pasa nada'];
      case 'vayaCarcel':
        return ['Vaya a la Cárcel', 'Marche preso'];
    }
  })();
  return (
    <>
      {marco}
      <div className="lupa">
        <b>{titulo}</b>
        <span>{detalle}</span>
      </div>
    </>
  );
}
