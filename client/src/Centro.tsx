import { type Carta, CARTAS, type Mazo } from '@malo-bank/shared';
import type { Suceso } from './conexion';
import { usePartida } from './contexto';
import { Dados } from './Dados';
import estafa from './imagenes/estafa.webp';
import { Nanduti } from './piezas';
import { NOMBRE_MAZO, textoEfecto } from './textos';

/** La última carta que salió, hasta que alguien vuelva a tirar. */
function ultimaCarta(historia: Suceso[]) {
  for (let i = historia.length - 1; i >= 0; i--) {
    const { id, evento } = historia[i]!;
    if (evento.tipo === 'dados') return null;
    if (evento.tipo === 'carta') return { ...evento, id };
  }
  return null;
}

const IMAGENES: Record<NonNullable<Carta['imagen']>, string> = { estafa };

function CartaSacada({ mazo, carta, jugador }: { mazo: Mazo; carta: Carta; jugador: string }) {
  return (
    <article className="carta flex w-[46cqw] flex-col overflow-hidden rounded-[1.4cqw] bg-papel text-center text-[2.5cqw] leading-tight shadow-[0_1cqw_0_var(--color-menta)] @max-[560px]:w-[68cqw] @max-[560px]:text-[3.9cqw]">
      {carta.imagen && <img src={IMAGENES[carta.imagen]} alt="" className="aspect-[8/5] w-full object-cover object-[50%_17%]" />}
      <div className="flex flex-col gap-[1cqw] p-[2.2cqw]">
        <h3 className={`font-rotulo ${mazo === 'caja' ? 'text-[#14603a]' : 'text-[#174a80]'}`}>{NOMBRE_MAZO[mazo]}</h3>
        <p>{carta.texto}</p>
        <p className="font-bold">{textoEfecto(carta.efecto)}</p>
        <p className="text-[.75em] text-gris">La sacó {jugador}</p>
      </div>
    </article>
  );
}

/** El medio del tablero: el nombre del juego, los dados y la última carta. */
export function Centro({ historia }: { historia: Suceso[] }) {
  const { e, nombre, actual } = usePartida();
  // Los dados y la carta se ven desde que empiezan, no cuando terminan.
  const vistos = actual ? [...historia, actual] : historia;
  const tirada = vistos.findLast((s) => s.evento.tipo === 'dados');
  const caras = actual && tirada?.evento.tipo === 'dados' ? tirada.evento.dados : e.dados;
  const carta = ultimaCarta(vistos);
  return (
    <div className="relative overflow-hidden rounded-[.6cqw] bg-bosque" style={{ gridArea: '2 / 2 / 11 / 11' }}>
      <Nanduti className="absolute inset-[-7%] size-[114%] text-menta opacity-65" />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-[1.8cqw]">
        {carta ? (
          <CartaSacada key={carta.id} mazo={carta.mazo} carta={CARTAS[carta.mazo][carta.carta]!} jugador={nombre(carta.jugador)} />
        ) : (
          <>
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
          </>
        )}
      </div>
    </div>
  );
}
