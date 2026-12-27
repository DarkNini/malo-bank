import { type AccionCliente, type Config, type Grupo, LARGO_CODIGO, LARGO_NOMBRE, MAX_JUGADORES } from '@malo-bank/shared';
import { z } from 'zod';

const titulo = z.int().min(1).max(28);
const titulos = z.array(titulo).max(28);
const monto = z.int().min(0).max(100_000_000);
const id = z.string().min(1).max(40);
const numeroId = z.int().min(0);

const grupo = z.enum([
  'marron',
  'azulOscuro',
  'amarillo',
  'verde',
  'naranja',
  'rojo',
  'celeste',
  'violeta',
] satisfies Grupo[]);

const parte = z.strictObject({ efectivo: monto, titulos, cartasLibre: z.int().min(0).max(2) });

export const esquemaAccion: z.ZodType<AccionCliente> = z.discriminatedUnion('tipo', [
  z.strictObject({ tipo: z.literal('tirar') }),
  z.strictObject({ tipo: z.literal('pagarMulta') }),
  z.strictObject({ tipo: z.literal('usarCartaLibre') }),
  z.strictObject({ tipo: z.literal('comprar') }),
  z.strictObject({ tipo: z.literal('rechazarCompra') }),
  z.strictObject({ tipo: z.literal('elegirCarta'), opcion: z.enum(['carta', 'pagar']) }),
  z.strictObject({ tipo: z.literal('terminarTurno') }),
  z.strictObject({ tipo: z.literal('ofertar'), monto }),
  z.strictObject({ tipo: z.literal('salirDeSubasta') }),
  z.strictObject({ tipo: z.literal('reclamarAlquiler'), alquiler: numeroId }),
  z.strictObject({ tipo: z.literal('construir'), titulos }),
  z.strictObject({ tipo: z.literal('pedirCasas'), titulos }),
  z.strictObject({ tipo: z.literal('noPedirCasas') }),
  z.strictObject({ tipo: z.literal('venderCasa'), titulo }),
  z.strictObject({ tipo: z.literal('venderGrupo'), grupo }),
  z.strictObject({ tipo: z.literal('hipotecar'), titulo }),
  z.strictObject({ tipo: z.literal('levantarHipoteca'), titulo }),
  z.strictObject({ tipo: z.literal('resolverHerencia'), titulo, levantar: z.boolean() }),
  z.strictObject({ tipo: z.literal('declararQuiebra') }),
  z.strictObject({ tipo: z.literal('proponerTrato'), a: id, ofrece: parte, pide: parte }),
  z.strictObject({ tipo: z.literal('aceptarTrato'), trato: numeroId }),
  z.strictObject({ tipo: z.literal('cancelarTrato'), trato: numeroId }),
]);

export const esquemaFicha = z.int().min(0).max(MAX_JUGADORES - 1);

export const esquemaConfig: z.ZodType<Config> = z.strictObject({
  cobroAlquiler: z.enum(['reclamo', 'automatico']),
  limiteMinutos: z.union([z.literal(30), z.literal(60), z.literal(90), z.null()]),
});

const nombre = z
  .string()
  .transform((s) => s.replace(/\s+/g, ' ').trim())
  .pipe(z.string().min(1, 'Escribí tu nombre').max(LARGO_NOMBRE, 'El nombre es muy largo'));

const codigo = z
  .string()
  .transform((s) => s.trim().toUpperCase())
  .pipe(z.string().length(LARGO_CODIGO, `El código tiene ${LARGO_CODIGO} letras`));

export const esquemaCrear = z.strictObject({ nombre, config: esquemaConfig });
export const esquemaEntrar = z.strictObject({ codigo, nombre });
export const esquemaVolver = z.strictObject({ codigo, token: z.string().max(100) });
