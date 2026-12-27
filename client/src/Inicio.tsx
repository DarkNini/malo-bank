import { LARGO_CODIGO, LARGO_NOMBRE } from '@malo-bank/shared';
import { type FormEvent, useState } from 'react';
import type { Mesa } from './conexion';
import fondo from './imagenes/inicio.webp';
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
    <main className="grid min-h-full bg-menta lg:grid-cols-[1.1fr_1fr]">
      <div className="relative flex flex-col justify-center overflow-hidden px-6 py-8 text-bosque lg:px-[6vw]">
        <Nanduti className="absolute -top-[35%] -left-[20%] w-[130%] max-w-none text-white opacity-35 lg:top-1/2 lg:-left-[18%] lg:w-[125%] lg:-translate-y-1/2" />
        <div className="relative">
          <h1 className="font-rotulo text-[clamp(3.6rem,11vw,9.5rem)] leading-[.88]">
            Malo
            <br />
            Bank
          </h1>
          <p className="mt-4 max-w-md text-xl font-bold text-bosque-hondo lg:mt-6">
            Comprá calles de Asunción, cobrá alquiler y dejá a tus amigos sin un guaraní.
          </p>
          <div className="mt-5 flex gap-2" aria-hidden>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Ficha key={i} indice={i} className="size-10 lg:size-11" />
            ))}
          </div>
        </div>
      </div>

      {/* El formulario va arriba, sobre el cielo, para no tapar el cartel del banco. */}
      <div
        className="flex min-h-[41rem] items-start bg-[#0d1017] bg-size-[100%_auto] bg-bottom bg-no-repeat p-4 lg:min-h-0 lg:p-6"
        style={{ backgroundImage: `url(${fondo})` }}
      >
        <form onSubmit={entrar} className="mx-auto flex w-full max-w-lg flex-col gap-4 rounded-2xl bg-papel p-5 shadow-[0_8px_0_var(--color-bosque)]">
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
              autoFocus={matchMedia('(pointer: fine)').matches}
            />
          </label>
          <div className={`flex flex-col gap-4 ${invitacion ? 'flex-col-reverse' : ''}`}>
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
