'use client'

import { useCallback, useEffect, useState } from 'react'
import { UserPlus, X, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { AsadoMember } from '@/lib/types'

interface AsadoMembersPanelProps {
  asadoId: string
  isOwner: boolean
  initialMembers?: AsadoMember[]
}

export function AsadoMembersPanel({ asadoId, isOwner, initialMembers = [] }: AsadoMembersPanelProps) {
  const [members, setMembers] = useState<AsadoMember[]>(initialMembers)
  const [username, setUsername] = useState('')
  const [loading, setLoading] = useState(initialMembers.length === 0)
  const [inviting, setInviting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadMembers = useCallback(async () => {
    try {
      const res = await fetch(`/api/asados/${asadoId}/members`)
      if (!res.ok) return
      const { members: data } = await res.json() as { members: AsadoMember[] }
      setMembers(data)
    } catch {
      // silent fail
    } finally {
      setLoading(false)
    }
  }, [asadoId])

  useEffect(() => {
    if (initialMembers.length > 0) {
      setLoading(false)
      return
    }

    loadMembers()
  }, [initialMembers.length, loadMembers])

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault()
    if (!username.trim()) return
    setError(null)
    setInviting(true)
    try {
      const res = await fetch(`/api/asados/${asadoId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim() }),
      })
      const json = await res.json() as { ok?: boolean; error?: string; member?: AsadoMember }
      if (!res.ok) {
        setError(json.error ?? 'Error al invitar')
      } else if (json.member) {
        setMembers((prev) => [...prev, json.member!])
        setUsername('')
      }
    } catch {
      setError('Error al invitar')
    } finally {
      setInviting(false)
    }
  }

  async function handleRemove(userId: string) {
    try {
      await fetch(`/api/asados/${asadoId}/members`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      })
      setMembers((prev) => prev.filter((m) => m.userId !== userId))
    } catch {
      // silent fail
    }
  }

  if (loading) return null

  const hasMembersOrIsOwner = members.length > 0 || isOwner

  if (!hasMembersOrIsOwner) return null

  return (
    <section className="rounded-[1.5rem] border border-outline-variant/15 bg-surface-container-low/80 p-5 dark:border-white/10 dark:bg-white/[0.03]">
      <div className="mb-4 flex items-center gap-2">
        <Users className="h-4 w-4 text-primary" />
        <h3 className="font-headline text-base font-bold text-on-surface">
          {isOwner ? 'Compartido con' : 'Miembros'}
        </h3>
        {members.length > 0 && (
          <span className="ml-auto rounded-full bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">
            {members.length}
          </span>
        )}
      </div>

      {members.length > 0 && (
        <ul className="mb-4 space-y-2">
          {members.map((m) => (
            <li
              key={m.userId}
              className="flex items-center justify-between rounded-xl bg-surface-container px-3 py-2 dark:bg-white/5"
            >
              <div>
                <p className="text-sm font-semibold text-on-surface">{m.nombre}</p>
                <p className="text-xs text-on-surface-variant">@{m.username}</p>
              </div>
              {isOwner && (
                <button
                  onClick={() => handleRemove(m.userId)}
                  className="rounded-full p-1 text-on-surface-variant transition-colors hover:bg-destructive/10 hover:text-destructive"
                  aria-label="Quitar miembro"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {isOwner && (
        <form onSubmit={handleInvite} className="flex gap-2">
          <Input
            value={username}
            onChange={(e) => {
              setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))
              setError(null)
            }}
            placeholder="@username"
            className="h-10 flex-1 rounded-xl text-sm"
            disabled={inviting}
          />
          <Button
            type="submit"
            size="sm"
            className="h-10 rounded-xl px-3"
            disabled={inviting || !username.trim()}
          >
            <UserPlus className="h-4 w-4" />
          </Button>
        </form>
      )}

      {error && (
        <p className="mt-2 text-xs text-destructive">{error}</p>
      )}

      {members.length === 0 && isOwner && (
        <p className="mt-2 text-xs text-on-surface-variant">
          Invitá amigos por su username para que vean este asado. Puede incluir letras, números, guiones y guion bajo.
        </p>
      )}
    </section>
  )
}
