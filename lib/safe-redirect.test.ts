import { describe, expect, it } from 'vitest'

import { getSafeRedirectPath } from '@/lib/safe-redirect'

describe('getSafeRedirectPath', () => {
  it('keeps same-origin paths with their query', () => {
    expect(getSafeRedirectPath('/asado/abc?tab=gastos')).toBe('/asado/abc?tab=gastos')
  })

  it('falls back for external, protocol-relative and backslash URLs', () => {
    expect(getSafeRedirectPath('https://evil.example')).toBe('/')
    expect(getSafeRedirectPath('//evil.example')).toBe('/')
    expect(getSafeRedirectPath('/\\evil.example')).toBe('/')
    expect(getSafeRedirectPath('javascript:alert(1)')).toBe('/')
  })

  it('falls back when control or whitespace characters could turn it into //host', () => {
    expect(getSafeRedirectPath('/\t/evil.example')).toBe('/')
    expect(getSafeRedirectPath('/\n/evil.example')).toBe('/')
    expect(getSafeRedirectPath(decodeURIComponent('/%09/evil.example'))).toBe('/')
    expect(getSafeRedirectPath('/ /evil.example')).toBe('/')
  })

  it('falls back when missing', () => {
    expect(getSafeRedirectPath(null, '/inicio')).toBe('/inicio')
    expect(getSafeRedirectPath('')).toBe('/')
  })
})
