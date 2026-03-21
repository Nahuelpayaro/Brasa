import { AsadoForm } from '@/components/asado-form'
import { PageShell } from '@/components/page-shell'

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
    <PageShell contentClassName="pb-48">
      <AsadoForm initialAsistentesCount={asistentesCount} initialNotas={notasPrefill} />
    </PageShell>
  )
}
