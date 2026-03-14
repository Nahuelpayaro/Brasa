import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Parsea una fecha YYYY-MM-DD sin conversión de timezone
export function formatearFecha(fecha: string, opciones?: Intl.DateTimeFormatOptions): string {
  const [year, month, day] = fecha.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('es-AR', opciones)
}
