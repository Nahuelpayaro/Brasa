export type EmailMessage = {
  to: string
  subject: string
  html: string
  text: string
}

export type SendEmailDeps = {
  fetch?: typeof fetch
  env?: Record<string, string | undefined>
  log?: (message: string) => void
}

export const RESEND_API_URL = 'https://api.resend.com/emails'
const DEFAULT_FROM = 'Brasa <onboarding@resend.dev>'

/**
 * Sends through the Resend HTTP API. Without RESEND_API_KEY it only logs the message
 * outside production, so sign-up and password reset can be tried locally.
 */
export async function sendEmail(message: EmailMessage, deps: SendEmailDeps = {}) {
  const env = deps.env ?? process.env
  const apiKey = env.RESEND_API_KEY
  const log = deps.log ?? ((line: string) => console.info(line))

  if (!apiKey) {
    if (env.NODE_ENV === 'production') {
      throw new Error('RESEND_API_KEY no está configurada: no se puede enviar email')
    }

    log(`[email:dev] Para: ${message.to} | Asunto: ${message.subject}\n${message.text}`)
    return { id: null, delivered: false as const }
  }

  const response = await (deps.fetch ?? fetch)(RESEND_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM || DEFAULT_FROM,
      to: [message.to],
      subject: message.subject,
      html: message.html,
      text: message.text,
    }),
  })

  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    throw new Error(`Resend respondió ${response.status}${detail ? `: ${detail.slice(0, 200)}` : ''}`)
  }

  const json = (await response.json().catch(() => ({}))) as { id?: string }
  return { id: json.id ?? null, delivered: true as const }
}
