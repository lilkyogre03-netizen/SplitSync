import { describe, expect, it } from 'vitest'
import { calculateE1rm, getPreviousBestE1rm, isPersonalRecord } from './pr'

describe('calculateE1rm', () => {
  it('menghitung rumus Epley untuk reps <= 12 dan membulatkan 1 desimal', () => {
    // 60 * (1 + 8/30) = 76
    expect(calculateE1rm(60, 8)).toBe(76)
    // 50 * (1 + 8/30) = 63.333... -> 63.3
    expect(calculateE1rm(50, 8)).toBe(63.3)
    expect(calculateE1rm('62.5', '6')).toBe(75)
  })

  it('mengembalikan null untuk reps > 12, reps < 1, atau beban <= 0', () => {
    expect(calculateE1rm(60, 13)).toBeNull()
    expect(calculateE1rm(100, 15)).toBeNull()
    expect(calculateE1rm(60, 0)).toBeNull()
    expect(calculateE1rm(0, 10)).toBeNull()
  })
})

describe('isPersonalRecord', () => {
  it('bukan PR jika previousBestE1rm kosong / sesi pertama', () => {
    expect(
      isPersonalRecord({ weightKg: 80, reps: 8, previousBestE1rm: null })
    ).toBe(false)
    expect(
      isPersonalRecord({ weightKg: 80, reps: 8, previousBestE1rm: undefined })
    ).toBe(false)
    expect(
      isPersonalRecord({ weightKg: 80, reps: 8, previousBestE1rm: 0 })
    ).toBe(false)
  })

  it('mengembalikan true jika e1RM baru melampaui previousBestE1rm (reps <= 12)', () => {
    // Previous best: 60 kg x 8 = 76.0
    // New set: 62.5 kg x 8 = 79.2 > 76.0 -> PR
    expect(
      isPersonalRecord({ weightKg: 62.5, reps: 8, previousBestE1rm: 76 })
    ).toBe(true)

    // Same weight, more reps: 60 kg x 9 = 78.0 > 76.0 -> PR
    expect(
      isPersonalRecord({ weightKg: 60, reps: 9, previousBestE1rm: 76 })
    ).toBe(true)
  })

  it('bukan PR jika e1RM sama atau lebih rendah dari previousBestE1rm', () => {
    // Exact tie: 60 kg x 8 = 76.0 vs 76.0
    expect(
      isPersonalRecord({ weightKg: 60, reps: 8, previousBestE1rm: 76 })
    ).toBe(false)

    // Repeating 50 kg x 8 against SQL-rounded 63.3 must NOT be a false PR
    expect(
      isPersonalRecord({ weightKg: 50, reps: 8, previousBestE1rm: '63.3' })
    ).toBe(false)

    // Lower lift: 55 kg x 8 = 69.7 < 76.0
    expect(
      isPersonalRecord({ weightKg: 55, reps: 8, previousBestE1rm: 76 })
    ).toBe(false)
  })

  it('bukan PR jika reps > 12 meskipun beban sangat besar', () => {
    expect(
      isPersonalRecord({ weightKg: 100, reps: 13, previousBestE1rm: 76 })
    ).toBe(false)
    expect(
      isPersonalRecord({ weightKg: 120, reps: 15, previousBestE1rm: 50 })
    ).toBe(false)
  })
})

describe('getPreviousBestE1rm', () => {
  it('mengambil best_e1rm tertinggi tanpa menghitung sesi saat ini', () => {
    const progressRows = [
      { session_id: 's1', best_e1rm: '70.0' },
      { session_id: 's2', best_e1rm: '76.0' },
      { session_id: 's-current', best_e1rm: '85.0' },
    ]

    expect(getPreviousBestE1rm(progressRows, 's-current')).toBe(76)
  })

  it('mengembalikan null jika satu-satunya baris berasal dari sesi saat ini atau best_e1rm null', () => {
    expect(
      getPreviousBestE1rm(
        [{ session_id: 's-current', best_e1rm: '80.0' }],
        's-current'
      )
    ).toBeNull()

    expect(
      getPreviousBestE1rm(
        [{ session_id: 's1', best_e1rm: null }],
        's-current'
      )
    ).toBeNull()
  })
})

