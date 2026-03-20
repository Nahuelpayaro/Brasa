import { AsadoForm } from '@/components/asado-form'
import { PageShell } from '@/components/page-shell'
import { Camera, NotebookPen, Users } from 'lucide-react'

export default async function NuevoAsadoPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const asistentesCount = Math.min(
    20,
    Math.max(
      1,
      Number.parseInt(typeof params.asistentesCount === 'string' ? params.asistentesCount : '1', 10) || 1
    )
  )
  const notasPrefill = typeof params.notas === 'string' ? params.notas : undefined

  return (
    <PageShell contentClassName="mx-auto w-full max-w-5xl px-4 pb-24 pt-6 sm:px-6 md:pt-8 lg:px-8">
      <div className="mb-8 grid gap-4 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
        <div>
          <div className="premium-chip mb-3">
            <NotebookPen className="h-3.5 w-3.5" />
            Nuevo registro
          </div>
          <h1 className="premium-number text-3xl text-balance sm:text-4xl">Cargá el asado sin fricción y con mejor contexto.</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
            Pensado para celular primero: campos claros, ayuda contextual, fotos a mano y una estructura que evita mezclar el costo del asado con la divisora de gastos.
          </p>
        </div>

        <div className="surface-panel relative overflow-hidden px-5 py-5">
          <div className="absolute right-4 top-4 h-20 w-20 rounded-full bg-primary/10 blur-2xl" />
          <p className="text-sm font-semibold">Checklist rapido</p>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li className="flex items-center gap-2"><Users className="h-4 w-4 text-primary" />Fecha y lugar bien definidos</li>
            <li className="flex items-center gap-2"><NotebookPen className="h-4 w-4 text-primary" />Asistentes con nombres normalizados</li>
            <li className="flex items-center gap-2"><Camera className="h-4 w-4 text-primary" />Monto del asado separado de extras</li>
          </ul>
        </div>
      </div>

      <AsadoForm
        initialAsistentesCount={asistentesCount}
        initialNotas={notasPrefill}
      />
    </PageShell>
  )
}
