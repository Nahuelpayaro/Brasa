import { Header } from '@/components/header'
import { AsadoForm } from '@/components/asado-form'

export default function NuevoAsadoPage() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="px-4 sm:px-6 lg:px-8 py-8 max-w-2xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance">
            Nuevo Asado
          </h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">
            Registra los detalles del ultimo asado
          </p>
        </div>
        <AsadoForm />
      </main>
    </div>
  )
}
