'use client'

import { useEffect, useRef, useState } from 'react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

interface AutocompleteInputProps {
  id?: string
  value: string
  onChange: (value: string) => void
  onSearch: (query: string) => Promise<string[]>
  placeholder?: string
  className?: string
  required?: boolean
}

export function AutocompleteInput({
  id,
  value,
  onChange,
  onSearch,
  placeholder,
  className,
  required,
}: AutocompleteInputProps) {
  const [sugerencias, setSugerencias] = useState<string[]>([])
  const [abierto, setAbierto] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const onSearchRef = useRef(onSearch)
  onSearchRef.current = onSearch

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)

    if (value.length < 1) {
      setSugerencias([])
      setAbierto(false)
      return
    }

    debounceRef.current = setTimeout(async () => {
      const resultados = await onSearchRef.current(value)
      setSugerencias(resultados)
      setAbierto(resultados.length > 0)
    }, 300)

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [value])

  const seleccionar = (sugerencia: string) => {
    onChange(sugerencia)
    setAbierto(false)
    setSugerencias([])
  }

  return (
    <div className="relative">
      <Input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => setTimeout(() => setAbierto(false), 150)}
        onFocus={() => { if (sugerencias.length > 0) setAbierto(true) }}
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
