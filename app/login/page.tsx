'use client'

import { Suspense, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Flame } from 'lucide-react'
import { signIn } from '@/lib/auth/hooks'
import { linkGuestSpotToAccount } from '@/lib/guest-account-link-client'
import { getSafeRedirectPath } from '@/lib/safe-redirect'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

function getLoginErrorMessage(message: string) {
  const normalized = message.toLowerCase()

  if (
    normalized.includes('invalid') ||
    normalized.includes('credential') ||
    normalized.includes('password') ||
    normalized.includes('unauthorized')
  ) {
    return 'Email o contraseña incorrectos.'
  }

  return 'Ocurrió un error. Intentá de nuevo.'
}

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirect = getSafeRedirectPath(searchParams.get('redirect'))

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const result = await signIn({ email, password })

      if (result.error) {
        setError(getLoginErrorMessage(result.error.message || ''))
        setLoading(false)
        return
      }

      const linkedAsadoId = await linkGuestSpotToAccount()
      router.push(redirect === '/' && linkedAsadoId ? `/asado/${linkedAsadoId}` : redirect)
      router.refresh()
    } catch (error) {
      const message = error instanceof Error ? error.message : ''
      setError(getLoginErrorMessage(message))
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-6">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="mb-8 flex flex-col items-center gap-2">
          <div className="flex items-center gap-2">
            <Flame className="h-8 w-8 text-primary" aria-hidden />
            <span className="font-headline text-3xl font-extrabold tracking-tighter text-foreground">
              Brasa
            </span>
          </div>
          <p className="text-sm text-muted-foreground">El fuego ya está pidiendo pista.</p>
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <h1 className="mb-6 font-headline text-xl font-bold text-foreground">Iniciar sesión</h1>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email">Email</Label>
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

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Contraseña</Label>
                <Link
                  href="/recuperar"
                  className="inline-flex min-h-11 items-center text-xs font-semibold text-primary hover:underline"
                >
                  ¿Olvidaste tu contraseña?
                </Link>
              </div>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {error && (
              <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            )}

            <Button type="submit" className="mt-2 w-full" disabled={loading}>
              {loading ? 'Entrando...' : 'Entrar'}
            </Button>
          </form>
        </div>

        <p className="mt-4 text-center text-sm text-muted-foreground">
          ¿No tenés cuenta?{' '}
          <Link
            href={redirect === '/' ? '/registro' : `/registro?redirect=${encodeURIComponent(redirect)}`}
            className="font-semibold text-primary hover:underline"
          >
            Registrate
          </Link>
        </p>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  )
}
