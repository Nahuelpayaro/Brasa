'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Flame, Loader2, Users } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { PageShell } from '@/components/page-shell'
import { getErrorMessage } from '@/lib/utils'

type InvitePayload = {
  token: string
  asado: {
    id: string
    numero: number
    fecha: string
    lugar: string
    notas?: string | null
  }
  participants: {
    id: string
    nombre: string
    linkedUser: boolean
  }[]
}

export default function InvitePage() {
  const params = useParams<{ token: string }>()
  const router = useRouter()
  const token = params.token

  const [invite, setInvite] = useState<InvitePayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [claimingId, setClaimingId] = useState<string | null>(null)

  useEffect(() => {
    fetch(`/api/invites/${token}`, { credentials: 'include' })
      .then(async (res) => {
        const json = await res.json().catch(() => ({})) as { invite?: InvitePayload; error?: string }
        if (!res.ok || !json.invite) {
          throw new Error(json.error ?? 'No pudimos cargar la invitación')
        }
        setInvite(json.invite)
        setError(null)
      })
      .catch((err: unknown) => {
        setError(getErrorMessage(err, 'No pudimos cargar la invitación'))
      })
      .finally(() => setLoading(false))
  }, [token])

  async function handleClaim(participantId: string) {
    setClaimingId(participantId)
    setError(null)
    try {
      const res = await fetch(`/api/invites/${token}/claim`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ participantId }),
      })

      const json = await res.json().catch(() => ({})) as { claim?: { asado: { id: string } }; error?: string }
      if (!res.ok || !json.claim?.asado.id) {
        throw new Error(json.error ?? 'No pudimos confirmar tu participación')
      }

      router.push(`/asado/${json.claim.asado.id}`)
      router.refresh()
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'No pudimos confirmar tu participación'))
    } finally {
      setClaimingId(null)
    }
  }

  if (loading) {
    return (
      <PageShell contentClassName="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </PageShell>
    )
  }

  if (!invite) {
    return (
      <PageShell contentClassName="max-w-xl space-y-4 text-center">
        <div className="rounded-2xl border border-outline-variant/15 bg-surface-container-low p-8">
          <h1 className="mb-2 font-headline text-2xl font-bold">Invitación no disponible</h1>
          <p className="text-sm text-on-surface-variant">{error ?? 'Este link no es válido o ya venció.'}</p>
        </div>
      </PageShell>
    )
  }

  return (
    <PageShell contentClassName="max-w-2xl space-y-6">
      <section className="space-y-2 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-on-primary shadow-lg">
          <Flame className="h-7 w-7" />
        </div>
        <h1 className="font-headline text-3xl font-extrabold tracking-tight">Te invitaron a un asado</h1>
        <p className="text-sm text-on-surface-variant">Elegí quién sos para entrar al asado compartido.</p>
      </section>

      <section className="rounded-2xl border border-outline-variant/15 bg-surface-container-low p-5">
        <p className="text-xs font-bold uppercase tracking-widest text-on-surface-variant">Asado #{invite.asado.numero}</p>
        <h2 className="mt-2 font-headline text-2xl font-bold text-on-surface">{invite.asado.lugar}</h2>
        <p className="mt-2 text-sm text-on-surface-variant">{new Date(invite.asado.fecha).toLocaleDateString('es-AR')}</p>
        {invite.asado.notas ? <p className="mt-4 text-sm text-on-surface-variant">{invite.asado.notas}</p> : null}
      </section>

      <section className="rounded-2xl border border-outline-variant/15 bg-surface-container-low p-5">
        <div className="mb-4 flex items-center gap-2">
          <Users className="h-4 w-4 text-primary" />
          <h3 className="font-headline text-base font-bold text-on-surface">¿Quién sos?</h3>
        </div>
        <div className="space-y-3">
          {invite.participants.map((participant) => (
            <Button
              key={participant.id}
              type="button"
              variant="outline"
              className="h-12 w-full justify-between rounded-xl"
              onClick={() => handleClaim(participant.id)}
              disabled={claimingId !== null}
            >
              <span>{participant.nombre}</span>
              {claimingId === participant.id ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            </Button>
          ))}
        </div>
        {error ? <p className="mt-4 text-sm text-destructive">{error}</p> : null}
      </section>
    </PageShell>
  )
}
