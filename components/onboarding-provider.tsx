'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react'
import { Flame, ListChecks, MoveRight, Sparkles } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  ONBOARDING_DEFAULT_STATE,
  type OnboardingActionId,
  type OnboardingHintId,
  type OnboardingState,
  getOnboardingStorageKey,
  parseOnboardingState,
} from '@/lib/onboarding'
import { useAuthSession } from '@/lib/auth/hooks'
import { cn } from '@/lib/utils'

interface OnboardingSnapshot {
  isReady: boolean
  state: OnboardingState
}

interface OnboardingStore {
  getSnapshot: () => OnboardingSnapshot
  setSnapshot: (updater: (current: OnboardingSnapshot) => OnboardingSnapshot) => OnboardingSnapshot
  subscribe: (listener: () => void) => () => void
}

interface OnboardingActions {
  openHelpCenter: () => void
  openWelcome: () => void
  maybeOpenWelcome: (eligible: boolean) => void
  completeWelcome: () => void
  dismissWelcome: () => void
  dismissChecklist: () => void
  restoreChecklist: () => void
  toggleChecklist: () => void
  dismissHint: (hintId: OnboardingHintId) => void
  isHintDismissed: (hintId: OnboardingHintId) => boolean
  markAction: (actionId: OnboardingActionId) => void
}

interface OnboardingContextValue extends OnboardingActions {
  isReady: boolean
  state: OnboardingState
}

const OnboardingStoreContext = createContext<OnboardingStore | null>(null)
const OnboardingActionsContext = createContext<OnboardingActions | null>(null)
const ONBOARDING_STORAGE_EVENT = 'brasa:onboarding-storage'

const WELCOME_SLIDES = [
  {
    eyebrow: 'Bienvenido a Brasa',
    title: 'Organizá cada asado en un solo lugar',
    description: 'Fecha, lugar, asistentes y costo base en una vista simple, cálida y pensada para usar desde el celu.',
  },
  {
    eyebrow: 'Compra con más criterio',
    title: 'Usá la calculadora para estimar qué comprar',
    description: 'Elegí cuántos comen, qué cortes querés y cómo lo vas a servir para arrancar con una compra razonable.',
  },
  {
    eyebrow: 'Cuentas claras',
    title: 'Probá la divisora sin mezclar conceptos',
    description: 'Separá los aportes del grupo del costo base del asado y después sumá invitaciones, fotos e historial a tu ritmo.',
  },
] as const

function areBooleanRecordsEqual<T extends string>(
  left: Partial<Record<T, true>>,
  right: Partial<Record<T, true>>
) {
  const keys = new Set([...Object.keys(left), ...Object.keys(right)])

  for (const key of keys) {
    const typedKey = key as T

    if (Boolean(left[typedKey]) !== Boolean(right[typedKey])) {
      return false
    }
  }

  return true
}

function areOnboardingStatesEqual(left: OnboardingState, right: OnboardingState) {
  return (
    left.version === right.version &&
    left.welcomeCompleted === right.welcomeCompleted &&
    left.welcomeDismissed === right.welcomeDismissed &&
    left.checklistCollapsed === right.checklistCollapsed &&
    left.checklistDismissed === right.checklistDismissed &&
    areBooleanRecordsEqual(left.dismissedHints, right.dismissedHints) &&
    areBooleanRecordsEqual(left.actions, right.actions)
  )
}

function createOnboardingStore(initialSnapshot: OnboardingSnapshot): OnboardingStore {
  let snapshot = initialSnapshot
  const listeners = new Set<() => void>()

  return {
    getSnapshot: () => snapshot,
    setSnapshot: (updater) => {
      const nextSnapshot = updater(snapshot)

      if (
        snapshot.isReady === nextSnapshot.isReady &&
        areOnboardingStatesEqual(snapshot.state, nextSnapshot.state)
      ) {
        return snapshot
      }

      snapshot = nextSnapshot
      listeners.forEach((listener) => listener())
      return snapshot
    },
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const { session } = useAuthSession()
  const userKey = session?.user?.id ?? session?.user?.email ?? 'guest'

  return <OnboardingProviderInner key={userKey} userKey={userKey}>{children}</OnboardingProviderInner>
}

function OnboardingProviderInner({ children, userKey }: { children: ReactNode; userKey: string }) {
  const [activeDialog, setActiveDialog] = useState<'welcome' | 'help' | null>(null)
  const [welcomeIndex, setWelcomeIndex] = useState(0)
  const [store] = useState<OnboardingStore>(() =>
    createOnboardingStore({
      isReady: false,
      state: ONBOARDING_DEFAULT_STATE,
    })
  )

  useEffect(() => {
    if (typeof window === 'undefined') return

    const storageKey = getOnboardingStorageKey(userKey)

    const syncState = () => {
      const parsedState = parseOnboardingState(window.localStorage.getItem(storageKey))

      store.setSnapshot((current) => ({
        ...current,
        isReady: true,
        state: parsedState,
      }))
    }

    const handleStorageChange = (event: Event) => {
      const customEvent = event as CustomEvent<{ key?: string }>
      const changedKey = customEvent.detail?.key

      if (!changedKey || changedKey === storageKey) {
        syncState()
      }
    }

    const handleNativeStorage = (event: StorageEvent) => {
      if (!event.key || event.key === storageKey) {
        syncState()
      }
    }

    syncState()
    window.addEventListener(ONBOARDING_STORAGE_EVENT, handleStorageChange as EventListener)
    window.addEventListener('storage', handleNativeStorage)

    return () => {
      window.removeEventListener(ONBOARDING_STORAGE_EVENT, handleStorageChange as EventListener)
      window.removeEventListener('storage', handleNativeStorage)
    }
  }, [store, userKey])

  const persistState = useCallback(
    (updater: (current: OnboardingState) => OnboardingState) => {
      if (typeof window === 'undefined') return ONBOARDING_DEFAULT_STATE

      const storageKey = getOnboardingStorageKey(userKey)
      const currentState = parseOnboardingState(window.localStorage.getItem(storageKey))
      const nextState = updater(currentState)

      if (areOnboardingStatesEqual(currentState, nextState)) {
        return currentState
      }

      window.localStorage.setItem(storageKey, JSON.stringify(nextState))
      store.setSnapshot((current) => ({
        ...current,
        isReady: true,
        state: nextState,
      }))
      window.dispatchEvent(new CustomEvent(ONBOARDING_STORAGE_EVENT, { detail: { key: storageKey } }))

      return nextState
    },
    [store, userKey]
  )

  const openHelpCenter = useCallback(() => {
    setWelcomeIndex(0)
    setActiveDialog('help')
  }, [])

  const openWelcome = useCallback(() => {
    setWelcomeIndex(0)
    setActiveDialog('welcome')
  }, [])

  const maybeOpenWelcome = useCallback(
    (eligible: boolean) => {
      const snapshot = store.getSnapshot()

      if (!snapshot.isReady || !eligible || activeDialog !== null) return
      if (snapshot.state.welcomeCompleted || snapshot.state.welcomeDismissed) return

      setWelcomeIndex(0)
      setActiveDialog('welcome')
    },
    [activeDialog, store]
  )

  const completeWelcome = useCallback(() => {
    persistState((current) => ({
      ...current,
      welcomeCompleted: true,
      welcomeDismissed: false,
    }))
    setActiveDialog(null)
  }, [persistState])

  const dismissWelcome = useCallback(() => {
    persistState((current) => {
      if (current.welcomeDismissed) {
        return current
      }

      return {
        ...current,
        welcomeDismissed: true,
      }
    })
    setActiveDialog(null)
  }, [persistState])

  const dismissChecklist = useCallback(() => {
    persistState((current) => {
      if (current.checklistDismissed) {
        return current
      }

      return {
        ...current,
        checklistDismissed: true,
      }
    })
  }, [persistState])

  const toggleChecklist = useCallback(() => {
    persistState((current) => ({
      ...current,
      checklistCollapsed: !current.checklistCollapsed,
      checklistDismissed: false,
    }))
  }, [persistState])

  const restoreChecklist = useCallback(() => {
    persistState((current) => {
      if (!current.checklistDismissed && !current.checklistCollapsed) {
        return current
      }

      return {
        ...current,
        checklistDismissed: false,
        checklistCollapsed: false,
      }
    })
  }, [persistState])

  const dismissHint = useCallback(
    (hintId: OnboardingHintId) => {
      persistState((current) => {
        if (current.dismissedHints[hintId]) {
          return current
        }

        return {
          ...current,
          dismissedHints: {
            ...current.dismissedHints,
            [hintId]: true,
          },
        }
      })
    },
    [persistState]
  )

  const isHintDismissed = useCallback(
    (hintId: OnboardingHintId) => Boolean(store.getSnapshot().state.dismissedHints[hintId]),
    [store]
  )

  const markAction = useCallback(
    (actionId: OnboardingActionId) => {
      persistState((current) => {
        if (current.actions[actionId]) return current

        return {
          ...current,
          actions: {
            ...current.actions,
            [actionId]: true,
          },
        }
      })
    },
    [persistState]
  )

  const actions = useMemo<OnboardingActions>(
    () => ({
      openHelpCenter,
      openWelcome,
      maybeOpenWelcome,
      completeWelcome,
      dismissWelcome,
      dismissChecklist,
      restoreChecklist,
      toggleChecklist,
      dismissHint,
      isHintDismissed,
      markAction,
    }),
    [
      completeWelcome,
      dismissChecklist,
      dismissHint,
      dismissWelcome,
      isHintDismissed,
      markAction,
      maybeOpenWelcome,
      openHelpCenter,
      openWelcome,
      restoreChecklist,
      toggleChecklist,
    ]
  )

  const isWelcomeOpen = activeDialog === 'welcome'
  const isHelpOpen = activeDialog === 'help'

  return (
    <OnboardingStoreContext.Provider value={store}>
      <OnboardingActionsContext.Provider value={actions}>
        {children}

        {isWelcomeOpen ? (
          <WelcomeDialog
            dismissWelcome={dismissWelcome}
            completeWelcome={completeWelcome}
            welcomeIndex={welcomeIndex}
            setWelcomeIndex={setWelcomeIndex}
            onOpenChange={(open) => {
              if (open) {
                setActiveDialog('welcome')
                return
              }

              dismissWelcome()
            }}
          />
        ) : null}

        {isHelpOpen ? (
          <HelpDialog
            onOpenChange={(open) => setActiveDialog(open ? 'help' : null)}
            openWelcome={openWelcome}
            restoreChecklist={restoreChecklist}
            closeHelp={() => setActiveDialog(null)}
          />
        ) : null}
      </OnboardingActionsContext.Provider>
    </OnboardingStoreContext.Provider>
  )
}

function WelcomeDialog({
  dismissWelcome,
  completeWelcome,
  welcomeIndex,
  setWelcomeIndex,
  onOpenChange,
}: {
  dismissWelcome: () => void
  completeWelcome: () => void
  welcomeIndex: number
  setWelcomeIndex: Dispatch<SetStateAction<number>>
  onOpenChange: (open: boolean) => void
}) {
  const isLastSlide = welcomeIndex === WELCOME_SLIDES.length - 1
  const activeSlide = WELCOME_SLIDES[welcomeIndex]

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="max-w-[calc(100%-1.5rem)] overflow-hidden rounded-[2rem] border-0 bg-background p-0 shadow-[0_20px_80px_rgba(54,22,4,0.28)] sm:max-w-md">
        <div className="relative overflow-hidden bg-gradient-to-br from-[#fff4ec] via-[#fffaf5] to-[#ffe2ca] p-6 dark:from-[#2b1208] dark:via-[#1b120d] dark:to-[#3d1d10]">
          <div className="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-primary/10 blur-2xl" />
          <div className="absolute bottom-0 left-0 h-24 w-24 rounded-full bg-[#ffcf99]/20 blur-2xl dark:bg-primary/15" />
          <div className="relative space-y-6">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2 rounded-full bg-background/80 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-primary shadow-sm">
                <Sparkles className="h-3.5 w-3.5" />
                {activeSlide.eyebrow}
              </div>
              <button
                type="button"
                onClick={dismissWelcome}
                className="min-h-[44px] rounded-full px-3 text-xs font-bold uppercase tracking-[0.16em] text-on-surface-variant transition-colors hover:text-on-surface"
              >
                Omitir
              </button>
            </div>

            <div className="space-y-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-[1.5rem] bg-background/85 shadow-sm dark:bg-black/20">
                <Flame className="h-7 w-7 text-primary" />
              </div>
              <DialogHeader className="space-y-3 text-left">
                <DialogTitle className="font-headline text-3xl font-black leading-tight tracking-tight text-on-surface">
                  {activeSlide.title}
                </DialogTitle>
                <DialogDescription className="text-sm leading-6 text-on-surface-variant">
                  {activeSlide.description}
                </DialogDescription>
              </DialogHeader>
            </div>

            <div className="flex gap-2">
              {WELCOME_SLIDES.map((slide, index) => (
                <span
                  key={slide.title}
                  className={cn(
                    'h-2 rounded-full transition-all',
                    index === welcomeIndex ? 'w-8 bg-primary' : 'w-2 bg-primary/25'
                  )}
                />
              ))}
            </div>

            <DialogFooter className="flex-row items-center justify-between gap-3 sm:flex-row sm:justify-between">
              <Button
                type="button"
                variant="ghost"
                className="h-12 min-w-[96px] rounded-full"
                onClick={() => setWelcomeIndex((current) => Math.max(0, current - 1))}
                disabled={welcomeIndex === 0}
              >
                Atrás
              </Button>
              <Button
                type="button"
                className="signature-gradient h-12 min-w-[172px] rounded-full px-6 font-bold text-on-primary hover:bg-transparent hover:text-on-primary"
                onClick={() => {
                  if (isLastSlide) {
                    completeWelcome()
                    return
                  }

                  setWelcomeIndex((current) => Math.min(WELCOME_SLIDES.length - 1, current + 1))
                }}
              >
                {isLastSlide ? 'Empezar con Brasa' : 'Seguir'}
                {!isLastSlide ? <MoveRight className="h-4 w-4" /> : null}
              </Button>
            </DialogFooter>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function HelpDialog({
  onOpenChange,
  openWelcome,
  restoreChecklist,
  closeHelp,
}: {
  onOpenChange: (open: boolean) => void
  openWelcome: () => void
  restoreChecklist: () => void
  closeHelp: () => void
}) {
  return (
    <Dialog open onOpenChange={onOpenChange}>
          <DialogContent className="max-w-[calc(100%-1.5rem)] rounded-[2rem] border border-outline-variant/20 bg-background p-6 shadow-[0_20px_80px_rgba(54,22,4,0.18)] sm:max-w-md">
            <DialogHeader className="text-left">
          <div className="mb-2 inline-flex w-fit items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-primary">
            <ListChecks className="h-3.5 w-3.5" />
            Guía rápida
          </div>
              <DialogTitle className="font-headline text-2xl font-black tracking-tight text-on-surface">
                Poné Brasa en marcha sin perder tiempo
              </DialogTitle>
              <DialogDescription className="text-sm leading-6 text-on-surface-variant">
                Arrancá por los tres hitos que mejor explican Brasa: crear un asado, estimar la compra y probar la divisora.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3">
              {[
                'Creá el primer asado para dejar fecha, lugar, asistentes y costo base en un solo lugar.',
                'Usá la calculadora para estimar una compra razonable según cuántos comen y cómo lo vas a servir.',
                'Probá la divisora para separar aportes del grupo sin mezclarlo con el costo base del asado.',
                'Después podés sumar invitaciones, fotos y estadísticas sin apurarte: aparecen cuando las necesitás.',
              ].map((item) => (
                <div
                  key={item}
              className="rounded-[1.25rem] border border-outline-variant/15 bg-surface-container-low px-4 py-3 text-sm leading-6 text-on-surface-variant dark:border-white/10 dark:bg-white/[0.03]"
            >
              {item}
            </div>
          ))}
        </div>

        <DialogFooter className="mt-2 gap-3 sm:flex-row sm:justify-between">
          <div className="flex w-full flex-col gap-3 sm:flex-row sm:justify-between">
            <Button type="button" variant="outline" className="h-12 rounded-full" onClick={openWelcome}>
              Ver bienvenida otra vez
            </Button>
            <Button type="button" variant="outline" className="h-12 rounded-full" onClick={restoreChecklist}>
              Mostrar checklist
            </Button>
            <Button type="button" className="h-12 rounded-full px-6" onClick={closeHelp}>
              Listo, sigo
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function useOnboardingStore() {
  const context = useContext(OnboardingStoreContext)

  if (!context) {
    throw new Error('useOnboarding debe usarse dentro de OnboardingProvider')
  }

  return context
}

function useOnboardingStoreSelector<T>(selector: (snapshot: OnboardingSnapshot) => T) {
  const store = useOnboardingStore()

  return useSyncExternalStore(
    store.subscribe,
    () => selector(store.getSnapshot()),
    () => selector(store.getSnapshot())
  )
}

export function useOnboardingActions() {
  const context = useContext(OnboardingActionsContext)

  if (!context) {
    throw new Error('useOnboarding debe usarse dentro de OnboardingProvider')
  }

  return context
}

export function useOnboardingIsReady() {
  return useOnboardingStoreSelector((snapshot) => snapshot.isReady)
}

export function useOnboardingState() {
  return useOnboardingStoreSelector((snapshot) => snapshot.state)
}

export function useOnboardingHintDismissed(hintId: OnboardingHintId) {
  return useOnboardingStoreSelector((snapshot) => Boolean(snapshot.state.dismissedHints[hintId]))
}

export function useOnboardingActionCompleted(actionId: OnboardingActionId) {
  return useOnboardingStoreSelector((snapshot) => Boolean(snapshot.state.actions[actionId]))
}

export function useOnboardingChecklistCollapsed() {
  return useOnboardingStoreSelector((snapshot) => snapshot.state.checklistCollapsed)
}

export function useOnboardingChecklistDismissed() {
  return useOnboardingStoreSelector((snapshot) => snapshot.state.checklistDismissed)
}

export function useOnboarding() {
  const actions = useOnboardingActions()
  const isReady = useOnboardingIsReady()
  const state = useOnboardingState()

  return {
    isReady,
    state,
    ...actions,
  } satisfies OnboardingContextValue
}
