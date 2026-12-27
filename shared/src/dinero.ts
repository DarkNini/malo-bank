export const UNIDAD_MINIMA = 500;

export const BILLETES_INICIALES: ReadonlyArray<{ valor: number; cantidad: number }> = [
  { valor: 500, cantidad: 10 },
  { valor: 1_000, cantidad: 10 },
  { valor: 5_000, cantidad: 13 },
  { valor: 10_000, cantidad: 12 },
  { valor: 50_000, cantidad: 7 },
  { valor: 100_000, cantidad: 2 },
];

/** Botones de la subasta: uno por billete. */
export const BOTONES_OFERTA: readonly number[] = BILLETES_INICIALES.map((b) => b.valor);

export const DINERO_INICIAL = BILLETES_INICIALES.reduce((s, b) => s + b.valor * b.cantidad, 0);
export const PAGO_SALIDA = 100_000;
export const MULTA_CARCEL = 25_000;
export const CASAS_BANCO = 32;
export const HOTELES_BANCO = 12;

export function formatearGs(monto: number): string {
  const miles = Math.abs(monto)
    .toString()
    .replace(/\B(?=(\d{3})+$)/g, '.');
  return `${monto < 0 ? '-' : ''}Gs. ${miles}`;
}

export function redondearArriba(monto: number): number {
  return Math.ceil(monto / UNIDAD_MINIMA) * UNIDAD_MINIMA;
}

export const valorHipoteca = (precio: number): number => precio / 2;

/** 10 % del valor hipotecario, redondeado hacia arriba a Gs. 500. */
export const interesHipoteca = (precio: number): number =>
  redondearArriba(valorHipoteca(precio) / 10);

/** Valor hipotecario + 10 %, redondeado hacia arriba a Gs. 500. */
export const costoLevantarHipoteca = (precio: number): number =>
  redondearArriba((valorHipoteca(precio) * 11) / 10);
