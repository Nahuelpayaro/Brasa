'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useScroll, useTransform, motion, useReducedMotion } from 'framer-motion'
import { Flame, LogOut, User } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { ThemeToggle } from '@/components/theme-toggle'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

export function Header() {
  const router = useRouter()
  const shouldReduceMotion = useReducedMotion()
  const { scrollY } = useScroll()
  const [nombre, setNombre] = useState<string | null>(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      const meta = data.user?.user_metadata
      setNombre(meta?.nombre ?? meta?.email ?? null)
    })
  }, [])

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const blur = useTransform(scrollY, [0, 40], ['blur(0px)', 'blur(12px)'])
  const borderOpacity = useTransform(scrollY, [0, 40], [0, 1])
  const boxShadow = useTransform(
    scrollY,
    [0, 40],
    [
      '0 0 #0000',
      '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
    ]
  )

  return (
    <motion.header
      className="relative fixed top-0 z-50 w-full border-b border-transparent bg-surface/80 dark:border-transparent dark:bg-[#131313]/60"
      style={
        shouldReduceMotion
          ? {
              backdropFilter: 'blur(0px)',
              boxShadow: 'none',
            }
          : {
              backdropFilter: blur,
              boxShadow: boxShadow,
            }
      }
    >
      <motion.div
        aria-hidden
        className="pointer-events-none absolute bottom-0 left-0 right-0 h-px bg-border dark:bg-outline-variant/25"
        style={shouldReduceMotion ? { opacity: 0 } : { opacity: borderOpacity }}
      />
      <div className="relative mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-6">
        <Link
          href="/"
          className="group flex min-h-[44px] items-center gap-2 font-headline text-2xl font-extrabold tracking-tighter text-primary-dim dark:text-on-surface"
        >
          <Flame
            className={cn(
              'h-7 w-7 text-primary dark:text-[#ffb690]',
              !shouldReduceMotion && 'header-flame-flicker'
            )}
            aria-hidden
          />
          <span>Brasa</span>
        </Link>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          {nombre && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  aria-label="Menú de usuario"
                >
                  <User className="h-5 w-5" aria-hidden />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel className="font-normal">
                  <p className="text-sm font-semibold text-foreground">{nombre}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="cursor-pointer text-destructive focus:text-destructive"
                >
                  <LogOut className="mr-2 h-4 w-4" aria-hidden />
                  Cerrar sesión
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </motion.header>
  )
}
