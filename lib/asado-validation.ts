import { z } from 'zod'
import { normalizarNombre } from '@/lib/utils'

export const asadoSchema = z.object({
  fecha: z.string().min(1, 'La fecha es requerida'),
  lugar: z.string().min(2, 'El lugar debe tener al menos 2 caracteres').max(100),
  montoTotal: z
    .number({ invalid_type_error: 'El monto debe ser un número' })
    .finite('El monto debe ser válido')
    .min(0, 'El monto no puede ser negativo'),
  asistentes: z.array(z.string()).min(1, 'Debe haber al menos un asistente'),
})

export function limpiarAsistentes(nombres: string[]): string[] {
  return nombres.map(normalizarNombre).filter((nombre) => nombre.length > 0)
}
