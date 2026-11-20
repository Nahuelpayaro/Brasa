import Link from 'next/link'
import { UserPlus } from 'lucide-react'

import { Button } from '@/components/ui/button'

type GuestAccountCtaProps = {
  asadoId: string
  participantName: string
}

/** Shown to guests who joined through an invite: one step to keep their place and history. */
export function GuestAccountCta({ asadoId, participantName }: GuestAccountCtaProps) {
  const params = new URLSearchParams({ redirect: `/asado/${asadoId}`, nombre: participantName })

  return (
    <section className="rounded-2xl border border-primary/20 bg-primary/5 p-5 dark:border-primary/30 dark:bg-primary/10">
      <div className="mb-2 flex items-center gap-2">
        <UserPlus className="h-4 w-4 text-primary" />
        <h3 className="font-headline text-base font-bold text-on-surface">Guardá tus asados</h3>
      </div>
      <p className="mb-4 text-sm leading-relaxed text-on-surface-variant">
        Creá tu cuenta y quedate con tu lugar como {participantName}: tu parte, tus gastos y tus fotos quedan guardados para el próximo.
      </p>
      <Button asChild className="h-11 w-full rounded-xl">
        <Link href={`/registro?${params.toString()}`}>Crear mi cuenta</Link>
      </Button>
      <p className="mt-3 text-center text-xs text-on-surface-variant">
        ¿Ya tenés cuenta?{' '}
        <Link
          href={`/login?redirect=${encodeURIComponent(`/asado/${asadoId}`)}`}
          className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline"
        >
          Entrá
        </Link>
      </p>
    </section>
  )
}
