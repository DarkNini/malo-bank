import { CARTAS, enTurno, interrupcionActual, jugadorDe, TABLERO } from '@malo-bank/shared';
import { CobroEnVuelo, useCobro } from './Cobros';
import type { Suceso } from './conexion';
import { usePartida } from './contexto';
import { lugar } from './geometria';
import { Globo, useCharla } from './Globos';
import { Personaje } from './piezas';
import { ubicar } from './ubicaciones';

const LARGO = TABLERO.length;

/** Los personajes sobre el tablero, con lo que cobran, lo que pagan y lo que se dicen. `tapado` es que hay una escena encima. */
export function Fichas({ historia, tapado }: { historia: Suceso[]; tapado: boolean }) {
  const { e, indice, posiciones, actual } = usePartida();
  const cobro = useCobro(historia);
  const activos = e.jugadores.filter((j) => !j.quebrado);
  const casilla = (id: string) => posiciones.get(id) ?? jugadorDe(e, id).posicion;

  const camino = actual?.evento.tipo === 'movimiento' ? actual.evento : null;
  const caminante = camino?.jugador ?? null;
  // La única caminata hacia atrás es la de la carta que hace volver casillas.
  const ultimo = historia.at(-1)?.evento;
  const atras = ultimo?.tipo === 'carta' && CARTAS[ultimo.mazo][ultimo.carta]!.efecto.tipo === 'retroceder';
  const faltan = camino ? ((camino.posicion - casilla(camino.jugador)) * (atras ? -1 : 1) + LARGO) % LARGO : 0;
  // En la última casilla ya va directo a su lugar y los demás le hacen espacio.
  const ubicaciones = ubicar(activos, casilla, faltan > 0 ? caminante : null);

  const terminada = e.fase.tipo === 'terminada';
  const ultimaVista = historia.findLast((s) => s.evento.tipo === 'dados' || s.evento.tipo === 'carta')?.evento.tipo;
  // Con una carta a la vista tampoco se charla, para no taparla.
  const tranquilo = !tapado && !actual && !cobro && !terminada && !interrupcionActual(e) && ultimaVista !== 'carta';
  const dicho = useCharla(activos, casilla, tranquilo);
  const habla = dicho && ubicaciones.get(dicho.jugador);
  return (
    <div className="fichas absolute inset-0 z-10" aria-hidden>
      {activos.map((j) => {
        const { x, y, escala } = ubicaciones.get(j.id)!;
        const camina = caminante === j.id;
        const preso = j.preso && !camina;
        const suTurno = !terminada && enTurno(e).id === j.id;
        const paga = cobro?.de.includes(j.id);
        const gesto = camina
          ? 'camina'
          : preso
            ? 'preso'
            : paga && !cobro?.compra
              ? 'triste'
              : paga || cobro?.a === j.id
                ? 'festeja'
                : dicho?.jugador === j.id
                  ? 'habla'
                  : suTurno
                    ? 'salta'
                    : 'respira';
        // Arriba se avanza hacia la derecha y abajo, hacia la izquierda. A los costados se mira hacia el medio.
        const { lado } = lugar((casilla(j.id) + (atras ? 1 : 0)) % LARGO);
        const haciaIzquierda = (lado === 'derecha' || lado === 'abajo') !== atras;
        return (
          <span
            key={j.id}
            // Las cartas que mandan lejos hacen correr (ver PASO_RAPIDO en secuencia.ts).
            className={`ficha ${camina ? 'camina' : ''} ${camina && faltan >= 12 ? 'corre' : ''}`}
            style={{
              left: `${x}%`,
              top: `${y}%`,
              width: `calc(var(--ancho-ficha) * ${escala})`,
              // Los de adelante tapan a los de atrás; quien juega y quien camina, a todos.
              zIndex: Math.round(y) + (camina ? 200 : suTurno && !preso ? 100 : 0),
            }}
          >
            <Personaje indice={indice(j.id)} gesto={gesto} haciaIzquierda={haciaIzquierda} className="w-full" />
          </span>
        );
      })}
      {cobro && <CobroEnVuelo key={cobro.id} cobro={cobro} ubicaciones={ubicaciones} casilla={casilla} />}
      {habla && <Globo key={dicho.texto} texto={dicho.texto} {...habla} />}
    </div>
  );
}
