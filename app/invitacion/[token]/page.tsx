'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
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
    taken: boolean
  }[]
  viewer: {
    loggedIn: boolean
    isOwner: boolean
    participantId: string | null
  }
}

type ClaimResponse = {
  claim?: { asado: { id: string } }
  error?: string
  code?: 'NOT_FOUND' | 'INACTIVE' | 'INVALID_PARTICIPANT' | 'TAKEN' | 'ALREADY_LINKED'
  asadoId?: string | null
}

export default function InvitePage() {
  const params = useParams<{ token: string }>()
  const router = useRouter()
  const token = params.token

  const [invite, setInvite] = useState<InvitePayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [claimingId, setClaimingId] = useState<string | null>(null)

  const loadInvite = useCallback(async () => {
    try {
      const res = await fetch(`/api/invites/${token}`, { credentials: 'include' })
      const json = await res.json().catch(() => ({})) as { invite?: InvitePayload; error?: string }
      if (!res.ok || !json.invite) {
        throw new Error(res.status === 410 ? 'Este link venció o el organizador lo cambió. Pedile uno nuevo.' : json.error ?? 'No pudimos cargar la invitación')
      }
      if (json.invite.viewer.participantId || json.invite.viewer.isOwner) {
        router.replace(`/asado/${json.invite.asado.id}`)
        return
      }
      setInvite(json.invite)
    } catch (err: unknown) {
      setInvite(null)
      setError(getErrorMessage(err, 'No pudimos cargar la invitación'))
    } finally {
      setLoading(false)
    }
  }, [router, token])

  useEffect(() => {
    void loadInvite()
  }, [loadInvite])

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

      const json = await res.json().catch(() => ({})) as ClaimResponse
      if (json.code === 'ALREADY_LINKED' && json.asadoId) {
        router.push(`/asado/${json.asadoId}`)
        return
      }
      if (json.code === 'TAKEN') {
        await loadInvite()
        throw new Error('Ese lugar ya lo tomó otra persona. Si sos vos, pedile al organizador que lo libere.')
      }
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
        {!invite.viewer.loggedIn ? (
          <p className="text-sm text-on-surface-variant">
            ¿Ya tenés cuenta?{' '}
            <Link
              href={`/login?redirect=${encodeURIComponent(`/invitacion/${token}`)}`}
              className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline"
            >
              Entrá y elegí tu nombre
            </Link>
          </p>
        ) : null}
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
              disabled={claimingId !== null || participant.taken}
              aria-disabled={participant.taken}
            >
              <span>{participant.nombre}</span>
              {claimingId === participant.id ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : participant.taken ? (
                <span className="text-xs font-semibold text-on-surface-variant">Ya tomado</span>
              ) : null}
            </Button>
          ))}
        </div>
        {error ? <p className="mt-4 text-sm text-destructive">{error}</p> : null}
      </section>
    </PageShell>
  )
}
