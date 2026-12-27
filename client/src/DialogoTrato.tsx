import {
  type EstadoPublico,
  formatearGs,
  grupoEdificado,
  type ParteTrato,
  situacion,
  titulosDe,
  vivos,
} from '@malo-bank/shared';
import { useState } from 'react';
import { usePartida } from './contexto';
import { Dialogo } from './Dialogo';
import { SumaBotones } from './SumaBotones';
import { nombreCorto } from './textos';

const NADA: ParteTrato = { efectivo: 0, titulos: [], cartasLibre: 0 };

const comerciables = (e: EstadoPublico, id: string) =>
  e.comercioAbierto
    ? titulosDe(e, id).filter(
        (t) => !situacion(e, t.numero).hipotecado && (t.tipo !== 'terreno' || !grupoEdificado(e, t.grupo)),
      )
    : [];

function Parte({ id, titulo, parte, cambiar }: { id: string; titulo: string; parte: ParteTrato; cambiar: (p: ParteTrato) => void }) {
  const { e } = usePartida();
  const j = e.jugadores.find((x) => x.id === id)!;
  const titulos = comerciables(e, id);
  const alternar = (n: number) =>
    cambiar({
      ...parte,
      titulos: parte.titulos.includes(n) ? parte.titulos.filter((x) => x !== n) : [...parte.titulos, n],
    });
  return (
    <fieldset className="flex flex-col gap-2 border-t-2 border-humo pt-3">
      <legend className="sr-only">{titulo}</legend>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-lg font-bold">{titulo}</h3>
        <span className="font-rotulo text-lg whitespace-nowrap">{formatearGs(parte.efectivo)}</span>
      </div>
      <SumaBotones
        suma={parte.efectivo}
        disponible={j.efectivo - parte.efectivo}
        cambiar={(efectivo) => cambiar({ ...parte, efectivo })}
      />
      <div className="flex flex-wrap gap-1.5">
        {titulos.map((t) => {
          const elegido = parte.titulos.includes(t.numero);
          return (
            <button
              key={t.numero}
              type="button"
              aria-pressed={elegido}
              onClick={() => alternar(t.numero)}
              className={`flex min-h-11 items-center gap-2 rounded-lg pr-3 font-semibold ${elegido ? 'bg-menta' : 'bg-humo'}`}
            >
              <span
                className="h-11 w-2.5 rounded-l-lg"
                style={{ background: t.tipo === 'terreno' ? `var(--color-${t.grupo})` : 'var(--color-bosque)' }}
              />
              {nombreCorto(t.numero)}
            </button>
          );
        })}
        {j.cartasLibre.length > 0 && (
          <button
            type="button"
            aria-pressed={parte.cartasLibre > 0}
            onClick={() => cambiar({ ...parte, cartasLibre: (parte.cartasLibre + 1) % (j.cartasLibre.length + 1) })}
            className={`min-h-11 rounded-lg px-3 font-semibold ${parte.cartasLibre > 0 ? 'bg-menta' : 'bg-humo'}`}
          >
            Libre de la Cárcel{parte.cartasLibre > 1 && ` ×${parte.cartasLibre}`}
          </button>
        )}
        <button type="button" className="boton-suave" onClick={() => cambiar(NADA)}>
          Borrar
        </button>
      </div>
    </fieldset>
  );
}

export function DialogoTrato({ cerrar }: { cerrar: () => void }) {
  const { e, yo, nombre, jugar } = usePartida();
  const otros = vivos(e).filter((j) => j.id !== yo);
  const [con, setCon] = useState(otros[0]?.id ?? '');
  const [ofrece, setOfrece] = useState(NADA);
  const [pide, setPide] = useState(NADA);
  const vale = [ofrece, pide].some((p) => p.titulos.length > 0 || p.cartasLibre > 0);

  const proponer = async () => {
    if (await jugar({ tipo: 'proponerTrato', a: con, ofrece, pide })) cerrar();
  };

  return (
    <Dialogo titulo="Proponer un trato" cerrar={cerrar}>
      {!e.comercioAbierto && (
        <p className="rounded-lg bg-humo p-3">
          Las propiedades se comercian recién cuando el banco haya vendido todos los títulos. Por ahora solo se puede
          tratar por la carta “Queda libre de la Cárcel”.
        </p>
      )}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Con quién">
        {otros.map((j) => (
          <button
            key={j.id}
            aria-pressed={j.id === con}
            className={`min-h-11 rounded-lg px-4 font-semibold ${j.id === con ? 'bg-bosque text-white' : 'bg-humo'}`}
            onClick={() => {
              setCon(j.id);
              setPide(NADA);
            }}
          >
            {j.nombre}
          </button>
        ))}
      </div>
      <Parte id={yo} titulo="Vos das" parte={ofrece} cambiar={setOfrece} />
      {con && <Parte id={con} titulo={`${nombre(con)} da`} parte={pide} cambiar={setPide} />}
      <div className="sticky bottom-0 -mx-5 -mb-5 bg-papel px-5 py-3 shadow-[0_-4px_10px_rgb(0_0_0/.12)]">
        <button className="boton-principal min-h-13 w-full text-lg" disabled={!vale} onClick={() => void proponer()}>
          Proponer
        </button>
      </div>
    </Dialogo>
  );
}

export function describirParte(p: ParteTrato): string {
  const cosas = p.titulos.map(nombreCorto);
  if (p.efectivo > 0) cosas.push(formatearGs(p.efectivo));
  if (p.cartasLibre > 0) cosas.push(p.cartasLibre > 1 ? '2 cartas libre de la Cárcel' : 'carta libre de la Cárcel');
  return cosas.length > 0 ? cosas.join(', ') : 'nada';
}
