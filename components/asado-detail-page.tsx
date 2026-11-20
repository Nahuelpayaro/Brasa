'use client'

import { startTransition, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { GuestAccountCta } from '@/components/guest-account-cta'
import { PageShell } from '@/components/page-shell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import {
  ArrowLeft,
  Calendar,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  Flame,
  ImagePlus,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Save,
  StickyNote,
  Trash2,
  Users,
  X,
  Link2,
  Copy,
} from 'lucide-react'
import { getAsadoById, deleteAsado, updateAsado, getNombresAsistentes, getLugaresAsados } from '@/lib/asados-store'
import { AutocompleteInput } from '@/components/autocomplete-input'
import { OnboardingInlineHint } from '@/components/onboarding-inline-hint'
import {
  useOnboardingActionCompleted,
  useOnboardingActions,
  useOnboardingHintDismissed,
  useOnboardingIsReady,
} from '@/components/onboarding-provider'
import type { Asado, AsadoDetail } from '@/lib/types'
import { DivisoraGastos } from '@/components/divisora-gastos'
import { AsadoMembersPanel } from '@/components/asado-members-panel'
import { useAuthSession } from '@/lib/auth/hooks'
import { MAX_UPLOAD_FILES, uploadAsadoPhotoUrls } from '@/lib/upload-client'
import { cn, formatearFecha, formatearMoneda, getErrorMessage, normalizarNombre } from '@/lib/utils'
import { toast } from 'sonner'
import { asadoSchema, limpiarAsistentes } from '@/lib/asado-validation'

interface AsistenteEntry {
  id: string
  nombre: string
}

interface ParticipantListItem {
  id: string
  nombre: string
  linkedUsername: string | null
  hasLinkedAccount: boolean
}

interface AsadoDetailPageProps {
  asadoId: string
  initialAsado: Asado | null
  initialLoadError?: string | null
  initialNombresExistentes?: string[]
  initialLugaresExistentes?: string[]
}

function inicialesAsistente(nombre: string): string {
  const t = nombre.trim()
  if (!t) return '?'
  const parts = t.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase()
  return parts[0].slice(0, 2).toUpperCase()
}

function buildParticipantItems(asado: AsadoDetail | null): ParticipantListItem[] {
  if (!asado) return []

  const asistentes = asado.asistentes ?? []
  const participants = asado.participants ?? []

  if (participants.length === 0) {
    return asistentes.map((nombre) => ({
      id: nombre,
      nombre,
      linkedUsername: null,
      hasLinkedAccount: false,
    }))
  }

  const participantsByName = new Map<string, ParticipantListItem[]>()

  for (const participant of participants) {
    const normalizedName = normalizarNombre(participant.nombre)
    const existing = participantsByName.get(normalizedName) ?? []

    existing.push({
      id: participant.id,
      nombre: participant.linkedNombre ?? participant.nombre,
      linkedUsername: participant.linkedUsername,
      hasLinkedAccount: Boolean(participant.userId),
    })

    participantsByName.set(normalizedName, existing)
  }

  return asistentes.map((asistente) => {
    const normalizedName = normalizarNombre(asistente)
    const matchedParticipant = participantsByName.get(normalizedName)?.shift()

    return (
      matchedParticipant ?? {
        id: asistente,
        nombre: asistente,
        linkedUsername: null,
        hasLinkedAccount: false,
      }
    )
  })
}

const fieldInputClass =
  'h-14 w-full rounded-xl border-0 bg-surface-container-high px-4 text-base text-on-surface shadow-none ring-0 placeholder:text-on-surface-variant/50 focus-visible:ring-2 focus-visible:ring-primary/40 dark:rounded-2xl dark:text-[#e5e2e1] dark:placeholder:text-on-surface-variant/40 dark:[color-scheme:dark]'

export function AsadoDetailPage({
  asadoId,
  initialAsado,
  initialLoadError = null,
  initialNombresExistentes = [],
  initialLugaresExistentes = [],
}: AsadoDetailPageProps) {
  const router = useRouter()
  const { session } = useAuthSession()
  const onboardingReady = useOnboardingIsReady()
  const sharedInviteCompleted = useOnboardingActionCompleted('sharedInvite')
  const attendeesHintDismissed = useOnboardingHintDismissed('detail-attendees')
  const splitterHintDismissed = useOnboardingHintDismissed('detail-splitter')
  const inviteHintDismissed = useOnboardingHintDismissed('detail-invite')
  const photosHintDismissed = useOnboardingHintDismissed('detail-photos')
  const { dismissHint, markAction, openHelpCenter } = useOnboardingActions()
  const [asado, setAsado] = useState<AsadoDetail | null>(initialAsado)
  const [access, setAccess] = useState<{
    role: 'owner' | 'participant' | 'guest_participant' | 'none'
    canUploadPhotos: boolean
    canEditOwnExpense: boolean
    participant?: {
      id: string
      nombre: string
    } | null
  } | null>(null)
  const [isLoading, setIsLoading] = useState(initialAsado === null && initialLoadError === null)
  const [loadError, setLoadError] = useState<string | null>(initialLoadError)
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null)
  const closeLightboxRef = useRef<HTMLButtonElement>(null)
  const touchStartX = useRef<number>(0)
  const lightboxSlideDirRef = useRef(1)
  const isLightboxClosingRef = useRef(false)
  const photoIndexBeforeRenderRef = useRef<number | null>(null)

  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [editFecha, setEditFecha] = useState('')
  const [editLugar, setEditLugar] = useState('')
  const [editMontoTotal, setEditMontoTotal] = useState('')
  const [editNotas, setEditNotas] = useState('')
  const [editAsistentes, setEditAsistentes] = useState<AsistenteEntry[]>([])
  const [editFotosExistentes, setEditFotosExistentes] = useState<string[]>([])
  const [editFotosNuevas, setEditFotosNuevas] = useState<File[]>([])
  const [editFotosPreviews, setEditFotosPreviews] = useState<string[]>([])
  const [isUploadingPhotos, setIsUploadingPhotos] = useState(false)
  const [groupInviteUrl, setGroupInviteUrl] = useState<string | null>(null)
  const [isPreparingInvite, setIsPreparingInvite] = useState(false)
  const [nombresExistentes, setNombresExistentes] = useState<string[]>(initialNombresExistentes)
  const [lugaresExistentes, setLugaresExistentes] = useState<string[]>(initialLugaresExistentes)

  const shouldReduceMotion = useReducedMotion()
  const hasOpenedEditRef = useRef(false)
  const [lightboxPortalReady, setLightboxPortalReady] = useState(false)

  useEffect(() => {
    setLightboxPortalReady(true)
  }, [])

  useEffect(() => {
    if (isEditing) hasOpenedEditRef.current = true
  }, [isEditing])

  useEffect(() => {
    if (isEditing) window.scrollTo(0, 0)
  }, [isEditing])

  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [asadoId])

  const editModeTransition = shouldReduceMotion
    ? { duration: 0 }
    : { duration: 0.3, ease: 'easeInOut' as const }

  const photoItems = asado?.photosMeta?.length
    ? asado.photosMeta.map((photo) => ({
        key: photo.id,
        url: photo.secureUrl,
        alt: photo.originalFilename ? `Foto: ${photo.originalFilename}` : 'Foto del asado',
        auditLabel: photo.uploadedByParticipantId
          ? 'Subida por participante'
          : photo.uploadedByUserId
            ? 'Subida por organizador'
            : 'Foto del asado',
      }))
    : (asado?.fotos ?? []).map((url) => ({
        key: url,
        url,
        alt: 'Foto del asado',
        auditLabel: 'Foto del asado',
      }))

  const fotos = photoItems.map((photo) => photo.url)
  const participantItems = buildParticipantItems(asado)

  const isOwner = !!session?.user?.id && session.user.id === asado?.ownerId
  const hasEnoughAttendees = (asado?.asistentes.length ?? 0) > 1
  const hasPhotos = photoItems.length > 0
  const hasExpenses = Boolean(asado?.gastos?.length || asado?.linkedDivision?.participantes.length)
  const showAttendeesHint = onboardingReady && !hasEnoughAttendees && !attendeesHintDismissed
  const showSplitterHint = onboardingReady && hasEnoughAttendees && !hasExpenses && !splitterHintDismissed
  const showInviteHint = onboardingReady && isOwner && !sharedInviteCompleted && !inviteHintDismissed
  const showPhotosHint = onboardingReady && !hasPhotos && !photosHintDismissed

  const openLightbox = (index: number) => {
    isLightboxClosingRef.current = false
    lightboxSlideDirRef.current = 1
    setSelectedPhotoIndex(index)
  }
  const closeLightbox = useCallback(() => {
    isLightboxClosingRef.current = true
    setSelectedPhotoIndex(null)
  }, [])
  const prevPhoto = useCallback(
    () => setSelectedPhotoIndex((i) => (i !== null ? (i - 1 + fotos.length) % fotos.length : null)),
    [fotos.length]
  )
  const nextPhoto = useCallback(
    () => setSelectedPhotoIndex((i) => (i !== null ? (i + 1) % fotos.length : null)),
    [fotos.length]
  )

  useLayoutEffect(() => {
    photoIndexBeforeRenderRef.current = selectedPhotoIndex
  }, [selectedPhotoIndex])

  useEffect(() => {
    if (selectedPhotoIndex === null) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox()
      if (e.key === 'ArrowLeft') {
        lightboxSlideDirRef.current = -1
        prevPhoto()
      }
      if (e.key === 'ArrowRight') {
        lightboxSlideDirRef.current = 1
        nextPhoto()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    closeLightboxRef.current?.focus()
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [closeLightbox, nextPhoto, prevPhoto, selectedPhotoIndex])

  useEffect(() => {
    if (initialNombresExistentes.length > 0 && initialLugaresExistentes.length > 0) return

    Promise.all([getNombresAsistentes(), getLugaresAsados()])
      .then(([nombres, lugares]) => {
        setNombresExistentes(nombres)
        setLugaresExistentes(lugares)
      })
      .catch(() => {})
  }, [initialLugaresExistentes.length, initialNombresExistentes.length])

  useEffect(() => {
    fetch(`/api/asados/${asadoId}/access`, { credentials: 'include' })
      .then(async (res) => {
        if (!res.ok) return null
        const json = await res.json() as {
          access?: {
            role: 'owner' | 'participant' | 'guest_participant' | 'none'
            canUploadPhotos: boolean
            canEditOwnExpense: boolean
            participant?: {
              id: string
              nombre: string
            } | null
          }
        }
        return json.access ?? null
      })
      .then((accessData) => {
        setAccess(accessData)
      })
      .catch(() => {
        setAccess(null)
      })
  }, [asadoId])

  useEffect(() => {
    if (!isOwner || !asado) return

    fetch(`/api/asados/${asado.id}/invites/group`, { credentials: 'include' })
      .then(async (res) => {
        if (!res.ok) return null
        const json = await res.json() as { invite?: { token: string } | null }
        return json.invite?.token ? `${window.location.origin}/invitacion/${json.invite.token}` : null
      })
      .then((url) => setGroupInviteUrl(url))
      .catch(() => setGroupInviteUrl(null))
  }, [asado, isOwner])

  const loadAsado = useCallback(() => {
    setIsLoading(true)
    getAsadoById(asadoId)
      .then((found) => {
        setAsado(found || null)
        setLoadError(null)
        setIsLoading(false)
      })
      .catch((error: unknown) => {
        setLoadError(getErrorMessage(error, 'No pudimos cargar este asado'))
        setIsLoading(false)
      })
  }, [asadoId])

  useEffect(() => {
    if (initialAsado === null && initialLoadError === null) {
      loadAsado()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleDelete = async () => {
    if (!asado) return
    try {
      await deleteAsado(asado.id)
      router.push('/')
    } catch (error) {
      const msg = getErrorMessage(error, 'No se pudo eliminar el asado')
      toast.error(`No se pudo eliminar el asado: ${msg}`)
    }
  }

  const enterEditMode = () => {
    if (!asado || !isOwner) return
    setEditFecha(asado.fecha)
    setEditLugar(asado.lugar)
    setEditMontoTotal(String(asado.montoTotal))
    setEditNotas(asado.notas ?? '')
    setEditAsistentes(participantItems.map((participant) => ({ id: crypto.randomUUID(), nombre: participant.nombre })))
    setEditFotosExistentes(photoItems.map((photo) => photo.url))
    setEditFotosNuevas([])
    setEditFotosPreviews([])
    setIsEditing(true)
  }

  const cancelEdit = () => {
    setIsEditing(false)
    setEditFotosNuevas([])
    setEditFotosPreviews([])
  }

  const addAsistente = () => {
    setEditAsistentes((prev) => [...prev, { id: crypto.randomUUID(), nombre: '' }])
  }

  const removeAsistente = (id: string) => {
    if (editAsistentes.length > 1) {
      setEditAsistentes((prev) => prev.filter((a) => a.id !== id))
    }
  }

  const updateAsistenteNombre = (id: string, nombre: string) => {
    setEditAsistentes((prev) => prev.map((a) => (a.id === id ? { ...a, nombre } : a)))
  }

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    const totalPhotos = editFotosExistentes.length + editFotosNuevas.length + files.length

    if (totalPhotos > MAX_UPLOAD_FILES) {
      toast.error(`Podés guardar hasta ${MAX_UPLOAD_FILES} fotos por asado`)
      return
    }

    setEditFotosNuevas((prev) => [...prev, ...files])
    files.forEach((file) => {
      const reader = new FileReader()
      reader.onloadend = () => {
        setEditFotosPreviews((prev) => [...prev, reader.result as string])
      }
      reader.readAsDataURL(file)
    })
  }, [editFotosExistentes.length, editFotosNuevas.length])

  const removeNewPhoto = (index: number) => {
    setEditFotosNuevas((prev) => prev.filter((_, i) => i !== index))
    setEditFotosPreviews((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSave = async () => {
    if (!asado || !isOwner) return
    setIsSaving(true)
    try {
      const nuevasUrls = await uploadAsadoPhotoUrls(asado.id, editFotosNuevas)
      const asistentesLimpios = editAsistentes.map((a) => a.nombre)

      const validacion = asadoSchema.safeParse({
        fecha: editFecha,
        lugar: editLugar,
        montoTotal: parseFloat(editMontoTotal),
        asistentes: limpiarAsistentes(asistentesLimpios),
      })

      if (!validacion.success) {
        toast.error(validacion.error.issues[0]?.message ?? 'Revisá los datos antes de guardar')
        setIsSaving(false)
        return
      }

      const asadoActualizado: Asado = {
        ...asado,
        fecha: editFecha,
        lugar: editLugar,
        montoTotal: validacion.data.montoTotal,
        notas: editNotas || undefined,
        asistentes: validacion.data.asistentes,
        fotos: [...editFotosExistentes, ...nuevasUrls],
      }

      await updateAsado(asadoActualizado)
      setAsado(asadoActualizado)
      setIsEditing(false)
      startTransition(() => {
        router.refresh()
      })
      toast.success('Asado actualizado')
    } catch (error) {
      const msg = getErrorMessage(error, 'No se pudo guardar el asado')
      toast.error(`No se pudo guardar: ${msg}`)
    } finally {
      setIsSaving(false)
    }
  }

  const handleParticipantPhotoUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!asado) return

    const files = Array.from(e.target.files || [])
    if (files.length === 0) return

    const totalPhotos = fotos.length + files.length
    if (totalPhotos > MAX_UPLOAD_FILES) {
      toast.error(`Podés guardar hasta ${MAX_UPLOAD_FILES} fotos por asado`)
      return
    }

    setIsUploadingPhotos(true)
    try {
      const nuevasUrls = await uploadAsadoPhotoUrls(asado.id, files)
      setAsado((prev) =>
        prev
          ? {
              ...prev,
              fotos: [...prev.fotos, ...nuevasUrls],
              photosMeta: [
                ...(prev.photosMeta ?? []),
                ...nuevasUrls.map((url, index) => ({
                  id: `temp-${Date.now()}-${index}`,
                  publicId: url,
                  assetId: null,
                  secureUrl: url,
                  uploadedByUserId: session?.user?.id ?? null,
                  uploadedByParticipantId: null,
                  resourceType: 'image',
                  format: null,
                  width: null,
                  height: null,
                  bytes: null,
                  originalFilename: null,
                  sortOrder: (prev.photosMeta?.length ?? 0) + index,
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                })),
              ],
            }
          : prev
      )
      toast.success(files.length === 1 ? 'Foto subida' : 'Fotos subidas')
      startTransition(() => {
        router.refresh()
      })
    } catch (error) {
      toast.error(`No se pudieron subir las fotos: ${getErrorMessage(error, 'Error de upload')}`)
    } finally {
      setIsUploadingPhotos(false)
      e.target.value = ''
    }
  }, [asado, fotos.length, router, session?.user?.id])

  const handleCopyGroupInvite = useCallback(async () => {
    if (!asado) return

    setIsPreparingInvite(true)
    try {
      let inviteUrl = groupInviteUrl

      if (!inviteUrl) {
        const res = await fetch(`/api/asados/${asado.id}/invites/group`, {
          method: 'POST',
          credentials: 'include',
        })

        const json = await res.json() as { invite?: { token: string }; error?: string }
        if (!res.ok || !json.invite?.token) {
          throw new Error(json.error ?? 'No pudimos preparar la invitación')
        }

        inviteUrl = `${window.location.origin}/invitacion/${json.invite.token}`
        setGroupInviteUrl(inviteUrl)
      }

      await navigator.clipboard.writeText(inviteUrl)
      markAction('sharedInvite')
      toast.success('Link de invitación copiado')
    } catch (error) {
      toast.error(getErrorMessage(error, 'No pudimos copiar la invitación'))
    } finally {
      setIsPreparingInvite(false)
    }
  }, [asado, groupInviteUrl, markAction])

  const handleRegenerateGroupInvite = useCallback(async () => {
    if (!asado) return
    if (!window.confirm('El link actual va a dejar de funcionar. Los que ya entraron conservan su lugar. ¿Generar uno nuevo?')) return

    setIsPreparingInvite(true)
    try {
      const res = await fetch(`/api/asados/${asado.id}/invites/group`, {
        method: 'DELETE',
        credentials: 'include',
      })
      const json = await res.json() as { invite?: { token: string }; error?: string }
      if (!res.ok || !json.invite?.token) {
        throw new Error(json.error ?? 'No pudimos generar el link nuevo')
      }

      const inviteUrl = `${window.location.origin}/invitacion/${json.invite.token}`
      setGroupInviteUrl(inviteUrl)
      await navigator.clipboard.writeText(inviteUrl).catch(() => undefined)
      toast.success('Link nuevo generado y copiado')
    } catch (error) {
      toast.error(getErrorMessage(error, 'No pudimos generar el link nuevo'))
    } finally {
      setIsPreparingInvite(false)
    }
  }, [asado])

  if (isLoading) {
    return (
      <PageShell>
        <div className="h-96 animate-pulse rounded-2xl bg-surface-container dark:bg-white/5" />
      </PageShell>
    )
  }

  if (!asado) {
    return (
      <PageShell contentClassName="text-center">
        <div className="surface-panel px-6 py-16">
          <h1 className="mb-4 text-xl font-semibold">
            {loadError ? 'No pudimos cargar este asado' : 'Asado no encontrado'}
          </h1>
          {loadError && (
            <p className="mx-auto mb-4 max-w-md text-sm text-muted-foreground">
              {loadError}
            </p>
          )}
          {loadError && (
            <Button variant="outline" className="mb-4 rounded-full" onClick={loadAsado}>
              Reintentar carga
            </Button>
          )}
          <Link href="/">
            <Button className="rounded-full">Volver al inicio</Button>
          </Link>
        </div>
      </PageShell>
    )
  }

  const fechaCorta = formatearFecha(asado.fecha, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  const lightboxSlideBetweenPhotos =
    selectedPhotoIndex !== null &&
    photoIndexBeforeRenderRef.current !== null &&
    photoIndexBeforeRenderRef.current !== selectedPhotoIndex

  /** Compartido: overlay blur y cierre de foto (300ms ease-in-out). */
  const lightboxBackdropTransition = shouldReduceMotion ? { duration: 0 } : { duration: 0.3, ease: 'easeInOut' as const }
  /** Misma curva que al abrir / al pasar de foto (spring). */
  const lightboxPhotoOpenTransition = shouldReduceMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 300, damping: 28, duration: 0.35 }
  const lightboxPhotoSlideTransition = shouldReduceMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 350, damping: 28, duration: 0.28 }

  const deleteDialog = (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button
          type="button"
          className="delete-btn-shake-hover flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-surface-container-high text-destructive transition-transform active:scale-95 dark:border dark:border-white/5 dark:bg-surface-variant"
          aria-label="Eliminar asado"
        >
          <Trash2 className="h-5 w-5" />
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent className="rounded-xl">
        <AlertDialogHeader>
          <AlertDialogTitle>Eliminar asado</AlertDialogTitle>
          <AlertDialogDescription>
            Estas seguro que queres eliminar el Asado #{asado.numero}? Esta accion no se puede deshacer.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="h-11 rounded-lg">Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={handleDelete} className="h-11 rounded-lg bg-[#DC2626] text-white hover:bg-[#B91C1C]">
            Eliminar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )

  return (
    <PageShell contentClassName={isEditing ? 'pb-48' : undefined}>
      <Link
        href="/"
        className="mb-6 inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-on-surface-variant transition-colors hover:text-on-surface"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver
      </Link>

      <div className="space-y-8">
      <AnimatePresence mode="wait">
        {!isEditing ? (
          <motion.div
            key="view"
            className="space-y-8"
            initial={
              shouldReduceMotion
                ? false
                : hasOpenedEditRef.current
                  ? { opacity: 0, y: -10 }
                  : false
            }
            animate={{ opacity: 1, y: 0 }}
            exit={
              shouldReduceMotion
                ? { opacity: 0, transition: { duration: 0 } }
                : { opacity: 0, y: -10 }
            }
            transition={editModeTransition}
          >
            <section className="space-y-2">
              <span className="inline-block rounded-full bg-secondary-container/30 px-3 py-1 font-headline text-[10px] font-bold uppercase tracking-widest text-stitch-secondary dark:border dark:border-primary/20 dark:bg-primary/10 dark:text-primary dark:tracking-[0.1em]">
                Evento Finalizado
              </span>
              <h1 className="font-headline text-4xl font-black tracking-tighter text-on-surface dark:font-extrabold dark:text-[#e5e2e1]">
                Asado #{asado.numero}
              </h1>
              <div className="mt-1 flex items-center gap-2 font-medium text-on-surface-variant dark:mt-2 dark:text-sm">
                <Calendar className="h-4 w-4 shrink-0" />
                <span className="capitalize">{fechaCorta}</span>
              </div>
            </section>

            <section className="-mx-6">
              <div className="hide-scrollbar flex gap-4 overflow-x-auto px-6">
                {fotos.length === 0 ? (
                  <>
                    <div className="flex h-32 w-48 flex-none items-center justify-center overflow-hidden rounded-2xl bg-surface-container shadow-sm dark:h-36 dark:border dark:border-white/5 dark:bg-surface-variant">
                      <Flame className="h-12 w-12 text-on-surface-variant" />
                    </div>
                    <div className="flex h-32 w-32 flex-none flex-col items-center justify-center rounded-2xl border-2 border-dashed border-outline-variant/30 bg-surface-container text-on-surface-variant dark:h-36 dark:border-outline/30 dark:bg-surface-variant/40">
                      <ImagePlus className="mb-1 h-8 w-8" />
                      <span className="text-[10px] font-bold uppercase tracking-wider">Sin fotos</span>
                    </div>
                  </>
                ) : (
                  <>
                    {photoItems.map((foto, fotoIndex) => (
                      <button
                        key={foto.key}
                        type="button"
                        onClick={() => openLightbox(fotoIndex)}
                        title={foto.auditLabel}
                        className={cn(
                          'relative flex-none overflow-hidden rounded-2xl shadow-sm',
                          fotoIndex === 0 ? 'h-32 w-48' : 'h-32 w-32',
                          'focus:outline-none focus:ring-2 focus:ring-primary'
                        )}
                      >
                        <img
                          src={foto.url || '/placeholder.svg'}
                          alt={foto.alt}
                          className="h-full w-full object-cover transition-transform hover:scale-105"
                        />
                      </button>
                    ))}
                  </>
                )}
              </div>
            </section>

            {showPhotosHint ? (
              <OnboardingInlineHint
                title="Guardá el recuerdo del asado"
                description="Cuando subís una foto, este asado deja de ser sólo números y pasa a tener memoria del grupo."
                icon={Camera}
                ctaLabel="Ver guía"
                onCta={openHelpCenter}
                onDismiss={() => dismissHint('detail-photos')}
              />
            ) : null}

            <section className="grid grid-cols-2 gap-4">
              <div className="flex flex-col justify-between rounded-2xl bg-surface-container-lowest p-5 shadow-[0_4px_12px_rgba(0,0,0,0.03)] dark:glass-card dark:rounded-3xl dark:shadow-none">
                <div>
                  <MapPin className="mb-2 h-5 w-5 text-primary-fixed-dim dark:mb-2 dark:h-6 dark:w-6 dark:text-primary" />
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant dark:text-[10px] dark:font-extrabold dark:tracking-[0.1em]">
                    Lugar
                  </h3>
                </div>
                <p className="mt-2 text-lg font-bold leading-tight text-on-surface dark:mt-3 dark:text-[#e5e2e1]">{asado.lugar}</p>
              </div>
              <div className="flex flex-col justify-between rounded-2xl bg-surface-container-lowest p-5 shadow-[0_4px_12px_rgba(0,0,0,0.03)] dark:glass-card dark:rounded-3xl dark:shadow-none">
                <div>
                  <DollarSign className="mb-2 h-5 w-5 text-primary-fixed-dim dark:mb-2 dark:h-6 dark:w-6 dark:text-[#ffb690]" />
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant dark:text-[10px] dark:font-extrabold dark:tracking-[0.1em]">
                    Costo del asado
                  </h3>
                </div>
                <p className="mt-2 text-lg font-bold leading-tight text-on-surface dark:mt-3 dark:text-[#e5e2e1]">
                  {formatearMoneda(asado.montoTotal)}
                </p>
                <p className="mt-2 text-xs text-on-surface-variant">
                  Este monto se usa para estadísticas del asado. La divisora de la juntada va aparte.
                </p>
              </div>
            </section>

            <section className="space-y-4">
              <div className="flex items-end justify-between px-1">
                <h2 className="font-headline text-xl font-black tracking-tight text-on-surface dark:font-bold dark:text-[#e5e2e1]">
                  Asistentes
                </h2>
                <span className="text-sm font-bold text-on-surface-variant dark:text-[11px] dark:uppercase dark:tracking-wider">
                  {asado.asistentes.length} {asado.asistentes.length === 1 ? 'persona' : 'personas'}
                </span>
              </div>
              {showAttendeesHint ? (
                <OnboardingInlineHint
                  title="Sumá asistentes primero"
                  description="Antes de repartir gastos o mandar un link, dejá quiénes forman parte del asado para que todo cierre mejor."
                  icon={Users}
                  ctaLabel={isOwner ? 'Editar asado' : 'Ver guía'}
                  onCta={isOwner ? enterEditMode : openHelpCenter}
                  onDismiss={() => dismissHint('detail-attendees')}
                />
              ) : null}
              <div className="space-y-3 dark:space-y-2">
                {participantItems.map((participant, idx) => {
                  const nombre = participant.nombre
                  const ini = inicialesAsistente(nombre)
                  const rol = idx === 0 ? 'Organizador' : idx % 2 === 1 ? 'Invitada' : 'Invitado'
                  const badgeClass =
                    idx % 3 === 1
                      ? 'bg-primary-container text-on-primary-container dark:bg-white/5 dark:text-on-surface-variant dark:ring-1 dark:ring-white/10'
                      : 'bg-tertiary-container text-on-tertiary-container dark:border dark:border-primary/30 dark:bg-primary/10 dark:text-primary'
                  const badgeText = idx % 3 === 1 ? 'Debe' : 'Pagó'
                  const avatarClass =
                    idx === 2
                      ? 'bg-orange-200 text-primary dark:border dark:border-white/10 dark:bg-surface-variant dark:text-primary'
                      : idx === 0
                        ? 'bg-primary/20 text-primary dark:border dark:border-primary/30 dark:bg-primary/20'
                        : 'bg-surface-container text-on-surface-variant dark:bg-surface-variant'

                  return (
                    <div
                      key={participant.id}
                      className="flex items-center justify-between rounded-2xl bg-surface-container-low p-4 dark:glass-card"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={cn(
                            'flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold',
                            avatarClass
                          )}
                        >
                          {ini.slice(0, 2)}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-on-surface">{nombre}</p>
                          <p className="text-[10px] font-semibold text-on-surface-variant dark:font-bold dark:uppercase dark:tracking-wider dark:text-primary">
                            {participant.linkedUsername ? `@${participant.linkedUsername}` : rol}
                          </p>
                        </div>
                      </div>
                      <span
                        className={cn(
                          'rounded-full px-3 py-1 text-[10px] font-bold uppercase',
                          badgeClass
                        )}
                      >
                        {badgeText}
                      </span>
                    </div>
                  )
                })}
              </div>
            </section>

            {asado.notas && (
              <section className="rounded-2xl border border-outline-variant/15 bg-surface-container-low p-5 dark:border-white/10 dark:bg-white/5">
                <div className="mb-2 flex items-center gap-2">
                  <StickyNote className="h-4 w-4 text-primary" />
                  <h3 className="font-headline text-base font-bold">Notas</h3>
                </div>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-on-surface-variant">{asado.notas}</p>
              </section>
            )}

            {isOwner && (
              <section className="space-y-3">
                {showInviteHint ? (
                  <OnboardingInlineHint
                    title="Invitá gente con un link"
                    description="Con un solo toque copiás la invitación del asado para pasarla por WhatsApp y ordenar quién entra."
                    icon={Link2}
                    ctaLabel="Entendido"
                    onCta={() => dismissHint('detail-invite')}
                    onDismiss={() => dismissHint('detail-invite')}
                  />
                ) : null}

                <div className="rounded-2xl border border-outline-variant/15 bg-surface-container-low p-5 dark:border-white/10 dark:bg-white/5">
                  <div className="mb-3 flex items-center gap-2">
                    <Link2 className="h-4 w-4 text-primary" />
                    <h3 className="font-headline text-base font-bold text-on-surface">Invitación grupal</h3>
                  </div>
                  <p className="mb-4 text-xs leading-relaxed text-on-surface-variant">
                    Copiá un link único para compartir este asado por WhatsApp. Cada invitado va a elegir quién es al entrar. El link vence a los 30 días.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCopyGroupInvite}
                    disabled={isPreparingInvite}
                    className="h-11 w-full justify-center gap-2 rounded-xl"
                  >
                    {isPreparingInvite ? <Loader2 className="h-4 w-4 animate-spin" /> : <Copy className="h-4 w-4" />}
                    {isPreparingInvite ? 'Preparando invitación...' : 'Copiar link de invitación'}
                  </Button>
                  {groupInviteUrl ? (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={handleRegenerateGroupInvite}
                      disabled={isPreparingInvite}
                      className="mt-2 h-11 w-full justify-center rounded-xl text-xs text-on-surface-variant"
                    >
                      Generar link nuevo (anula el actual)
                    </Button>
                  ) : null}
                </div>
              </section>
            )}

            {!isOwner && access?.canUploadPhotos && (
              <section className="rounded-2xl border border-outline-variant/15 bg-surface-container-low p-5 dark:border-white/10 dark:bg-white/5">
                <div className="mb-3 flex items-center gap-2">
                  <ImagePlus className="h-4 w-4 text-primary" />
                  <h3 className="font-headline text-base font-bold text-on-surface">Sumar fotos</h3>
                </div>
                <label className="flex h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-outline-variant/30 bg-surface-container-high transition-colors hover:border-primary/40 dark:border-outline/30 dark:glass-panel">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface shadow-sm dark:bg-surface-container-high">
                    {isUploadingPhotos ? <Loader2 className="h-5 w-5 animate-spin text-primary" /> : <Camera className="h-5 w-5 text-primary" />}
                  </div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
                    {isUploadingPhotos ? 'Subiendo...' : 'Agregar fotos al asado'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={handleParticipantPhotoUpload}
                    disabled={isUploadingPhotos}
                  />
                </label>
              </section>
            )}

            {showSplitterHint ? (
              <OnboardingInlineHint
                title="La divisora va por separado"
                description="El costo base del asado alimenta tus estadísticas. La divisora sirve para repartir quién puso qué en la juntada."
                icon={DollarSign}
                ctaLabel="Entendido"
                onCta={() => dismissHint('detail-splitter')}
                onDismiss={() => dismissHint('detail-splitter')}
              />
            ) : null}

            {asado.asistentes.length > 1 && (
              <DivisoraGastos
                asadoId={asado.id}
                asistentes={asado.asistentes}
                initialGastos={asado.gastos}
                initialDivision={asado.linkedDivision}
                canEdit={isOwner}
                ownExpenseContext={
                  !isOwner && access?.canEditOwnExpense && access.participant
                    ? {
                        participantId: access.participant.id,
                        participantName: access.participant.nombre,
                        role: access.role === 'guest_participant' ? 'guest_participant' : 'participant',
                      }
                    : undefined
                }
              />
            )}

            {access?.role === 'guest_participant' && access.participant ? (
              <GuestAccountCta asadoId={asado.id} participantName={access.participant.nombre} />
            ) : null}

            <AsadoMembersPanel
              asadoId={asado.id}
              isOwner={isOwner}
              initialMembers={asado.members}
            />

            {isOwner && (
              <section className="flex gap-4 pt-4">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={enterEditMode}
                  className="signature-gradient h-14 flex-1 gap-2 rounded-2xl border-0 font-bold text-on-primary shadow-lg transition-transform hover:bg-transparent hover:text-on-primary active:scale-95 dark:font-black dark:uppercase dark:tracking-widest dark:shadow-[0_8px_24px_rgba(249,115,22,0.3)]"
                >
                  <Pencil className="h-5 w-5" />
                  Editar
                </Button>
                {deleteDialog}
              </section>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="edit"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={
              shouldReduceMotion
                ? { opacity: 0, transition: { duration: 0 } }
                : { opacity: 0, y: 10 }
            }
            transition={editModeTransition}
          >
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void handleSave()
            }}
            className="space-y-8 pb-8"
          >
            <section className="space-y-1">
              <h2 className="font-headline text-3xl font-extrabold tracking-tight text-on-surface">Editar Asado</h2>
              <p className="text-sm text-on-surface-variant">Asado #{asado.numero}</p>
            </section>

            <div className="space-y-3">
              {(editFotosExistentes.length > 0 || editFotosPreviews.length > 0) && (
                <div className="grid grid-cols-3 gap-2">
                  {editFotosExistentes.map((url) => (
                    <div key={url} className="relative aspect-square overflow-hidden rounded-xl">
                      <img src={url} alt="Foto existente" className="h-full w-full object-cover" />
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute right-1 top-1 h-7 w-7 rounded-md"
                        onClick={() => setEditFotosExistentes((prev) => prev.filter((f) => f !== url))}
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                  {editFotosPreviews.map((preview, index) => (
                    <div key={preview} className="relative aspect-square overflow-hidden rounded-xl">
                      <img src={preview} alt={`Nueva foto ${index + 1}`} className="h-full w-full object-cover" />
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute right-1 top-1 h-7 w-7 rounded-md"
                        onClick={() => removeNewPhoto(index)}
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
              <label
                className={cn(
                  'flex h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-outline-variant/30 bg-surface-container-high transition-colors hover:border-primary/40 dark:h-44 dark:border-outline/30 dark:glass-panel'
                )}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-surface shadow-sm dark:h-14 dark:w-14 dark:bg-surface-container-high dark:shadow-[0_0_20px_rgba(249,115,22,0.1)]">
                  <Camera className="h-8 w-8 text-primary dark:h-9 dark:w-9" />
                </div>
                <span className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant dark:text-[10px] dark:font-bold dark:tracking-[0.15em]">
                  Subir fotos del fuego
                </span>
                <input type="file" accept="image/*" multiple className="hidden" onChange={handleFileChange} />
              </label>
            </div>

            <div className="space-y-5">
              <div className="space-y-2">
                <label htmlFor="edit-fecha" className="ml-1 text-[10px] font-bold uppercase tracking-[0.15em] text-on-surface-variant dark:tracking-[0.15em]">
                  Fecha del Encuentro
                </label>
                <Input id="edit-fecha" type="date" value={editFecha} onChange={(e) => setEditFecha(e.target.value)} className={cn(fieldInputClass)} />
              </div>

              <div className="space-y-2">
                <label htmlFor="edit-lugar" className="ml-1 text-[10px] font-bold uppercase tracking-[0.15em] text-on-surface-variant">
                  Lugar / Quincho
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-outline-variant dark:text-primary/60" />
                  <AutocompleteInput
                    id="edit-lugar"
                    placeholder="Ej: Casa de Juan"
                    value={editLugar}
                    onChange={setEditLugar}
                    opciones={lugaresExistentes}
                    className={cn(fieldInputClass, 'pl-12')}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="edit-monto" className="ml-1 text-[10px] font-bold uppercase tracking-[0.15em] text-on-surface-variant">
                  Presupuesto estimado ($)
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-bold text-on-surface-variant dark:text-primary">
                    $
                  </span>
                  <Input
                    id="edit-monto"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={editMontoTotal}
                    onChange={(e) => setEditMontoTotal(e.target.value)}
                    className={cn(fieldInputClass, 'pl-8 font-headline text-lg font-semibold')}
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-end justify-between px-1">
                  <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-on-surface-variant">Asistentes</p>
                  <a href="#edit-notas-field" className="text-xs font-bold text-primary dark:text-[10px] dark:uppercase dark:tracking-wider">
                    Ver notas
                  </a>
                </div>
                <div className="hide-scrollbar flex scroll-mt-28 gap-3 overflow-x-auto pb-2">
                  {editAsistentes.map((asistente) => {
                    const filled = asistente.nombre.trim().length > 0
                    const ini = inicialesAsistente(asistente.nombre)
                    return (
                      <div
                        key={asistente.id}
                        className={cn(
                          'flex w-[132px] flex-shrink-0 flex-col items-center gap-2',
                          !filled && 'opacity-60 dark:opacity-40'
                        )}
                      >
                        <div className="relative">
                          <div
                            className={cn(
                              'flex h-14 w-14 items-center justify-center rounded-full border-2 text-sm font-bold',
                              filled
                                ? 'border-primary bg-primary/20 text-primary'
                                : 'border-transparent bg-surface-container text-on-surface-variant dark:glass-panel dark:border-transparent'
                            )}
                          >
                            {ini.slice(0, 2)}
                          </div>
                          {filled && (
                            <div className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-on-primary shadow-lg dark:shadow-lg">
                              <Check className="h-3 w-3" strokeWidth={3} />
                            </div>
                          )}
                        </div>
                        <AutocompleteInput
                          placeholder="Nombre"
                          value={asistente.nombre}
                          onChange={(v) => updateAsistenteNombre(asistente.id, v)}
                          opciones={nombresExistentes}
                          className="h-10 min-h-0 rounded-lg border-0 bg-surface-container-high px-2 text-center text-xs dark:glass-panel"
                        />
                        {editAsistentes.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeAsistente(asistente.id)}
                            className="text-[10px] font-semibold text-destructive"
                          >
                            Quitar
                          </button>
                        )}
                      </div>
                    )
                  })}
                  <button
                    type="button"
                    onClick={addAsistente}
                    className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full border-2 border-transparent bg-surface-container-high text-on-surface-variant transition-colors hover:border-primary/40 dark:border-2 dark:border-dashed dark:border-outline/40 dark:glass-panel dark:hover:border-primary/60"
                    aria-label="Agregar asistente"
                  >
                    <Plus className="h-6 w-6 text-primary" />
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="edit-notas-field" className="ml-1 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.15em] text-on-surface-variant">
                  <StickyNote className="h-3.5 w-3.5 text-primary" aria-hidden />
                  Notas
                </label>
                <Textarea
                  id="edit-notas-field"
                  placeholder="Anécdotas, qué se comió, quién asó..."
                  value={editNotas}
                  onChange={(e) => setEditNotas(e.target.value)}
                  rows={3}
                  className="min-h-[96px] resize-none rounded-2xl border-0 bg-surface-container-high px-4 py-3 text-on-surface placeholder:text-on-surface-variant/50 focus-visible:ring-2 focus-visible:ring-primary/40 dark:glass-panel dark:text-[#e5e2e1]"
                />
              </div>
            </div>

            <div className="pointer-events-none fixed bottom-[96px] left-0 right-0 z-40 flex justify-center px-0 pb-[env(safe-area-inset-bottom)]">
              <div className="pointer-events-auto flex w-full max-w-[390px] gap-4 border-t border-outline-variant/10 bg-surface/90 px-6 py-4 backdrop-blur-md dark:border-[#584237]/10 dark:bg-[#0e0e0e]/80 dark:py-5 dark:backdrop-blur-xl">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSaving}
                  onClick={cancelEdit}
                  className="h-14 flex-1 rounded-2xl border-outline-variant/30 font-headline text-sm font-bold tracking-tight text-on-surface-variant transition-transform active:scale-95 dark:glass-panel dark:text-[#e5e2e1]"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  variant="ghost"
                  disabled={isSaving}
                  className="signature-gradient h-14 flex-[1.5] gap-2 rounded-2xl font-headline text-sm font-bold tracking-tight text-on-primary shadow-[0_8px_24px_rgba(162,56,0,0.15)] transition-transform hover:bg-transparent hover:text-on-primary hover:opacity-95 active:scale-95 dark:font-extrabold dark:tracking-wide dark:shadow-[0_12px_24px_rgba(249,115,22,0.25)]"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Guardando...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      <span className="dark:uppercase">Guardar cambios</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          </form>
          </motion.div>
        )}
      </AnimatePresence>
      </div>

      {lightboxPortalReady &&
        createPortal(
          <AnimatePresence>
            {selectedPhotoIndex !== null && (
          <motion.div
            key="lightbox"
            className="fixed inset-0 z-[100] flex items-center justify-center bg-background/90 p-4"
            initial={shouldReduceMotion ? false : { backdropFilter: 'blur(0px)' }}
            animate={{
              backdropFilter: shouldReduceMotion ? 'blur(0px)' : 'blur(12px)',
            }}
            exit={shouldReduceMotion ? { opacity: 0 } : { backdropFilter: 'blur(0px)' }}
            transition={lightboxBackdropTransition}
            onClick={closeLightbox}
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0].clientX
            }}
            onTouchEnd={(e) => {
              const diff = touchStartX.current - e.changedTouches[0].clientX
              if (Math.abs(diff) > 50) {
                if (diff > 0) {
                  lightboxSlideDirRef.current = 1
                  nextPhoto()
                } else {
                  lightboxSlideDirRef.current = -1
                  prevPhoto()
                }
              }
            }}
            role="dialog"
            aria-modal="true"
          >
            <button
              ref={closeLightboxRef}
              type="button"
              className="absolute right-4 top-4 z-10 rounded-full border border-border bg-card p-3 shadow-lg transition-colors [-webkit-tap-highlight-color:transparent] outline-none hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              onClick={closeLightbox}
            >
              <span className="sr-only">Cerrar</span>
              <X className="h-5 w-5" />
            </button>

            <div className="absolute left-1/2 top-4 z-10 -translate-x-1/2 rounded-full border border-border bg-card px-3 py-1 text-sm font-medium shadow-lg">
              {selectedPhotoIndex + 1} / {fotos.length}
            </div>

            {fotos.length > 1 && (
              <button
                type="button"
                className="absolute left-4 z-10 rounded-full border border-border bg-card p-3 shadow-lg transition-colors [-webkit-tap-highlight-color:transparent] outline-none hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                onClick={(e) => {
                  e.stopPropagation()
                  lightboxSlideDirRef.current = -1
                  prevPhoto()
                }}
              >
                <span className="sr-only">Anterior</span>
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            <motion.div
              className="relative flex max-h-[85vh] max-w-[90vw] items-center justify-center overflow-hidden"
              exit={shouldReduceMotion ? { opacity: 0 } : { y: 40, opacity: 0 }}
              transition={lightboxBackdropTransition}
              onClick={(e) => e.stopPropagation()}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.img
                  key={selectedPhotoIndex}
                  src={fotos[selectedPhotoIndex] || '/placeholder.svg'}
                  alt={photoItems[selectedPhotoIndex]?.alt ?? `Foto ${selectedPhotoIndex + 1} de ${fotos.length}`}
                  className="max-h-[85vh] max-w-[90vw] rounded-xl object-contain"
                  initial={
                    shouldReduceMotion
                      ? { opacity: 1, scale: 1, x: 0 }
                      : {
                          x: 100 * lightboxSlideDirRef.current,
                          opacity: 0,
                          scale: 1,
                        }
                  }
                  animate={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                  exit={
                    shouldReduceMotion
                      ? { opacity: 0, transition: { duration: 0 } }
                      : isLightboxClosingRef.current
                        ? { opacity: 0, transition: { duration: 0.2 } }
                        : lightboxSlideBetweenPhotos
                          ? {
                              x: -100 * lightboxSlideDirRef.current,
                              opacity: 0,
                              transition: lightboxPhotoSlideTransition,
                            }
                          : { opacity: 0, transition: { duration: 0.2 } }
                  }
                  transition={
                    lightboxSlideBetweenPhotos ? lightboxPhotoSlideTransition : lightboxPhotoOpenTransition
                  }
                />
              </AnimatePresence>
            </motion.div>

            {fotos.length > 1 && (
              <button
                type="button"
                className="absolute right-4 z-10 rounded-full border border-border bg-card p-3 shadow-lg transition-colors [-webkit-tap-highlight-color:transparent] outline-none hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                onClick={(e) => {
                  e.stopPropagation()
                  lightboxSlideDirRef.current = 1
                  nextPhoto()
                }}
              >
                <span className="sr-only">Siguiente</span>
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </PageShell>
  )
}
