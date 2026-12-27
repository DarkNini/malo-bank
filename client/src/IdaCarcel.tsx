import { useEffect, useState } from 'react';
import type { Suceso } from './conexion';
import { usePartida } from './contexto';
import { COLORES, Ficha } from './piezas';

const DURACION = 4_200;
const PIEL = '#d99a6c';
const PIEL_SOMBRA = '#b97a50';
const LINEA = '#0d2624';

/** Jugador que se muestra yendo a la Cárcel, o `null`. */
export function useIdaCarcel(historia: Suceso[]) {
  const [visible, setVisible] = useState<{ id: number; jugador: string } | null>(null);
  const ultimo = historia.findLastIndex((s) => s.evento.tipo === 'preso');
  const id = historia[ultimo]?.id;

  useEffect(() => {
    const suceso = historia[ultimo];
    if (suceso?.evento.tipo !== 'preso') return;
    const { jugador } = suceso.evento;
    // Antes hay que ver los dados y, si lo mandó una carta, poder leerla.
    const porCarta = historia[ultimo - 1]?.evento.tipo === 'carta';
    const mostrar = setTimeout(() => setVisible({ id: suceso.id, jugador }), porCarta ? 3_600 : 1_800);
    return () => clearTimeout(mostrar);
    // Solo importa cuándo alguien nuevo va preso, no cada cambio de la historia.
  }, [id]);

  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => setVisible(null), DURACION);
    return () => clearTimeout(t);
  }, [visible]);

  return { visible, cerrar: () => setVisible(null) };
}

function Escudo({ x, y, sol }: { x: number; y: number; sol: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-30-32Q0-46 30-32Q34 12 0 38Q-34 12-30-32Z" fill="#fff" stroke="#024f48" strokeWidth="2.5" />
      {sol ? (
        <>
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d="M0-11 2.5-21H-2.5Z" fill="#22ce83" transform={`translate(0 -4) rotate(${i * 30})`} />
          ))}
          <text y="0" textAnchor="middle" fontSize="11" fill="#024f48" className="font-rotulo">Gs.</text>
        </>
      ) : (
        <path d="M-14-20V12M-5-20V16M5-20V16M14-20V12M-18-14H18M-18 6H18" stroke="#0a6e63" strokeWidth="3" strokeLinecap="round" />
      )}
      <path d="M-27 13H27L23 26H-23Z" fill="#024f48" />
      <text y="22.5" textAnchor="middle" fontSize="8" fill="#fff" className="font-rotulo">MALO BANK</text>
    </g>
  );
}

function Preso({ nombre, indice }: { nombre: string; indice: number }) {
  const color = COLORES[indice];
  return (
    <g className="preso" stroke={LINEA} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      {/* Campera inflada */}
      <path d="M128 420C118 330 122 268 158 246L200 236 242 246C278 268 282 330 272 420Z" fill="#34435a" />
      <path d="M146 262C120 282 106 330 112 372Q116 388 134 384L160 360 152 300Z" fill="#3d4e68" />
      <path d="M254 262C280 282 294 330 288 372Q284 388 266 384L240 360 248 300Z" fill="#3d4e68" />
      <g fill="none" stroke="#1d293b" strokeWidth="2.5">
        <path d="M160 272Q200 284 240 272M158 296Q200 308 242 296M126 300Q138 308 152 304M117 326Q132 336 152 330M112 352Q130 362 154 354M274 300Q262 308 248 304M283 326Q268 336 248 330M288 352Q270 362 246 354M200 250V420" />
      </g>
      <path d="M170 250Q168 228 178 220H222Q232 228 230 250Q200 266 170 250Z" fill="#2a374b" />

      <g className="cabeza">
        <path d="M184 214H216V236Q200 248 184 236Z" fill={PIEL_SOMBRA} stroke="none" />
        <ellipse cx="152" cy="172" rx="9" ry="14" fill={PIEL} />
        <ellipse cx="248" cy="172" rx="9" ry="14" fill={PIEL} />
        <path d="M154 140Q152 206 172 222Q200 240 228 222Q248 206 246 140Z" fill={PIEL} />
        {/* Barba de varios días */}
        <path d="M157 190Q162 226 200 231Q238 226 243 190Q232 208 200 207Q168 208 157 190Z" fill="#8a5a3c" opacity=".45" stroke="none" />
        {/* Ojos caídos */}
        <ellipse cx="180" cy="172" rx="10" ry="8" fill="#fff" strokeWidth="2" />
        <ellipse cx="220" cy="172" rx="10" ry="8" fill="#fff" strokeWidth="2" />
        <circle cx="181" cy="175" r="3.6" fill={LINEA} stroke="none" />
        <circle cx="219" cy="175" r="3.6" fill={LINEA} stroke="none" />
        <path d="M168 174Q176 162 192 169V161H168ZM232 174Q224 162 208 169V161H232Z" fill={PIEL} stroke="none" />
        <path d="M168 174Q177 164 192 169M232 174Q223 164 208 169" fill="none" strokeWidth="2.5" />
        <path d="M172 184Q180 189 189 184M228 184Q220 189 211 184" fill="none" stroke={PIEL_SOMBRA} strokeWidth="2.5" />
        <path d="M167 160 191 152M233 160 209 152" fill="none" strokeWidth="5" />
        <path d="M200 176Q190 194 196 196H205" fill="none" strokeWidth="2.5" />
        <path d="M185 215Q200 205 215 215" fill="none" strokeWidth="3.5" />
        {/* Gorro del color de su ficha */}
        <path d="M150 144Q146 92 200 90Q254 92 250 144Z" fill={color} />
        <rect x="145" y="132" width="110" height="19" rx="8" fill={color} />
        <path d="M162 134V149M178 134V149M222 134V149M238 134V149" stroke="#fff" strokeWidth="2" opacity=".5" />
        <Ficha indice={indice} x={184} y={96} width={32} height={32} stroke="none" />
      </g>

      {/* Cartel de la foto */}
      <rect x="126" y="306" width="148" height="72" rx="6" fill="#0d2624" />
      <g stroke="none" textAnchor="middle" fill="#fff">
        <text x="200" y="326" fontSize="13" fill="#2bd98e" fontWeight="700">MALO BANK</text>
        <text x="200" y="352" fontSize={nombre.length > 12 ? 13 : 23} className="font-rotulo">{nombre}</text>
        <text x="200" y="370" fontSize="12">Multa: Gs. 25.000</text>
      </g>
      <g fill={PIEL}>
        <path d="M112 336Q112 326 122 327L134 329Q139 332 134 336Q140 339 134 343Q139 347 133 350Q136 356 128 357Q112 358 112 346Z" />
        <path d="M288 336Q288 326 278 327L266 329Q261 332 266 336Q260 339 266 343Q261 347 267 350Q264 356 272 357Q288 358 288 346Z" />
      </g>
    </g>
  );
}

/** Ocupa todo el tablero. Los botones del costado se siguen pudiendo usar. */
export function IdaCarcel({ jugador, cerrar }: { jugador: string; cerrar: () => void }) {
  const { nombre, indice } = usePartida();
  return (
    <div className="ida-carcel absolute inset-0 z-30 cursor-pointer overflow-hidden rounded-[1.2%]" onClick={cerrar} aria-hidden>
      <svg viewBox="0 0 400 400" className="escena size-full bg-[#eef5f2]">
        {[0, 1, 2, 3].flatMap((f) =>
          [0, 1, 2, 3, 4].map((c) => (
            <Escudo key={`${f}-${c}`} x={c * 92 + (f % 2 ? 16 : -30) + 30} y={92 + f * 96} sol={(f + c) % 2 === 0} />
          )),
        )}
        <rect width="400" height="42" fill="#024f48" />
        <text x="200" y="28" textAnchor="middle" fontSize="18" fill="#fff" className="font-rotulo">
          DEPARTAMENTO DE MALOS PAGADORES
        </text>
        <Preso nombre={nombre(jugador)} indice={indice(jugador)} />
        <rect className="flash" width="400" height="400" fill="#fff" />
        <g className="rejas" fill="#5c7470" stroke="#0d2624" strokeWidth="2.5">
          {[20, 92, 164, 236, 308, 380].map((x) => (
            <rect key={x} x={x - 7} y="-20" width="14" height="440" rx="5" />
          ))}
          <rect x="-10" y="56" width="420" height="16" />
          <rect x="-10" y="384" width="420" height="16" />
        </g>
        <g className="sello">
          <g transform="rotate(-7 200 268)">
            <rect x="42" y="236" width="316" height="64" rx="8" fill="#ffc83a" stroke="#0d2624" strokeWidth="5" />
            <text x="200" y="283" textAnchor="middle" fontSize="43" fill="#0d2624" className="font-rotulo">
              ¡A LA CÁRCEL!
            </text>
          </g>
        </g>
      </svg>
    </div>
  );
}
