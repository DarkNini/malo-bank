import { LARGO_CODIGO, LARGO_NOMBRE } from '@malo-bank/shared';
import { type FormEvent, useState } from 'react';
import { Ayuda } from './Ayuda';
import type { Mesa } from './conexion';
import fachada from './imagenes/fachada.webp';
import personaje from './imagenes/personaje.webp';
import { Vereda } from './Vereda';

/** `tapado`: todavía se ve la presentación, así que nadie sale a pasear. */
export function Inicio({ mesa, tapado }: { mesa: Mesa; tapado: boolean }) {
  const invitacion = new URLSearchParams(location.search).get('sala')?.toUpperCase() ?? '';
  const [nombre, setNombre] = useState('');
  const [codigo, setCodigo] = useState(invitacion);
  const [ayuda, setAyuda] = useState(false);
  const { pendiente } = mesa;

  const entrar = (e: FormEvent) => {
    e.preventDefault();
    void mesa.entrar(codigo, nombre);
  };
  const crear = () => void mesa.crear(nombre, { cobroAlquiler: 'reclamo', limiteMinutos: null });
  const sinNombre = nombre.trim() === '';

  return (
    // Parado entra justo en la pantalla: el formulario ocupa lo suyo y la fachada, lo que sobra.
    <main className="grid grow grid-rows-[minmax(10rem,1fr)_auto] bg-bosque lado:grid-cols-[1.1fr_1fr] lado:grid-rows-1">
      {/* El color de fondo continúa el cielo del dibujo cuando sobra alto. */}
      <div
        className="relative bg-[#0d1017] bg-size-[100%_auto] bg-bottom bg-no-repeat"
        style={{ backgroundImage: `url(${fachada})` }}
      >
        {/* El techo baja hacia la derecha: ahí queda cielo libre para el título. */}
        <div className="absolute top-[4%] right-[3%] left-[48%] lado:left-[54%] text-white">
          <h1 className="font-rotulo text-[clamp(3.2rem,min(6.4vw,11vh),8rem)] leading-[.88] text-menta corto:text-[clamp(1.9rem,9.5vw,2.6rem)] corto:text-white corto:[text-shadow:0_2px_8px_rgb(1_42_38)]">
            Malo
            <br className="corto:hidden" />{' '}
            Bank
          </h1>
          <p className="mt-3 text-[clamp(1rem,min(1.3vw,2.3vh),1.4rem)] leading-snug font-semibold hidden lg:block">
            Comprá calles de Asunción, cobrá alquiler y dejá a tus amigos sin un guaraní.
          </p>
        </div>
        {!tapado && <Vereda />}
      </div>

      {/* El formulario va abajo para no tapar la cara ni los billetes. */}
      <div
        className="flex min-h-[calc(var(--alto)*.57)] items-end bg-cover bg-[50%_45%] p-4 corto:p-3 lado:bg-[50%_18%] lado:min-h-0 bajo:p-2 lg:p-6"
        style={{ backgroundImage: `url(${personaje})` }}
      >
        <form onSubmit={entrar} className="mx-auto flex w-full max-w-lg flex-col gap-4 rounded-2xl border border-white/50 bg-white/45 p-5 corto:gap-3 corto:p-4 bajo:gap-2 bajo:p-3 shadow-[0_8px_30px_rgb(1_42_38/.45)] backdrop-blur-[2px]">
          {pendiente && (
            <button type="button" className="boton-suave" onClick={() => void mesa.volver(pendiente)}>
              Volver a la partida {pendiente.codigo}
            </button>
          )}
          <label className="flex flex-col gap-1.5 font-semibold">
            <span className="petiso:sr-only">Tu nombre</span>
            <input
              className="campo font-medium placeholder:text-transparent petiso:min-h-11 petiso:placeholder:text-gris"
              placeholder="Tu nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              maxLength={LARGO_NOMBRE}
              autoComplete="nickname"
              autoFocus={matchMedia('(pointer: fine)').matches}
            />
          </label>
          <div className={`flex flex-col gap-4 corto:gap-3 bajo:gap-2 ${invitacion ? 'flex-col-reverse' : ''}`}>
            <button
              type="button"
              className={`${invitacion ? 'boton-suave' : 'boton-principal'} min-h-13 text-lg petiso:min-h-11`}
              disabled={sinNombre || !mesa.conectado}
              onClick={crear}
            >
              Crear una sala
            </button>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="codigo" className="font-semibold petiso:sr-only">
                {invitacion ? 'Te invitaron a esta sala' : 'O entrá con un código'}
              </label>
              <div className="flex gap-2">
                <input
                  id="codigo"
                  className="campo font-rotulo tracking-[.18em] uppercase petiso:min-h-11"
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
          <button type="button" className="boton bg-bosque text-white hover:bg-bosque-claro corto:px-2 petiso:px-2 petiso:text-sm" onClick={() => setAyuda(true)}>
            ¿Primera vez? Aprendé a jugar
          </button>
        </form>
      </div>
      {ayuda && <Ayuda cerrar={() => setAyuda(false)} />}
    </main>
  );
}
