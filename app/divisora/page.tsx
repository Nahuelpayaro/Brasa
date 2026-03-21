import { StandaloneDivisora } from '@/components/standalone-divisora'
import { PageShell } from '@/components/page-shell'
import { getAsados, getContactos, getDivisiones, getNombresContactoYAsistentes } from '@/lib/asados-store'

export default async function DivisoraPage() {
  const [initialNombresSugeridos, initialContactos, initialDivisiones, initialAsados] = await Promise.all([
    getNombresContactoYAsistentes().catch(() => []),
    getContactos().catch(() => []),
    getDivisiones().catch(() => []),
    getAsados().catch(() => []),
  ])

  return (
    <PageShell>
      <StandaloneDivisora
        initialNombresSugeridos={initialNombresSugeridos}
        initialContactos={initialContactos}
        initialDivisiones={initialDivisiones}
        initialAsados={initialAsados}
      />
    </PageShell>
  )
}
