'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Flame, Plus, BarChart3, Home } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Header() {
  const pathname = usePathname()

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-primary/10">
            <Flame className="h-5 w-5 text-primary" />
          </div>
          <span className="font-bold text-lg tracking-tight">Asados</span>
        </Link>

        <nav className="flex items-center gap-1">
          <Link href="/">
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                'gap-2 rounded-lg min-h-[44px] px-3',
                pathname === '/' && 'bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary'
              )}
            >
              <Home className="h-4 w-4" />
              <span className="hidden sm:inline">Inicio</span>
            </Button>
          </Link>
          <Link href="/estadisticas">
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                'gap-2 rounded-lg min-h-[44px] px-3',
                pathname === '/estadisticas' && 'bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary'
              )}
            >
              <BarChart3 className="h-4 w-4" />
              <span className="hidden sm:inline">Stats</span>
            </Button>
          </Link>
          <Link href="/nuevo" className="ml-2">
            <Button size="sm" className="gap-2 rounded-lg shadow-sm min-h-[44px] px-3">
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Nuevo</span>
            </Button>
          </Link>
        </nav>
      </div>
    </header>
  )
}
