'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

import { AuthCardShell } from '@/components/auth-card-shell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, isPasswordLongEnough } from '@/lib/auth/password-policy'
import { resetPassword } from '@/lib/auth/hooks'

const linkClassName = 'inline-flex min-h-11 items-center font-semibold text-primary hover:underline'

function RestablecerForm() {
  const searchParams = useSearchParams()
  const token = searchParams.get('token')
  const linkError = searchParams.get('error')

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [tokenInvalid, setTokenInvalid] = useState(Boolean(linkError) || !token)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!isPasswordLongEnough(password)) {
      setError(`La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`)
      return
    }

    if (password.length > MAX_PASSWORD_LENGTH) {
      setError(`La contraseña puede tener hasta ${MAX_PASSWORD_LENGTH} caracteres.`)
      return
    }

    if (password !== confirm) {
      setError('Las contraseñas no coinciden.')
      return
    }

    if (!token) {
      setTokenInvalid(true)
      return
    }

    setLoading(true)
    try {
      const result = await resetPassword({ newPassword: password, token })
      if (result.error) {
        if (result.error.status === 429) {
          setError('Hiciste muchos intentos. Esperá unos minutos y probá de nuevo.')
        } else if (result.error.code === 'INVALID_TOKEN' || result.error.status === 400) {
          setTokenInvalid(true)
        } else {
          setError('No pudimos cambiar la contraseña. Intentá de nuevo.')
        }
        return
      }
      setDone(true)
    } catch {
      setError('No pudimos cambiar la contraseña. Intentá de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  if (tokenInvalid) {
    return (
      <AuthCardShell tagline="El fuego se apagó un poco." title="El link no sirve más">
        <p className="mb-4 text-sm leading-relaxed text-foreground">
          Este link venció o ya se usó. Pedí uno nuevo y usalo dentro de la hora.
        </p>
        <Link href="/recuperar" className={linkClassName}>
          Pedir un link nuevo
        </Link>
      </AuthCardShell>
    )
  }

  if (done) {
    return (
      <AuthCardShell tagline="Listo, a prender el fuego." title="Contraseña cambiada">
        <p className="mb-4 text-sm leading-relaxed text-foreground">
          Ya podés entrar con tu contraseña nueva. Por seguridad cerramos las sesiones abiertas en otros dispositivos.
        </p>
        <Link href="/login" className={linkClassName}>
          Iniciar sesión
        </Link>
      </AuthCardShell>
    )
  }

  return (
    <AuthCardShell tagline="Elegí una contraseña nueva." title="Nueva contraseña">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="password">Contraseña nueva</Label>
          <Input
            id="password"
            type="password"
            placeholder={`Mínimo ${MIN_PASSWORD_LENGTH} caracteres`}
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="confirm">Repetila</Label>
          <Input
            id="confirm"
            type="password"
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </div>

        {error ? <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p> : null}

        <Button type="submit" className="mt-2 h-11 w-full" disabled={loading}>
          {loading ? 'Guardando...' : 'Cambiar contraseña'}
        </Button>
      </form>
    </AuthCardShell>
  )
}

export default function RestablecerPage() {
  return (
    <Suspense>
      <RestablecerForm />
    </Suspense>
  )
}
