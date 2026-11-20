export const MIN_PASSWORD_LENGTH = 8
export const MAX_PASSWORD_LENGTH = 128

export function isPasswordLongEnough(password: string) {
  return password.length >= MIN_PASSWORD_LENGTH
}
