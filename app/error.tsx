'use client'

import { useEffect } from 'react'
import { Button } from '@/components/ui/button'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="text-center space-y-4 max-w-sm">
        <h2 className="text-xl font-semibold">Algo salió mal</h2>
        <p className="text-muted-foreground text-sm">{error.message || 'Error inesperado'}</p>
        <Button onClick={reset} className="rounded-lg">
          Intentar de nuevo
        </Button>
      </div>
    </div>
  )
}
