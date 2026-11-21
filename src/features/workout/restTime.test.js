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

  it('locks rest duration at restEndedAt when user skips timer early', () => {
    const prev = 1_700_000_000_000
    const skippedAt = prev + 40_200 // user clicks Lewati at 40.2s
    const savedAt = prev + 75_000 // user lifts for 34.8s and saves set
    expect(calculateRestSeconds(prev, savedAt, skippedAt)).toBe(40)
  })

  it('locks rest duration at timer endAt when countdown finishes before set is saved', () => {
    const prev = 1_700_000_000_000
    expect(calculateRestSeconds(prev, prev + 130_000, prev + 90_000)).toBe(90)
    expect(calculateRestSeconds(prev, prev + 165_000, prev + 120_000)).toBe(120)
  })

  it('falls back to nowMs when restEndedAt is null (timer still running or after refresh)', () => {
    const prev = 1_700_000_000_000
    const savedAt = prev + 50_000
    expect(calculateRestSeconds(prev, savedAt, null)).toBe(50)
  })

  it('ignores stale restEndedAt earlier than previousSavedAt', () => {
    const prev = 1_700_000_100_000
    const staleEndedAt = prev - 10_000
    const savedAt = prev + 60_000
    expect(calculateRestSeconds(prev, savedAt, staleEndedAt)).toBe(60)
  })

  it('ignores future restEndedAt later than nowMs', () => {
    const prev = 1_700_000_000_000
    const savedAt = prev + 45_000
    const futureEndedAt = savedAt + 15_000
    expect(calculateRestSeconds(prev, savedAt, futureEndedAt)).toBe(45)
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

