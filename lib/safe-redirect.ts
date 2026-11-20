const UNSAFE_CHARACTERS = /[\u0000-\u001F\u007F\s\\]/

/**
 * Only same-origin absolute paths. Blocks `https://evil`, `//evil`, backslashes and
 * control or whitespace characters that URL parsers strip (`/%09/evil` → `//evil`).
 */
export function getSafeRedirectPath(value: string | null | undefined, fallback = '/') {
  if (!value || !value.startsWith('/') || value.startsWith('//') || UNSAFE_CHARACTERS.test(value)) {
    return fallback
  }

  const base = 'https://brasa.invalid'
  const resolved = new URL(value, base)
  return resolved.origin === base ? `${resolved.pathname}${resolved.search}${resolved.hash}` : fallback
}
