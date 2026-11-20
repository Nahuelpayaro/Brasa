import { describe, expect, it, vi } from 'vitest'

import { RESEND_API_URL, sendEmail } from '@/lib/email/send-email'

const message = { to: 'ana@example.com', subject: 'Asunto', html: '<p>Hola</p>', text: 'Hola https://brasa.test/x' }

function okFetch(body: unknown = { id: 'email-1' }) {
  return vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status: 200 }))
}

describe('sendEmail', () => {
  it('posts the message to Resend with the API key and sender', async () => {
    const fetchMock = okFetch()

    const result = await sendEmail(message, {
      fetch: fetchMock,
      env: { RESEND_API_KEY: 're_test', EMAIL_FROM: 'Brasa <hola@brasa.test>', NODE_ENV: 'production' },
    })

    expect(result).toEqual({ id: 'email-1', delivered: true })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe(RESEND_API_URL)
    expect(init?.method).toBe('POST')
    expect(init?.headers).toEqual({ Authorization: 'Bearer re_test', 'Content-Type': 'application/json' })
    expect(JSON.parse(String(init?.body))).toEqual({
      from: 'Brasa <hola@brasa.test>',
      to: ['ana@example.com'],
      subject: 'Asunto',
      html: '<p>Hola</p>',
      text: 'Hola https://brasa.test/x',
    })
  })

  it('without a key outside production logs the message and does not call Resend', async () => {
    const fetchMock = okFetch()
    const log = vi.fn()

    const result = await sendEmail(message, { fetch: fetchMock, env: { NODE_ENV: 'development' }, log })

    expect(result).toEqual({ id: null, delivered: false })
    expect(fetchMock).not.toHaveBeenCalled()
    expect(log).toHaveBeenCalledTimes(1)
    expect(log.mock.calls[0][0]).toContain('ana@example.com')
    expect(log.mock.calls[0][0]).toContain('https://brasa.test/x')
  })

  it('without a key in production fails loudly', async () => {
    const fetchMock = okFetch()

    await expect(sendEmail(message, { fetch: fetchMock, env: { NODE_ENV: 'production' } })).rejects.toThrow(
      'RESEND_API_KEY no está configurada: no se puede enviar email',
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('throws with the status when Resend rejects the message', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response('domain not verified', { status: 403 }))

    await expect(sendEmail(message, { fetch: fetchMock, env: { RESEND_API_KEY: 're_test' } })).rejects.toThrow(
      'Resend respondió 403: domain not verified',
    )
  })
})
