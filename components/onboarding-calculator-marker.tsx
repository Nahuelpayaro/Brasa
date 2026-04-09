'use client'

import { useEffect } from 'react'

import { useOnboardingActions } from '@/components/onboarding-provider'

export function OnboardingCalculatorMarker() {
  const { markAction } = useOnboardingActions()

  useEffect(() => {
    markAction('usedCalculator')
  }, [markAction])

  return null
}
