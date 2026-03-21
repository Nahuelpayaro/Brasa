'use client'

import Link from 'next/link'
import { Plus } from 'lucide-react'

export function NewAsadoFab() {
  return (
    <Link
      href="/nuevo"
      aria-label="Crear nuevo asado"
      className="fixed bottom-28 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-2xl bg-ember-gradient text-on-primary shadow-[0_8px_24px_rgba(162,56,0,0.3)] transition-all duration-200 hover:scale-110 active:scale-95 dark:text-white dark:shadow-[0_8px_32px_rgba(249,115,22,0.3)]"
    >
      <Plus className="h-8 w-8 font-bold" strokeWidth={2.5} />
    </Link>
  )
}
