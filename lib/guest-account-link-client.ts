/**
 * After sign-up or login, moves a guest spot taken through an invite into the account.
 * Never blocks the auth flow: a failure only means the spot stays as a guest claim.
 */
export async function linkGuestSpotToAccount(): Promise<string | null> {
  try {
    const res = await fetch('/api/invites/link-guest', { method: 'POST', credentials: 'include' })
    if (res.status !== 200) return null
    const json = (await res.json().catch(() => ({}))) as { asadoId?: string }
    return json.asadoId ?? null
  } catch {
    return null
  }
}
