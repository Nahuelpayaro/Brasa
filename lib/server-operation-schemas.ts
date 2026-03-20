import { z } from 'zod'
import { normalizarNombre } from '@/lib/utils'

const nombreSchema = z.string().transform(normalizarNombre).pipe(z.string().min(1).max(80))

export const asadoWriteSchema = z.object({
  id: z.string().uuid(),
  numero: z.number().int().positive(),
  fecha: z.string().min(1),
  lugar: z.string().trim().min(2).max(100),
  asistentes: z.array(nombreSchema).min(1).max(60),
  montoTotal: z.number().finite().min(0).max(10_000_000),
  notas: z.string().trim().max(1000).optional(),
  fotos: z.array(z.string().url()).max(8),
  createdAt: z.string().min(1),
})

export const gastosWriteSchema = z.object({
  asadoId: z.string().uuid(),
  gastos: z
    .array(
      z.object({
        nombre: nombreSchema,
        monto: z.number().finite().min(0).max(10_000_000),
      })
    )
    .max(60),
})

export const divisionWriteSchema = z.object({
  nombre: z.string().trim().min(2).max(120),
  total: z.number().finite().min(0).max(10_000_000),
  asadoId: z.string().uuid().optional(),
  participantes: z
    .array(
      z.object({
        nombre: nombreSchema,
        monto: z.number().finite().min(0).max(10_000_000),
      })
    )
    .min(2)
    .max(60),
})

export const aliasWriteSchema = z.object({
  nombre: nombreSchema,
  alias: z.string().trim().min(3).max(120),
})
