'use client'

import type { LucideIcon } from 'lucide-react'
import { Sparkles, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface OnboardingInlineHintProps {
  title: string
  description: string
  icon?: LucideIcon
  accent?: 'warm' | 'neutral'
  ctaLabel?: string
  onCta?: () => void
  onDismiss: () => void
}

export function OnboardingInlineHint({
  title,
  description,
  icon: Icon = Sparkles,
  accent = 'warm',
  ctaLabel,
  onCta,
  onDismiss,
}: OnboardingInlineHintProps) {
  return (
    <div
      className={cn(
        'rounded-[1.5rem] border px-4 py-4 shadow-sm',
        accent === 'warm'
          ? 'border-[#efc5a6] bg-[#fff4eb] text-[#6d3515] dark:border-[#6d3a1f] dark:bg-[#2b1710] dark:text-[#ffd9c1]'
          : 'border-outline-variant/20 bg-surface-container-low text-on-surface dark:border-white/10 dark:bg-white/[0.04]'
      )}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-background/70">
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-black tracking-tight">{title}</p>
              <p className="mt-1 text-sm leading-6 opacity-90">{description}</p>
            </div>
            <button
              type="button"
              onClick={onDismiss}
              className="min-h-[44px] rounded-full p-2 opacity-75 transition-opacity hover:opacity-100"
              aria-label="Cerrar ayuda"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {ctaLabel && onCta ? (
            <Button type="button" variant="ghost" className="h-10 rounded-full px-4 text-xs font-black uppercase tracking-[0.14em]" onClick={onCta}>
              {ctaLabel}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
