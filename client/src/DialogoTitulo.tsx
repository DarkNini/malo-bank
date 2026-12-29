import {
  costoLevantarHipoteca,
  formatearGs,
  grupoEdificado,
  HOTEL,
  interrupcionActual,
  precioConstruido,
  situacion,
  terrenosDelGrupo,
  tituloDe,
  valorHipoteca,
} from '@malo-bank/shared';
import { usePartida } from './contexto';
import { Construido } from './Construcciones';
import { Dialogo } from './Dialogo';
import { COLORES, Ficha, Icono } from './piezas';
import { miles, NOMBRE_GRUPO } from './textos';

const FILAS = ['Sin construir', '1 casa', '2 casas', '3 casas', '4 casas', 'Hotel'];
const TRANSPORTES: [string, string][] = [
  ['1 transporte', '12.500'],
  ['2 transportes', '25.000'],
  ['3 transportes', '50.000'],
  ['4 transportes', '100.000'],
];
const SERVICIOS: [string, string][] = [
  ['1 servicio', '200 × dados'],
  ['Los 2 servicios', '500 × dados'],
];

export function DialogoTitulo({ numero, cerrar }: { numero: number; cerrar: () => void }) {
  const { e, yo, mio, nombre, indice, jugar } = usePartida();
  const t = tituloDe(numero);
  const { dueno, hipotecado, nivel } = situacion(e, numero);
  const filas: [string, string][] =
    t.tipo === 'terreno'
      ? FILAS.map((f, i) => [f, miles(t.alquileres[i]!)])
      : t.tipo === 'transporte'
        ? TRANSPORTES
        : SERVICIOS;

  const actual = interrupcionActual(e);
  const puedoGestionar =
    dueno === yo &&
    !mio.quebrado &&
    e.fase.tipo !== 'terminada' &&
    (!actual ||
      (actual.tipo === 'deuda' && actual.deudor === yo) ||
      (actual.tipo === 'herencia' && actual.jugador === yo));
  const edificado = t.tipo === 'terreno' && grupoEdificado(e, t.grupo);
  const niveles = t.tipo === 'terreno' ? terrenosDelGrupo(t.grupo).map((x) => situacion(e, x.numero).nivel) : [];
  const costo = costoLevantarHipoteca(t.precio);

  return (
    <Dialogo titulo={t.nombre} cerrar={cerrar}>
      <div
        className="flex items-center gap-3 rounded-lg px-4 py-3 font-semibold text-white"
        style={{ background: t.tipo === 'terreno' ? `var(--color-${t.grupo})` : 'var(--color-bosque)' }}
      >
        {t.tipo !== 'terreno' && <Icono de={`t${numero}`} className="size-9" />}
        <span className={t.tipo === 'terreno' && t.grupo === 'amarillo' ? 'text-tinta' : ''}>
          {t.tipo === 'terreno' ? `Grupo ${NOMBRE_GRUPO[t.grupo]}` : t.tipo === 'transporte' ? 'Transporte' : 'Servicio público'}
          {', '}
          {formatearGs(t.precio)}
        </span>
        {dueno && <Construido nivel={nivel} color={COLORES[indice(dueno)]!} className="ml-auto [--casa:1.5rem]" />}
      </div>

      <p className="flex items-center gap-2">
        {dueno ? (
          <>
            <Ficha indice={indice(dueno)} />
            {dueno === yo ? 'Es tuya' : `Es de ${nombre(dueno)}`}
            {hipotecado && ' y está hipotecada'}
          </>
        ) : (
          'Todavía es del banco'
        )}
      </p>

      <table className="w-full text-lg tabular-nums">
        <caption className="pb-1 text-left text-base font-semibold">Alquiler en guaraníes</caption>
        <tbody>
          {filas.map(([texto, valor], i) => (
            <tr key={texto} className={`border-t border-humo ${t.tipo === 'terreno' && dueno && !hipotecado && i === nivel ? 'bg-menta/35 font-bold' : ''}`}>
              <td className="px-2 py-1">{texto}</td>
              <td className="px-2 py-1 text-right">{valor}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-gris">
        {t.tipo === 'terreno' && <>Con el grupo completo y sin construir se cobra el doble. Cada casa o el hotel cuesta {formatearGs(t.costoConstruccion)}. </>}
        Hipoteca: {formatearGs(valorHipoteca(t.precio))}. Levantarla: {formatearGs(costo)}.
      </p>

      {puedoGestionar && (
        <div className="flex flex-col gap-2">
          {t.tipo === 'terreno' && nivel > 0 && !niveles.includes(HOTEL) && (
            <button
              className="boton-suave"
              disabled={nivel < Math.max(...niveles)}
              onClick={() => void jugar({ tipo: 'venderCasa', titulo: numero })}
            >
              Vender una casa por {formatearGs(t.costoConstruccion / 2)}
            </button>
          )}
          {t.tipo === 'terreno' && edificado && (
            <button className="boton-suave" onClick={() => void jugar({ tipo: 'venderGrupo', grupo: t.grupo })}>
              Vender todo lo construido en el grupo por{' '}
              {formatearGs(terrenosDelGrupo(t.grupo).reduce((s, x) => s + precioConstruido(e, x) / 2, 0))}
            </button>
          )}
          {!hipotecado && !edificado && (
            <button className="boton-suave" onClick={() => void jugar({ tipo: 'hipotecar', titulo: numero }).then((ok) => ok && cerrar())}>
              Hipotecar por {formatearGs(valorHipoteca(t.precio))}
            </button>
          )}
          {hipotecado && !actual && (
            <button
              className="boton-principal"
              disabled={mio.efectivo < costo}
              onClick={() => void jugar({ tipo: 'levantarHipoteca', titulo: numero })}
            >
              Levantar la hipoteca por {formatearGs(costo)}
            </button>
          )}
        </div>
      )}
    </Dialogo>
  );
}
