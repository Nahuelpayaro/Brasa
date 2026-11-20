'use client'

import { Suspense, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Flame } from 'lucide-react'
import { signUp } from '@/lib/auth/hooks'
import { MIN_PASSWORD_LENGTH, isPasswordLongEnough } from '@/lib/auth/password-policy'
import { linkGuestSpotToAccount } from '@/lib/guest-account-link-client'
import { getSafeRedirectPath } from '@/lib/safe-redirect'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

function getRegistroErrorMessage(message: string) {
  const normalized = message.toLowerCase()

  if (normalized.includes('already') || normalized.includes('exist') || normalized.includes('email')) {
    return 'Ya existe una cuenta con ese email.'
  }

  if (normalized.includes('password')) {
    return `La contraseña no cumple los requisitos. Usá al menos ${MIN_PASSWORD_LENGTH} caracteres.`
  }

  if (normalized.includes('name')) {
    return 'Revisá el nombre e intentá de nuevo.'
  }

  return 'No pudimos crear tu cuenta. Intentá de nuevo.'
}

function RegistroForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirect = getSafeRedirectPath(searchParams.get('redirect'))
  const comesFromInvite = redirect.startsWith('/asado/')

  const [nombre, setNombre] = useState(() => searchParams.get('nombre')?.slice(0, 80) ?? '')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!isPasswordLongEnough(password)) {
      setError(`La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`)
      return
    }

    setLoading(true)

    try {
      const result = await signUp({
        email,
        password,
        name: nombre.trim(),
      })

      if (result.error) {
        setError(getRegistroErrorMessage(result.error.message || ''))
        setLoading(false)
        return
      }

      const linkedAsadoId = await linkGuestSpotToAccount()
      router.push(redirect === '/' && linkedAsadoId ? `/asado/${linkedAsadoId}` : redirect)
      router.refresh()
    } catch (error) {
      const message = error instanceof Error ? error.message : ''
      setError(getRegistroErrorMessage(message))
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-6 py-12">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="mb-8 flex flex-col items-center gap-2">
          <div className="flex items-center gap-2">
            <Flame className="h-8 w-8 text-primary" aria-hidden />
            <span className="font-headline text-3xl font-extrabold tracking-tighter text-foreground">
              Brasa
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            {comesFromInvite ? 'Creá tu cuenta y quedate con tu lugar en el asado.' : 'Creá tu cuenta, prendé el fuego.'}
          </p>
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <h1 className="mb-6 font-headline text-xl font-bold text-foreground">Crear cuenta</h1>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="nombre">Nombre</Label>
              <Input
                id="nombre"
                type="text"
                placeholder="Juan Pérez"
                autoComplete="name"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
              />
            </div>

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
              <Label htmlFor="password">Contraseña</Label>
              <Input
                id="password"
                type="password"
                placeholder={`Mínimo ${MIN_PASSWORD_LENGTH} caracteres`}
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Usá al menos {MIN_PASSWORD_LENGTH} caracteres.
              </p>
            </div>

            {error && (
              <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            )}

            <Button type="submit" className="mt-2 w-full" disabled={loading}>
              {loading ? 'Creando cuenta...' : 'Crear cuenta'}
            </Button>
          </form>
        </div>

        <p className="mt-4 text-center text-sm text-muted-foreground">
          ¿Ya tenés cuenta?{' '}
          <Link
            href={redirect === '/' ? '/login' : `/login?redirect=${encodeURIComponent(redirect)}`}
            className="font-semibold text-primary hover:underline"
          >
            Iniciá sesión
          </Link>
        </p>
      </div>
    </div>
  )
}

export default function RegistroPage() {
  return (
    <Suspense>
      <RegistroForm />
    </Suspense>
  )
}
