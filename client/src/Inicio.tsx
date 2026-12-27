import { LARGO_CODIGO, LARGO_NOMBRE } from '@malo-bank/shared';
import { type FormEvent, useState } from 'react';
import { Ayuda } from './Ayuda';
import type { Mesa } from './conexion';
import fachada from './imagenes/fachada.webp';
import personaje from './imagenes/personaje.webp';
import { Personaje } from './piezas';

export function Inicio({ mesa }: { mesa: Mesa }) {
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
    <main className="grid min-h-full bg-bosque lado:grid-cols-[1.1fr_1fr]">
      {/* El color de fondo continúa el cielo del dibujo cuando sobra alto. */}
      <div
        className="relative min-h-[24.5rem] lado:min-h-0 bg-[#0d1017] bg-size-[100%_auto] bg-bottom bg-no-repeat"
        style={{ backgroundImage: `url(${fachada})` }}
      >
        {/* El techo baja hacia la derecha: ahí queda cielo libre para el título. */}
        <div className="absolute top-[4%] right-[3%] left-[48%] lado:left-[54%] text-white">
          <h1 className="font-rotulo text-[clamp(3.2rem,min(6.4vw,11vh),8rem)] leading-[.88] text-menta">
            Malo
            <br />
            Bank
          </h1>
          <p className="mt-3 text-[clamp(1rem,min(1.3vw,2.3vh),1.4rem)] leading-snug font-semibold hidden lg:block">
            Comprá calles de Asunción, cobrá alquiler y dejá a tus amigos sin un guaraní.
          </p>
        </div>
        <div className="absolute bottom-[3%] left-[5%] flex gap-2" aria-hidden>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Personaje key={i} indice={i} className="h-18 lg:h-[clamp(6rem,17vh,11rem)]" />
          ))}
        </div>
      </div>

      {/* El formulario va abajo para no tapar la cara ni los billetes. */}
      <div
        className="flex min-h-[35rem] items-end lado:min-h-0 bg-cover bg-[50%_18%] p-4 lg:p-6"
        style={{ backgroundImage: `url(${personaje})` }}
      >
        <form onSubmit={entrar} className="mx-auto flex w-full max-w-lg flex-col gap-4 rounded-2xl border border-white/50 bg-white/45 p-5 bajo:gap-2 bajo:p-3 shadow-[0_8px_30px_rgb(1_42_38/.45)] backdrop-blur-[2px]">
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
          <button type="button" className="boton bg-bosque text-white hover:bg-bosque-claro" onClick={() => setAyuda(true)}>
            ¿Primera vez? Aprendé a jugar
          </button>
        </form>
      </div>
      {ayuda && <Ayuda cerrar={() => setAyuda(false)} />}
    </main>
  );
}
