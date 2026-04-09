import { AsadoCalculator } from '@/components/asado-calculator'
import { OnboardingCalculatorMarker } from '@/components/onboarding-calculator-marker'
import { PageShell } from '@/components/page-shell'

export default function CalculadoraPage() {
  return (
    <PageShell>
      <OnboardingCalculatorMarker />
      <AsadoCalculator />
    </PageShell>
  )
}
