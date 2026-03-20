import { AsadoDetailPage } from '@/components/asado-detail-page'
import { getAsadoById, getLugaresAsados, getNombresAsistentes } from '@/lib/asados-store'
import { getErrorMessage } from '@/lib/utils'

export default async function AsadoPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  let initialAsado = null
  let initialLoadError: string | null = null

  try {
    initialAsado = await getAsadoById(id)
  } catch (error) {
    initialLoadError = getErrorMessage(error, 'No pudimos cargar este asado')
  }

  const [initialNombresExistentes, initialLugaresExistentes] = await Promise.all([
    getNombresAsistentes().catch(() => []),
    getLugaresAsados().catch(() => []),
  ])

  return (
    <AsadoDetailPage
      asadoId={id}
      initialAsado={initialAsado ?? null}
      initialLoadError={initialLoadError}
      initialNombresExistentes={initialNombresExistentes}
      initialLugaresExistentes={initialLugaresExistentes}
    />
  )
}
