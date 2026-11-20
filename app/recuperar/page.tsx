'use client'

import { useState } from 'react'
import Link from 'next/link'

import { AuthCardShell } from '@/components/auth-card-shell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { requestPasswordReset } from '@/lib/auth/hooks'

export default function RecuperarPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const result = await requestPasswordReset(email.trim())
      if (result.error?.status === 429) {
        setError('Hiciste muchos intentos. Esperá unos minutos y probá de nuevo.')
        return
      }
      // Same answer whether or not the email has an account.
      setSent(true)
    } catch {
      setSent(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthCardShell
      tagline="Le pasa a todos. Lo arreglamos en un minuto."
      title="Recuperar contraseña"
      footer={
        <Link href="/login" className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline">
          Volver a iniciar sesión
        </Link>
      }
    >
      {sent ? (
        <p className="text-sm leading-relaxed text-foreground">
          Si hay una cuenta con <strong>{email.trim()}</strong>, te mandamos un mail con un link para elegir una contraseña nueva. Vence en 1 hora. Revisá también la carpeta de spam.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="email">Email de tu cuenta</Label>
            <Input
              id="email"
              type="email"
              placeholder="vos@ejemplo.com"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          {error ? <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p> : null}

          <Button type="submit" className="mt-2 h-11 w-full" disabled={loading}>
            {loading ? 'Enviando...' : 'Mandarme el link'}
          </Button>
        </form>
      )}
    </AuthCardShell>
  )
}
