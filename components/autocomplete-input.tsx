'use client'

import { useId, useMemo, useState } from 'react'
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
  disabled?: boolean
}

export function AutocompleteInput({
  id,
  value,
  onChange,
  opciones,
  placeholder,
  className,
  required,
  disabled,
}: AutocompleteInputProps) {
  const [abierto, setAbierto] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const generatedId = useId()
  const listboxId = `${id ?? generatedId}-listbox`

  const sugerencias = useMemo(
    () =>
      !disabled && value.length >= 1
        ? opciones.filter((o) => o.toLowerCase().includes(value.toLowerCase())).slice(0, 5)
        : [],
    [disabled, opciones, value]
  )

  const seleccionar = (sugerencia: string) => {
    onChange(sugerencia)
    setAbierto(false)
    setActiveIndex(0)
  }

  return (
    <div className="relative">
      <Input
        id={id}
        value={value}
        role="combobox"
        aria-expanded={abierto && sugerencias.length > 0}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-activedescendant={
          abierto && sugerencias.length > 0 ? `${listboxId}-option-${activeIndex}` : undefined
        }
        onChange={(e) => {
          onChange(e.target.value)
          setAbierto(true)
          setActiveIndex(0)
        }}
        onFocus={() => {
          if (!disabled) setAbierto(true)
        }}
        onBlur={() => setTimeout(() => setAbierto(false), 150)}
        onKeyDown={(event) => {
          if (disabled) return
          if (!sugerencias.length) return

          if (event.key === 'ArrowDown') {
            event.preventDefault()
            setAbierto(true)
            setActiveIndex((current) => (current + 1) % sugerencias.length)
          }

          if (event.key === 'ArrowUp') {
            event.preventDefault()
            setAbierto(true)
            setActiveIndex((current) => (current - 1 + sugerencias.length) % sugerencias.length)
          }

          if (event.key === 'Enter' && abierto) {
            event.preventDefault()
            seleccionar(sugerencias[activeIndex] ?? sugerencias[0])
          }

          if (event.key === 'Escape') {
            setAbierto(false)
          }
        }}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        className={cn('rounded-lg', className)}
      />
      {abierto && sugerencias.length > 0 && (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute z-50 mt-1 w-full rounded-lg border border-border bg-card shadow-lg overflow-hidden"
        >
          {sugerencias.map((s, index) => (
            <li key={s}>
              <button
                id={`${listboxId}-option-${index}`}
                type="button"
                role="option"
                aria-selected={index === activeIndex}
                onMouseDown={() => seleccionar(s)}
                onMouseEnter={() => setActiveIndex(index)}
                className={cn(
                  'flex min-h-[44px] w-full items-center px-4 text-left text-sm transition-colors',
                  index === activeIndex ? 'bg-accent' : 'hover:bg-accent'
                )}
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
