'use client'

import { useEffect, useState } from 'react'
import { useReducedMotion } from 'framer-motion'

function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3
}

export function useCountUp(
  target: number,
  options: { duration?: number; enabled?: boolean } = {}
): number {
  const { duration = 1200, enabled = false } = options
  const shouldReduceMotion = useReducedMotion()
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (!enabled) {
      const resetId = requestAnimationFrame(() => setValue(0))
      return () => cancelAnimationFrame(resetId)
    }

    if (shouldReduceMotion) {
      const completeId = requestAnimationFrame(() => setValue(target))
      return () => cancelAnimationFrame(completeId)
    }

    let start: number | null = null
    let rafId = 0

    const tick = (now: number) => {
      if (start === null) start = now
      const elapsed = now - start
      const t = Math.min(1, elapsed / duration)
      setValue(target * easeOutCubic(t))
      if (t < 1) rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [duration, enabled, shouldReduceMotion, target])

  return value
}
