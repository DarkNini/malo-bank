import { useState } from 'react';
import { Casillas } from './Casillas';
import { Centro } from './Centro';
import type { Suceso } from './conexion';
import { Escenas } from './Escenas';
import { Fichas } from './Fichas';
import { Lupa } from './Lupa';

/** `historia` son los sucesos que ya se vieron. Todo se mide contra el ancho del tablero (`cqw`). */
export function Tablero({ historia }: { historia: Suceso[] }) {
  const [tapado, setTapado] = useState(false);
  return (
    <div className="tablero relative w-full rounded-[1.2%] bg-bosque-hondo">
      <div className="casillas">
        <Centro historia={historia} />
        <Casillas />
        <Lupa historia={historia} />
      </div>
      <div className="pointer-events-none absolute inset-[.6cqw]">
        <Fichas historia={historia} tapado={tapado} />
      </div>
      <Escenas historia={historia} alTapar={setTapado} />
    </div>
  );
}
