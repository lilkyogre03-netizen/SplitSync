import { describe, expect, it } from 'vitest'
import {
  calculateRestSeconds,
  formatRestCountdown,
  getLatestSavedTimestamp,
  getRemainingSeconds,
} from './restTime'

describe('calculateRestSeconds', () => {
  it('returns null for the first set of a session (no previous set)', () => {
    const now = 1_700_000_090_000
    expect(calculateRestSeconds(null, now)).toBeNull()
    expect(calculateRestSeconds(undefined, now)).toBeNull()
  })

  it('calculates elapsed seconds accurately in normal cases', () => {
    const prev = 1_700_000_000_000
    const now = prev + 85_400 // 85.4s elapsed -> 85s
    expect(calculateRestSeconds(prev, now)).toBe(85)
  })

  it('supports ISO timestamp strings from persisted workout_logs', () => {
    const prevIso = '2026-11-02T10:00:00.000Z'
    const now = Date.parse('2026-11-02T10:01:30.000Z')
    expect(calculateRestSeconds(prevIso, now)).toBe(90)
  })

  it('clamps elapsed time greater than 3600 seconds to 3600', () => {
    const prev = 1_700_000_000_000
    const now = prev + 5_400_000 // 5400s (1.5 hours)
    expect(calculateRestSeconds(prev, now)).toBe(3600)
  })

  it('clamps negative elapsed time (clock skew) to 0', () => {
    const prev = 1_700_000_010_000
    const now = 1_700_000_005_000
    expect(calculateRestSeconds(prev, now)).toBe(0)
  })
})

describe('getLatestSavedTimestamp', () => {
  it('returns null when session has no sets', () => {
    expect(getLatestSavedTimestamp([], 1_700_000_000_000)).toBeNull()
  })

  it('prefers in-memory client timestamp when sets exist', () => {
    const logs = [{ id: '1', created_at: '2026-11-02T10:00:00.000Z' }]
    expect(getLatestSavedTimestamp(logs, 1_700_000_123_000)).toBe(
      1_700_000_123_000
    )
  })

  it('falls back to latest log created_at after page refresh', () => {
    const logs = [
      { id: '1', created_at: '2026-11-02T10:00:00.000Z' },
      { id: '2', created_at: '2026-11-02T10:02:15.000Z' },
    ]
    expect(getLatestSavedTimestamp(logs, null)).toBe(
      Date.parse('2026-11-02T10:02:15.000Z')
    )
  })
})

describe('getRemainingSeconds & formatRestCountdown', () => {
  it('computes countdown from timestamp and formats mm:ss', () => {
    const start = 1_700_000_000_000
    const endAt = start + 90_000

    expect(getRemainingSeconds(endAt, start)).toBe(90)
    expect(formatRestCountdown(90)).toBe('01:30')

    expect(getRemainingSeconds(endAt, start + 85_200)).toBe(5)
    expect(formatRestCountdown(5)).toBe('00:05')

    expect(getRemainingSeconds(endAt, endAt + 1_000)).toBe(0)
    expect(formatRestCountdown(0)).toBe('00:00')
  })
})

