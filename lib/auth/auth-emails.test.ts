import { describe, expect, it } from 'vitest'

import { buildResetPasswordEmail, buildVerifyEmailEmail } from '@/lib/auth/auth-emails'
import { MIN_PASSWORD_LENGTH, isPasswordLongEnough } from '@/lib/auth/password-policy'

const url = 'https://brasa.test/api/auth/reset-password/abc?callbackURL=%2Frestablecer'

describe('auth emails', () => {
  it('reset email goes to the user, carries the link and the 1 hour expiry', () => {
    const email = buildResetPasswordEmail({ email: 'ana@example.com', name: 'Ana' }, url)

    expect(email.to).toBe('ana@example.com')
    expect(email.subject).toBe('Cambiá tu contraseña de Brasa')
    expect(email.text).toContain(url)
    expect(email.text).toContain('Hola, Ana')
    expect(email.text).toContain('vence en 1 hora')
    expect(email.html).toContain(url)
  })

  it('verification email carries the link', () => {
    const email = buildVerifyEmailEmail({ email: 'ana@example.com', name: null }, 'https://brasa.test/verify?token=t')

    expect(email.subject).toBe('Confirmá tu email en Brasa')
    expect(email.text).toContain('https://brasa.test/verify?token=t')
    expect(email.text.startsWith('Hola:')).toBe(true)
  })

  it('escapes the user name in the html', () => {
    const email = buildVerifyEmailEmail({ email: 'x@example.com', name: '<script>alert(1)</script>' }, 'https://brasa.test/v')

    expect(email.html).not.toContain('<script>alert(1)</script>')
    expect(email.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
  })
})

describe('password policy', () => {
  it('requires at least 8 characters', () => {
    expect(MIN_PASSWORD_LENGTH).toBe(8)
    expect(isPasswordLongEnough('1234567')).toBe(false)
    expect(isPasswordLongEnough('12345678')).toBe(true)
  })
})
