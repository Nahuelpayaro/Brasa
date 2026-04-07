export const PROFILE_USERNAME_MIN_LENGTH = 3
export const PROFILE_USERNAME_MAX_LENGTH = 30
export const PROFILE_NAME_MAX_LENGTH = 80
export const PROFILE_UPDATED_EVENT = 'brasa:profile-updated'

export const PROFILE_USERNAME_REGEX = /^[a-zA-Z0-9_.-]+$/

export type ProfileResponse = {
  userId: string
  nombre: string | null
  username: string | null
  avatarPublicId: string | null
  createdAt: string
  updatedAt: string
}

export type ProfileUpdatedEventDetail = {
  userId: string
  nombre: string | null
  username: string | null
}

export function normalizeProfileUsername(username: string) {
  return username.trim().toLowerCase()
}

export function isValidProfileUsername(username: string) {
  return PROFILE_USERNAME_REGEX.test(username)
}
