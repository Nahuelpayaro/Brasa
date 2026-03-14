'use client'

import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

interface AutocompleteInputProps {
  id?: string
  value: string
  onChange: (value: string) => void
  opciones: string[]
  placeholder?: string
  className?: string
  required?: boolean
}

export function AutocompleteInput({
  id,
  value,
  onChange,
  opciones,
  placeholder,
  className,
  required,
}: AutocompleteInputProps) {
  const [abierto, setAbierto] = useState(false)

  const sugerencias =
    value.length >= 1
      ? opciones.filter((o) => o.toLowerCase().includes(value.toLowerCase())).slice(0, 5)
      : []

  const seleccionar = (sugerencia: string) => {
    onChange(sugerencia)
    setAbierto(false)
  }

  return (
    <div className="relative">
      <Input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setAbierto(true)}
        onBlur={() => setTimeout(() => setAbierto(false), 150)}
        placeholder={placeholder}
        required={required}
        className={cn('rounded-lg', className)}
      />
      {abierto && sugerencias.length > 0 && (
        <ul
          role="listbox"
          className="absolute z-50 mt-1 w-full rounded-lg border border-border bg-card shadow-lg overflow-hidden"
        >
          {sugerencias.map((s) => (
            <li key={s}>
              <button
                type="button"
                onMouseDown={() => seleccionar(s)}
                className="w-full text-left px-4 text-sm hover:bg-accent transition-colors min-h-[44px] flex items-center"
              >
                {s}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
