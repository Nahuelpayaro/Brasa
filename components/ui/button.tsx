'use client'

import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { motion, useReducedMotion, type HTMLMotionProps } from 'framer-motion'

import { cn } from '@/lib/utils'

const MotionButton = motion.button

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90',
        destructive:
          'bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/60',
        outline:
          'border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground dark:bg-input/30 dark:border-input dark:hover:bg-input/50',
        secondary:
          'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        ghost:
          'hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-9 px-4 py-2 has-[>svg]:px-3',
        sm: 'h-8 rounded-md gap-1.5 px-3 has-[>svg]:px-2.5',
        lg: 'h-10 rounded-md px-6 has-[>svg]:px-4',
        icon: 'size-9',
        'icon-sm': 'size-8',
        'icon-lg': 'size-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  onClick,
  children,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const shouldReduceMotion = useReducedMotion()
  const isPrimary = (variant ?? 'default') === 'default'
  const mergedClassName = cn(buttonVariants({ variant, size, className }), !asChild && 'relative overflow-hidden')
  const [ripples, setRipples] = React.useState<Array<{ id: string; x: number; y: number }>>([])

  if (asChild) {
    return (
      <Slot data-slot="button" className={mergedClassName} onClick={onClick} {...props}>
        {children}
      </Slot>
    )
  }

  const primaryTap =
    isPrimary && !shouldReduceMotion ? { whileTap: { scale: 0.96 } as const } : {}

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    onClick?.(e)
    if (shouldReduceMotion || e.defaultPrevented) return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const id =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()}`
    setRipples((r) => [...r, { id, x, y }])
    window.setTimeout(() => {
      setRipples((r) => r.filter((rip) => rip.id !== id))
    }, 500)
  }

  return (
    <MotionButton
      data-slot="button"
      className={mergedClassName}
      {...primaryTap}
      {...(props as HTMLMotionProps<'button'>)}
      onClick={handleClick}
    >
      {ripples.map((rip) => (
        <span
          key={rip.id}
          aria-hidden
          className="pointer-events-none absolute size-5 rounded-full bg-white button-ripple-pulse"
          style={{ left: rip.x, top: rip.y }}
        />
      ))}
      {children}
    </MotionButton>
  )
}

export { Button, buttonVariants }
