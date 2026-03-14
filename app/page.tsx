import { Header } from '@/components/header'
import { AsadosList } from '@/components/asados-list'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="px-4 sm:px-6 lg:px-8 py-6 md:py-8 max-w-5xl mx-auto">
        <div className="mb-6 md:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance">
            Asados
          </h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">
            Todos los asados que hicimos este año
          </p>
        </div>
        <AsadosList />
      </main>
    </div>
  )
}
