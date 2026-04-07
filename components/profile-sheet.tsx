'use client'

import { type FormEvent, useEffect, useMemo, useState, useTransition } from 'react'
import { LoaderCircle, PencilLine, Save, Sparkles, UserRound } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  isValidProfileUsername,
  normalizeProfileUsername,
  PROFILE_NAME_MAX_LENGTH,
  PROFILE_UPDATED_EVENT,
  PROFILE_USERNAME_MAX_LENGTH,
  PROFILE_USERNAME_MIN_LENGTH,
  type ProfileResponse,
  type ProfileUpdatedEventDetail,
} from '@/lib/profile'
import { cn, getErrorMessage } from '@/lib/utils'

type ProfileSheetProps = {
  email: string | null | undefined
  open: boolean
  onOpenChange: (open: boolean) => void
}

type FormState = {
  nombre: string
  username: string
}

type FormErrors = Partial<Record<keyof FormState, string>>

const EMPTY_FORM: FormState = {
  nombre: '',
  username: '',
}

function toFormState(profile: ProfileResponse): FormState {
  return {
    nombre: profile.nombre ?? '',
    username: profile.username ?? '',
  }
}

function validateForm(values: FormState): FormErrors {
  const errors: FormErrors = {}
  const nombre = values.nombre.trim()
  const username = normalizeProfileUsername(values.username)

  if (nombre.length === 0) {
    errors.nombre = 'Contanos cómo querés que te llamemos.'
  } else if (nombre.length > PROFILE_NAME_MAX_LENGTH) {
    errors.nombre = `Usá hasta ${PROFILE_NAME_MAX_LENGTH} caracteres.`
  }

  if (username.length < PROFILE_USERNAME_MIN_LENGTH) {
    errors.username = `Tu username necesita al menos ${PROFILE_USERNAME_MIN_LENGTH} caracteres.`
  } else if (username.length > PROFILE_USERNAME_MAX_LENGTH) {
    errors.username = `Tu username puede tener hasta ${PROFILE_USERNAME_MAX_LENGTH} caracteres.`
  } else if (!isValidProfileUsername(username)) {
    errors.username = 'Solo puede tener letras, números, punto, guion y guion bajo.'
  }

  return errors
}

export function ProfileSheet({ email, open, onOpenChange }: ProfileSheetProps) {
  const [profile, setProfile] = useState<ProfileResponse | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [errors, setErrors] = useState<FormErrors>({})
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, startSaving] = useTransition()

  useEffect(() => {
    if (!open) {
      return
    }

    const controller = new AbortController()

    async function loadProfile() {
      setIsLoading(true)

      try {
        const response = await fetch('/api/profile', {
          method: 'GET',
          signal: controller.signal,
          cache: 'no-store',
        })

        const data = (await response.json()) as { error?: string; profile?: ProfileResponse }

        if (!response.ok || !data.profile) {
          throw new Error(data.error ?? 'No pudimos cargar tu perfil')
        }

        setProfile(data.profile)
        setForm(toFormState(data.profile))
        setErrors({})
      } catch (error) {
        if (controller.signal.aborted) {
          return
        }

        toast.error(getErrorMessage(error, 'No pudimos cargar tu perfil'))
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    void loadProfile()

    return () => {
      controller.abort()
    }
  }, [open])

  const normalizedUsername = useMemo(() => normalizeProfileUsername(form.username), [form.username])
  const hasChanges = useMemo(() => {
    if (!profile) {
      return false
    }

    return profile.nombre !== form.nombre.trim() || profile.username !== normalizedUsername
  }, [form.nombre, normalizedUsername, profile])

  function updateField<K extends keyof FormState>(field: K, value: FormState[K]) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }))

    setErrors((current) => {
      if (!current[field]) {
        return current
      }

      return {
        ...current,
        [field]: undefined,
      }
    })
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors = validateForm(form)

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      toast.error(nextErrors.nombre ?? nextErrors.username ?? 'Revisá los datos antes de guardar')
      return
    }

    startSaving(async () => {
      try {
        const response = await fetch('/api/profile', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            nombre: form.nombre.trim(),
            username: normalizedUsername,
          }),
        })

        const data = (await response.json()) as { error?: string; profile?: ProfileResponse }

        if (!response.ok || !data.profile) {
          throw new Error(data.error ?? 'No pudimos guardar tu perfil')
        }

        setProfile(data.profile)
        setForm(toFormState(data.profile))
        setErrors({})

        window.dispatchEvent(
          new CustomEvent<ProfileUpdatedEventDetail>(PROFILE_UPDATED_EVENT, {
            detail: {
              userId: data.profile.userId,
              nombre: data.profile.nombre,
              username: data.profile.username,
            },
          })
        )

        toast.success('Perfil actualizado')
        onOpenChange(false)
      } catch (error) {
        toast.error(getErrorMessage(error, 'No pudimos guardar tu perfil'))
      }
    })
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full gap-0 border-l border-border/60 bg-background/98 p-0 sm:max-w-md"
      >
        <SheetHeader className="border-b border-border/60 px-5 pt-6 pb-5 sm:px-6">
          <div className="flex items-start gap-3 pr-8">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-[0_12px_32px_rgba(162,56,0,0.12)] dark:bg-primary/15">
              <PencilLine className="size-5" aria-hidden />
            </div>
            <div className="space-y-1">
              <SheetTitle className="text-lg font-extrabold tracking-tight">Tu perfil</SheetTitle>
              <SheetDescription>
                Ajustá tu nombre y username sin salir de la app.
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          <div className="mb-5 rounded-3xl border border-border/60 bg-card/80 p-4 shadow-[0_18px_48px_rgba(162,56,0,0.08)] dark:bg-card/70">
            <div className="flex items-start gap-3">
              <div className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary dark:bg-primary/15">
                <UserRound className="size-5" aria-hidden />
              </div>
              <div className="min-w-0 space-y-1">
                <p className="truncate text-sm font-semibold text-foreground">{form.nombre.trim() || 'Tu nombre en Brasa'}</p>
                <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <span className="rounded-full bg-primary/8 px-2.5 py-1 font-medium text-primary dark:bg-primary/12">
                    @{normalizedUsername || 'tu-username'}
                  </span>
                  {email ? <span className="truncate">{email}</span> : null}
                </div>
              </div>
            </div>
          </div>

          <form id="profile-sheet-form" className="space-y-5" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <Label htmlFor="profile-name">Nombre</Label>
              <Input
                id="profile-name"
                value={form.nombre}
                onChange={(event) => updateField('nombre', event.target.value)}
                placeholder="Ej: Nahuel"
                maxLength={PROFILE_NAME_MAX_LENGTH}
                autoComplete="name"
                aria-invalid={errors.nombre ? 'true' : 'false'}
                className="h-11 rounded-xl border-border/70 bg-background/70"
                disabled={isLoading || isSaving}
              />
              <p className={cn('text-sm text-muted-foreground', errors.nombre && 'text-destructive')}>
                {errors.nombre ?? 'Es el nombre que mostramos cuando organizás o participás en un asado.'}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="profile-username">Username</Label>
              <Input
                id="profile-username"
                value={form.username}
                onChange={(event) => updateField('username', event.target.value)}
                placeholder="tu-usuario"
                minLength={PROFILE_USERNAME_MIN_LENGTH}
                maxLength={PROFILE_USERNAME_MAX_LENGTH}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                aria-invalid={errors.username ? 'true' : 'false'}
                className="h-11 rounded-xl border-border/70 bg-background/70 lowercase"
                disabled={isLoading || isSaving}
              />
              <p className={cn('text-sm text-muted-foreground', errors.username && 'text-destructive')}>
                {errors.username ?? 'Permitimos letras, números, punto, guion y guion bajo. Lo guardamos en minúsculas.'}
              </p>
            </div>

            <div className="rounded-2xl border border-dashed border-primary/25 bg-primary/5 p-4 text-sm text-muted-foreground dark:bg-primary/8">
              <div className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                <p>
                  A traves de tu username te pueden invitar a un asado.
        
                </p>
              </div>
            </div>
          </form>
        </div>

        <SheetFooter className="border-t border-border/60 bg-background/95 px-5 py-4 sm:px-6">
          <Button
            type="button"
            variant="outline"
            className="h-11 rounded-xl"
            onClick={() => onOpenChange(false)}
            disabled={isSaving}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="profile-sheet-form"
            className="h-11 rounded-xl"
            disabled={isLoading || isSaving || !profile || !hasChanges}
          >
            {isLoading || isSaving ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
            Guardar cambios
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
