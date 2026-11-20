import { describe, expect, it } from 'vitest'
import {
  isSessionExpiredError,
  SESSION_EXPIRED_MESSAGE,
} from './sessionError'

describe('isSessionExpiredError', () => {
  it('mendeteksi status HTTP 401 dan kode token kedaluwarsa/tidak valid', () => {
    expect(isSessionExpiredError({ status: 401 })).toBe(true)
    expect(isSessionExpiredError({ statusCode: 401 })).toBe(true)
    expect(isSessionExpiredError({ context: { status: 401 } })).toBe(true)
    expect(isSessionExpiredError({ code: 'PGRST301' })).toBe(true)
    expect(isSessionExpiredError({ code: 'PGRST303' })).toBe(true)
    expect(isSessionExpiredError({ code: 'unauthorized' })).toBe(true)
    expect(isSessionExpiredError({ name: 'AuthSessionMissingError' })).toBe(true)
    expect(isSessionExpiredError({ message: 'JWT expired' })).toBe(true)
    expect(
      isSessionExpiredError({
        message: 'Session from session_id claim in JWT does not exist',
      })
    ).toBe(true)
    expect(SESSION_EXPIRED_MESSAGE).toBe('Sesi berakhir, silakan masuk lagi')
  })

  it('tidak menganggap error RLS biasa, error server 500, atau jaringan sebagai sesi habis', () => {
    expect(isSessionExpiredError(null)).toBe(false)
    expect(isSessionExpiredError(undefined)).toBe(false)
    expect(
      isSessionExpiredError({
        code: '42501',
        message: 'new row violates row-level security policy',
      })
    ).toBe(false)
    expect(isSessionExpiredError({ status: 500, message: 'Internal Error' })).toBe(
      false
    )
    expect(isSessionExpiredError(new TypeError('Failed to fetch'))).toBe(false)
  })
})
