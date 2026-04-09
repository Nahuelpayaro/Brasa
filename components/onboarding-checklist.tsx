'use client'

import Link from 'next/link'
import { ChevronDown, ChevronUp, CheckCircle2, Circle, Flame, Calculator, PiggyBank, Plus } from 'lucide-react'

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Progress } from '@/components/ui/progress'
import { Button } from '@/components/ui/button'
import {
  useOnboardingActions,
  useOnboardingActionCompleted,
  useOnboardingChecklistCollapsed,
  useOnboardingChecklistDismissed,
  useOnboardingIsReady,
} from '@/components/onboarding-provider'
import { getChecklistCompletion, getChecklistProgress } from '@/lib/onboarding'
import type { Asado } from '@/lib/types'
import { cn } from '@/lib/utils'

export function OnboardingChecklist({ asados }: { asados: Asado[] }) {
  const isReady = useOnboardingIsReady()
  const checklistDismissed = useOnboardingChecklistDismissed()
  const checklistCollapsed = useOnboardingChecklistCollapsed()
  const usedCalculatorCompleted = useOnboardingActionCompleted('usedCalculator')
  const { dismissChecklist, toggleChecklist } = useOnboardingActions()

  if (!isReady || checklistDismissed) return null

  const progress = getChecklistProgress(asados, {
    usedCalculator: usedCalculatorCompleted ? true : undefined,
  })
  const completion = getChecklistCompletion(progress)

  const items = [
    {
      key: 'createdFirstAsado',
      label: 'Crear tu primer asado',
      done: progress.createdFirstAsado,
      href: '/nuevo',
      icon: Plus,
    },
    {
      key: 'usedCalculator',
      label: 'Usar la calculadora',
      done: progress.usedCalculator,
      href: '/calculadora',
      icon: Calculator,
    },
    {
      key: 'usedSplitter',
      label: 'Probar la divisora',
      done: progress.usedSplitter,
      href: '/divisora',
      icon: PiggyBank,
    },
  ] as const

  return (
    <Collapsible open={!checklistCollapsed} onOpenChange={toggleChecklist}>
      <section className="mb-6 overflow-hidden rounded-[1.75rem] border border-outline-variant/15 bg-surface-container-low/85 p-4 shadow-[0_18px_60px_rgba(92,43,12,0.08)] dark:border-white/10 dark:bg-white/[0.04]">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-primary">
              <Flame className="h-3.5 w-3.5" />
              Activación Brasa
            </div>
            <div>
              <h2 className="font-headline text-xl font-black tracking-tight text-on-surface">
                {completion.percent === 100 ? 'Ya tenés el fuego prendido' : 'Te faltan poquitos pasos'}
              </h2>
              <p className="mt-1 text-sm leading-6 text-on-surface-variant">
                {completion.completed} de {completion.total} acciones listas para dejar Brasa andando sin fricción.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={dismissChecklist}
            className="min-h-[44px] rounded-full px-3 text-xs font-bold uppercase tracking-[0.14em] text-on-surface-variant transition-colors hover:text-on-surface"
          >
            Cerrar
          </button>
        </div>

        <div className="mt-4 space-y-2">
          <Progress value={completion.percent} className="h-2.5 bg-primary/15" />
          <div className="text-xs font-semibold uppercase tracking-[0.16em] text-on-surface-variant">
            {completion.percent}% listo
          </div>
        </div>

        <CollapsibleTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            className="mt-3 h-11 w-full justify-between rounded-2xl border border-outline-variant/15 bg-background/70 px-4 text-sm font-bold hover:bg-accent/60 dark:border-white/10 dark:bg-black/10"
          >
            Ver checklist
            {checklistCollapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </Button>
        </CollapsibleTrigger>

        <CollapsibleContent className="mt-4 space-y-2">
          {items.map((item) => {
            const Icon = item.icon

            return (
              <Link
                key={item.key}
                href={item.href}
                className="flex min-h-[52px] items-center justify-between gap-3 rounded-[1.25rem] border border-outline-variant/12 bg-background/60 px-4 py-3 transition-colors hover:border-primary/25 hover:bg-primary/5 dark:border-white/8 dark:bg-black/10"
              >
                <div className="flex items-center gap-3">
                  <div className={cn('flex h-10 w-10 items-center justify-center rounded-full', item.done ? 'bg-primary/15 text-primary' : 'bg-surface-container text-on-surface-variant')}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="text-sm font-semibold text-on-surface">{item.label}</span>
                </div>
                {item.done ? (
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                ) : (
                  <Circle className="h-5 w-5 text-on-surface-variant" />
                )}
              </Link>
            )
          })}
        </CollapsibleContent>
      </section>
    </Collapsible>
  )
}
