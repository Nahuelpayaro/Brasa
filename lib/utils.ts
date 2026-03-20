import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

const currencyFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Parsea una fecha YYYY-MM-DD sin conversión de timezone
export function formatearFecha(fecha: string, opciones?: Intl.DateTimeFormatOptions): string {
  const [year, month, day] = fecha.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('es-AR', opciones)
}

export function formatearMoneda(monto: number): string {
  return currencyFormatter.format(monto)
}

export function normalizarNombre(nombre: string): string {
  const limpio = nombre.trim()
  if (!limpio) return ''

  return limpio
    .split(/\s+/)
    .map((parte) => parte.charAt(0).toUpperCase() + parte.slice(1).toLowerCase())
    .join(' ')
}

export function getErrorMessage(error: unknown, fallback = 'Ocurrió un error inesperado'): string {
  if (error instanceof Error && error.message) return error.message
  if (typeof error === 'string' && error.trim().length > 0) return error
  return fallback
}
