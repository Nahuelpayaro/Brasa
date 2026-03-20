import { AsadoCalculator } from '@/components/asado-calculator'
import { PageShell } from '@/components/page-shell'

export default function CalculadoraPage() {
  return (
    <PageShell>
      <section className="mb-6">
        <div className="premium-chip mb-3">Herramienta standalone</div>
        <h1 className="premium-number text-3xl sm:text-4xl">Calculadora de asado</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
          Una guía rápida para estimar cuánto comprar según quiénes comen, qué cortes elegís y cómo van a comer.
        </p>
      </section>

      <AsadoCalculator />
    </PageShell>
  )
}
