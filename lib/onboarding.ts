import type { Asado, AsadoDetail } from '@/lib/types'

export const ONBOARDING_STORAGE_VERSION = 1

export type OnboardingHintId =
  | 'detail-attendees'
  | 'detail-splitter'
  | 'detail-invite'
  | 'detail-photos'

export type OnboardingActionId = 'sharedInvite' | 'viewedStats' | 'usedCalculator'

export interface OnboardingState {
  version: number
  welcomeCompleted: boolean
  welcomeDismissed: boolean
  checklistCollapsed: boolean
  checklistDismissed: boolean
  dismissedHints: Partial<Record<OnboardingHintId, true>>
  actions: Partial<Record<OnboardingActionId, true>>
}

export interface OnboardingChecklistProgress {
  createdFirstAsado: boolean
  usedCalculator: boolean
  usedSplitter: boolean
}

export const ONBOARDING_DEFAULT_STATE: OnboardingState = {
  version: ONBOARDING_STORAGE_VERSION,
  welcomeCompleted: false,
  welcomeDismissed: false,
  checklistCollapsed: false,
  checklistDismissed: false,
  dismissedHints: {},
  actions: {},
}

export function getOnboardingStorageKey(userKey: string) {
  return `brasa:onboarding:v${ONBOARDING_STORAGE_VERSION}:${userKey}`
}

export function parseOnboardingState(rawValue: string | null): OnboardingState {
  if (!rawValue) return ONBOARDING_DEFAULT_STATE

  try {
    const parsed = JSON.parse(rawValue) as Partial<OnboardingState> | null

    if (!parsed || parsed.version !== ONBOARDING_STORAGE_VERSION) {
      return ONBOARDING_DEFAULT_STATE
    }

    return {
      version: ONBOARDING_STORAGE_VERSION,
      welcomeCompleted: Boolean(parsed.welcomeCompleted),
      welcomeDismissed: Boolean(parsed.welcomeDismissed),
      checklistCollapsed: Boolean(parsed.checklistCollapsed),
      checklistDismissed: Boolean(parsed.checklistDismissed),
      dismissedHints: parsed.dismissedHints ?? {},
      actions: parsed.actions ?? {},
    }
  } catch {
    return ONBOARDING_DEFAULT_STATE
  }
}

function asadoHasPhotos(asado: Asado | AsadoDetail) {
  if ('photosMeta' in asado && Array.isArray(asado.photosMeta) && asado.photosMeta.length > 0) {
    return true
  }

  return Array.isArray(asado.fotos) && asado.fotos.length > 0
}

function asadoHasExpenses(asado: Asado | AsadoDetail) {
  if ('gastos' in asado && Array.isArray(asado.gastos) && asado.gastos.length > 0) {
    return true
  }

  if ('linkedDivision' in asado && Boolean(asado.linkedDivision?.participantes.length)) {
    return true
  }

  return false
}

export function getChecklistProgress(
  asados: Array<Asado | AsadoDetail>,
  actions: Partial<Record<OnboardingActionId, true>>
): OnboardingChecklistProgress {
  return {
    createdFirstAsado: asados.length > 0,
    usedCalculator: Boolean(actions.usedCalculator),
    usedSplitter: asados.some((asado) => asadoHasExpenses(asado)),
  }
}

export function getChecklistCompletion(progress: OnboardingChecklistProgress) {
  const items = Object.values(progress)
  const completed = items.filter(Boolean).length

  return {
    completed,
    total: items.length,
    percent: Math.round((completed / items.length) * 100),
  }
}
