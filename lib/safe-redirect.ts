/** Only same-origin absolute paths: blocks `https://evil`, `//evil` and `/\evil` open redirects. */
export function getSafeRedirectPath(value: string | null | undefined, fallback = '/') {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
    return fallback
  }

  return value
}
