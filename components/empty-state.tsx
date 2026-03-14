'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Flame, Plus } from 'lucide-react'

export function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
      <div className="rounded-2xl bg-primary/10 p-5 mb-6">
        <Flame className="h-10 w-10 text-primary" />
      </div>
      <h2 className="text-xl font-semibold mb-2">Todavia no hay asados</h2>
      <p className="text-muted-foreground mb-8 max-w-xs text-sm">
        Registra tu primer asado para empezar a trackear las juntadas del grupo
      </p>
      <Link href="/nuevo">
        <Button size="lg" className="gap-2 rounded-xl shadow-sm">
          <Plus className="h-5 w-5" />
          Registrar primer asado
        </Button>
      </Link>
    </div>
  )
}
