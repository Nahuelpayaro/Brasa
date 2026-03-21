/** Warm / ember palette — deterministic pick from Java-style hash of name */
const AVATAR_PALETTE = [
  '#c56c3d',
  '#d4a574',
  '#b85c38',
  '#e8a87c',
  '#e76f51',
  '#c97d4f',
  '#f4a261',
  '#d4895c',
] as const

function stringHashCode(str: string): number {
  let h = 0
  for (let i = 0; i < str.length; i++) {
    h = (Math.imul(31, h) + str.charCodeAt(i)) | 0
  }
  return h
}

/** Returns null when name is empty (use neutral avatar background). */
export function avatarBackgroundForName(name: string): string | null {
  const t = name.trim()
  if (!t) return null
  const idx = Math.abs(stringHashCode(t)) % AVATAR_PALETTE.length
  return AVATAR_PALETTE[idx]
}
