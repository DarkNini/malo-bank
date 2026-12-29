import type { Suceso } from './conexion';
import { IdaCarcel, useIdaCarcel } from './IdaCarcel';

/** Las escenas que se muestran encima del tablero, según lo que acaba de pasar. */
export function Escenas({ historia }: { historia: Suceso[] }) {
  const ida = useIdaCarcel(historia);
  return ida.visible && <IdaCarcel key={ida.visible.id} jugador={ida.visible.jugador} cerrar={ida.cerrar} />;
}
