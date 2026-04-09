'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useScroll, useTransform, motion, useReducedMotion } from 'framer-motion'
import { Flame, HelpCircle, LogOut, Settings2, User } from 'lucide-react'

import { ProfileSheet } from '@/components/profile-sheet'
import { useOnboardingActions } from '@/components/onboarding-provider'
import { useAuthSession, signOut } from '@/lib/auth/hooks'
import { ThemeToggle } from '@/components/theme-toggle'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { PROFILE_UPDATED_EVENT, type ProfileUpdatedEventDetail } from '@/lib/profile'
import { cn } from '@/lib/utils'

function HeaderContent() {
  const router = useRouter()
  const shouldReduceMotion = useReducedMotion()
  const { scrollY } = useScroll()
  const { session, isAuthenticated, refetch } = useAuthSession()
  const { openHelpCenter } = useOnboardingActions()
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [profilePreview, setProfilePreview] = useState<ProfileUpdatedEventDetail | null>(null)

  useEffect(() => {
    function handleProfileUpdated(event: Event) {
      const profileEvent = event as CustomEvent<ProfileUpdatedEventDetail>

      setProfilePreview(profileEvent.detail)
      void refetch()
    }

    window.addEventListener(PROFILE_UPDATED_EVENT, handleProfileUpdated)

    return () => {
      window.removeEventListener(PROFILE_UPDATED_EVENT, handleProfileUpdated)
    }
  }, [refetch, session?.user?.email])

  async function handleLogout() {
    await signOut()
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

  const activeProfilePreview = profilePreview?.userId === session?.user?.id ? profilePreview : null
  const userName = activeProfilePreview?.nombre ?? session?.user?.name ?? session?.user?.email ?? null
  const userUsername = activeProfilePreview?.username ?? null

  return (
    <>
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
            {isAuthenticated && userName && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                    aria-label="Menú de usuario"
                  >
                    <User className="h-5 w-5" aria-hidden />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="font-normal">
                    <p className="truncate text-sm font-semibold text-foreground">{userName}</p>
                    {userUsername ? <p className="truncate text-xs text-muted-foreground">@{userUsername}</p> : null}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={(event) => {
                      event.preventDefault()
                      openHelpCenter()
                    }}
                    className="cursor-pointer"
                  >
                    <HelpCircle className="mr-2 h-4 w-4" aria-hidden />
                    Ver guía rápida
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={(event) => {
                      event.preventDefault()
                      setIsProfileOpen(true)
                    }}
                    className="cursor-pointer"
                  >
                    <Settings2 className="mr-2 h-4 w-4" aria-hidden />
                    Editar perfil
                  </DropdownMenuItem>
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

      <ProfileSheet email={session?.user?.email} open={isProfileOpen} onOpenChange={setIsProfileOpen} />
    </>
  )
}

export function Header() {
  return (
    <Suspense fallback={null}>
      <HeaderContent />
    </Suspense>
  )
}
