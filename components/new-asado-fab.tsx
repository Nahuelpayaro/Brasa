'use client'

import Link from 'next/link'
import { Plus } from 'lucide-react'

export function NewAsadoFab() {
  return (
    <Link
      href="/nuevo"
      aria-label="Crear nuevo asado"
      className="fixed bottom-[7.2rem] right-4 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_18px_48px_rgba(214,106,45,0.35)] transition-all duration-300 hover:scale-[1.03] hover:shadow-[0_22px_60px_rgba(214,106,45,0.42)] active:scale-95 md:bottom-5 md:right-[max(1.5rem,calc(50%-26rem))] md:h-13 md:w-13 md:border md:border-primary/20"
    >
      <Plus className="h-6 w-6" />
    </Link>
  )
}
