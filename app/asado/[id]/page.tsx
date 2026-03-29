import { AsadoDetailPage } from '@/components/asado-detail-page'

export default async function AsadoPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  return (
    <AsadoDetailPage
      asadoId={id}
      initialAsado={null}
    />
  )
}
