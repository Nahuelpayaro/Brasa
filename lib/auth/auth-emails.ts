import type { EmailMessage } from '@/lib/email/send-email'

type EmailUser = { email: string; name?: string | null }

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function greeting(user: EmailUser) {
  const name = user.name?.trim()
  return name ? `Hola, ${name}` : 'Hola'
}

function layout(title: string, body: string, cta: { label: string; url: string }, footnote: string) {
  const url = escapeHtml(cta.url)
  return `<!doctype html><html lang="es"><body style="margin:0;background:#faf6f2;font-family:Arial,Helvetica,sans-serif;color:#2b1d16">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:480px;background:#ffffff;border-radius:16px;padding:28px">
<tr><td style="font-size:22px;font-weight:800;color:#c2410c;padding-bottom:16px">🔥 Brasa</td></tr>
<tr><td style="font-size:18px;font-weight:700;padding-bottom:12px">${escapeHtml(title)}</td></tr>
<tr><td style="font-size:15px;line-height:1.5;padding-bottom:24px">${body}</td></tr>
<tr><td style="padding-bottom:24px"><a href="${url}" style="display:inline-block;background:#c2410c;color:#ffffff;text-decoration:none;font-weight:700;padding:14px 22px;border-radius:12px">${escapeHtml(cta.label)}</a></td></tr>
<tr><td style="font-size:12px;line-height:1.5;color:#7a6a61">${escapeHtml(footnote)}<br>Si el botón no anda, copiá este link: ${url}</td></tr>
</table></td></tr></table></body></html>`
}

export function buildResetPasswordEmail(user: EmailUser, url: string): EmailMessage {
  const hello = greeting(user)
  const footnote = 'El link vence en 1 hora. Si no pediste cambiar la contraseña, ignorá este mail: tu cuenta sigue igual.'
  return {
    to: user.email,
    subject: 'Cambiá tu contraseña de Brasa',
    text: `${hello}:\n\nPediste cambiar tu contraseña de Brasa. Entrá a este link para elegir una nueva:\n${url}\n\n${footnote}`,
    html: layout(
      'Cambiá tu contraseña',
      `${escapeHtml(hello)}: pediste cambiar tu contraseña de Brasa. Tocá el botón para elegir una nueva.`,
      { label: 'Elegir contraseña nueva', url },
      footnote,
    ),
  }
}

export function buildVerifyEmailEmail(user: EmailUser, url: string): EmailMessage {
  const hello = greeting(user)
  const footnote = 'Si no creaste una cuenta en Brasa, ignorá este mail.'
  return {
    to: user.email,
    subject: 'Confirmá tu email en Brasa',
    text: `${hello}:\n\nConfirmá tu email para asegurar tu cuenta de Brasa:\n${url}\n\n${footnote}`,
    html: layout(
      'Confirmá tu email',
      `${escapeHtml(hello)}: confirmá tu email para asegurar tu cuenta y poder recuperarla si te olvidás la contraseña.`,
      { label: 'Confirmar email', url },
      footnote,
    ),
  }
}
