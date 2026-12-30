import type { Suceso } from './conexion';
import { usePartida } from './contexto';
import { Dados } from './Dados';
import fondo from './imagenes/centro.webp';
import { CartaEnMesa, Mazos, useCartas } from './Mazos';

/** El medio del tablero: el nombre del juego, los dados y los dos mazos, con la carta que se está leyendo. */
export function Centro({ historia }: { historia: Suceso[] }) {
  const { e, actual } = usePartida();
  // Los dados y la carta se ven desde que empiezan, no cuando terminan.
  const vistos = actual ? [...historia, actual] : historia;
  const tirada = vistos.findLast((s) => s.evento.tipo === 'dados');
  const caras = actual && tirada?.evento.tipo === 'dados' ? tirada.evento.dados : e.dados;
  const { afuera, enMedio, leer, guardar } = useCartas(vistos);
  return (
    <div className="relative overflow-hidden rounded-[.6cqw] bg-bosque" style={{ gridArea: '2 / 2 / 11 / 11' }}>
      <img src={fondo} alt="" className="absolute inset-0 size-full" />
      <div className={`absolute inset-0 flex flex-col items-center justify-center gap-[1.8cqw] transition-opacity duration-300 motion-reduce:transition-none ${enMedio === null ? '' : 'opacity-0'}`}>
        <p className="font-rotulo text-center text-[7.4cqw] leading-[.86] text-white drop-shadow-[0_.6cqw_0_#0f9a60]">
          Malo
          <br />
          Bank
        </p>
        {caras && (
          // Con cada tirada cambia la clave y el dado vuelve a rodar.
          <div key={tirada?.id} className="relative mt-[1cqw]">
            <Dados caras={caras} />
            {caras[0] === caras[1] && (
              <p className="doble font-rotulo absolute top-full left-1/2 mt-[1.6cqw] rounded-full bg-sol px-[2cqw] py-[.3cqw] text-[3.2cqw] whitespace-nowrap text-tinta">
                ¡Doble!
              </p>
            )}
          </div>
        )}
      </div>
      <div className="absolute inset-0 grid place-items-center *:[grid-area:1/1]">
        {afuera.map((carta) => (
          <CartaEnMesa key={carta.id} carta={carta} vuelve={carta.id !== enMedio} leer={leer} guardar={guardar} />
        ))}
      </div>
      {/* Van después de las cartas, así la que vuelve se mete por debajo de la pila. */}
      <Mazos />
    </div>
  );
}
