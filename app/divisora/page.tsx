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
      <section className="mb-6">
        <div className="premium-chip mb-3">Herramienta standalone</div>
        <h1 className="premium-number text-3xl sm:text-4xl">Divisora</h1>
      </section>

      <StandaloneDivisora
        initialNombresSugeridos={initialNombresSugeridos}
        initialContactos={initialContactos}
        initialDivisiones={initialDivisiones}
        initialAsados={initialAsados}
      />
    </PageShell>
  )
}
