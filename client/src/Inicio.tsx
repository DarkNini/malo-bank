import { LARGO_CODIGO, LARGO_NOMBRE } from '@malo-bank/shared';
import { type FormEvent, useState } from 'react';
import type { Mesa } from './conexion';
import { Ficha, Nanduti } from './piezas';

export function Inicio({ mesa }: { mesa: Mesa }) {
  const invitacion = new URLSearchParams(location.search).get('sala')?.toUpperCase() ?? '';
  const [nombre, setNombre] = useState('');
  const [codigo, setCodigo] = useState(invitacion);
  const { pendiente } = mesa;

  const entrar = (e: FormEvent) => {
    e.preventDefault();
    void mesa.entrar(codigo, nombre);
  };
  const crear = () => void mesa.crear(nombre, { cobroAlquiler: 'reclamo', limiteMinutos: null });
  const sinNombre = nombre.trim() === '';

  return (
    <main className="relative grid min-h-full overflow-hidden bg-lapacho lg:grid-cols-[1.15fr_1fr]">
      <div className="relative flex min-h-64 flex-col justify-center overflow-hidden px-6 py-10 text-white lg:px-[6vw]">
        <Nanduti className="absolute -top-[35%] -left-[20%] w-[130%] max-w-none opacity-30 lg:top-1/2 lg:-left-[18%] lg:w-[125%] lg:-translate-y-1/2" />
        <div className="relative">
          <h1 className="font-rotulo text-[clamp(4rem,11vw,9.5rem)] leading-[.88] drop-shadow-[0_5px_0_#8f2348]">
            Malo
            <br />
            Bank
          </h1>
          <p className="mt-5 max-w-md text-xl font-semibold drop-shadow-[0_2px_0_#8f2348]">
            Comprá calles de Asunción, cobrá alquiler y dejá a tus amigos sin un guaraní.
          </p>
          <div className="mt-6 flex gap-2" aria-hidden>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Ficha key={i} indice={i} className="size-11" />
            ))}
          </div>
        </div>
      </div>

      <div className="relative flex items-center bg-laguna px-5 py-8 lg:px-[5vw]">
        <form onSubmit={entrar} className="mx-auto flex w-full max-w-md flex-col gap-5 rounded-2xl bg-papel p-6 shadow-[0_10px_0_var(--color-laguna-honda)]">
          {pendiente && (
            <button type="button" className="boton-suave" onClick={() => void mesa.volver(pendiente)}>
              Volver a la partida {pendiente.codigo}
            </button>
          )}
          <label className="flex flex-col gap-1.5 font-semibold">
            Tu nombre
            <input
              className="campo font-medium"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              maxLength={LARGO_NOMBRE}
              autoComplete="nickname"
              autoFocus
            />
          </label>
          <div className={`flex flex-col gap-5 ${invitacion ? 'flex-col-reverse' : ''}`}>
            <button
              type="button"
              className={`${invitacion ? 'boton-suave' : 'boton-principal'} min-h-13 text-lg`}
              disabled={sinNombre || !mesa.conectado}
              onClick={crear}
            >
              Crear una sala
            </button>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="codigo" className="font-semibold">
                {invitacion ? 'Te invitaron a esta sala' : 'O entrá con un código'}
              </label>
              <div className="flex gap-2">
                <input
                  id="codigo"
                  className="campo font-rotulo tracking-[.18em] uppercase"
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value.toUpperCase())}
                  maxLength={LARGO_CODIGO}
                  placeholder="ABCDE"
                  autoComplete="off"
                />
                <button
                  className={invitacion ? 'boton-principal' : 'boton-suave'}
                  disabled={sinNombre || codigo.length !== LARGO_CODIGO || !mesa.conectado}
                >
                  Entrar
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </main>
  );
}
