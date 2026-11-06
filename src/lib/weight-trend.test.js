import { describe, expect, it } from 'vitest'
import {
  expectedWeightOn,
  movingAverage,
  trackStatus,
  weeklyRate,
} from './weight-trend'

describe('movingAverage', () => {
  it('menghitung rata-rata 7 hari berurutan dengan benar (avg hari ke-7 = 71.91) dan mengurutkan tanggal', () => {
    const entries = [
      { date: '2026-11-04', weightKg: 72.2 },
      { date: '2026-11-01', weightKg: 72.0 },
      { date: '2026-11-07', weightKg: 71.5 },
      { date: '2026-11-02', weightKg: 72.4 },
      { date: '2026-11-06', weightKg: 71.9 },
      { date: '2026-11-03', weightKg: 71.8 },
      { date: '2026-11-05', weightKg: 71.6 },
    ]

    const result = movingAverage(entries, 7)

    expect(result).toHaveLength(7)
    expect(result[0]).toEqual({
      date: '2026-11-01',
      weightKg: 72,
      avgKg: 72,
    })
    expect(result[6]).toEqual({
      date: '2026-11-07',
      weightKg: 71.5,
      avgKg: 71.91,
    })
  })

  it('menghitung rata-rata pada jendela kalender [date-6 .. date] ketika ada jeda hari (bolos 3 hari)', () => {
    // Bolos 2026-11-03, 2026-11-04, 2026-11-05 (3 hari)
    // Jendela untuk 2026-11-08 adalah [2026-11-02 .. 2026-11-08], sehingga 2026-11-01 di luar jendela
    const entries = [
      { date: '2026-11-01', weightKg: 75.0 },
      { date: '2026-11-02', weightKg: 72.0 },
      { date: '2026-11-06', weightKg: 71.4 },
      { date: '2026-11-08', weightKg: 71.1 },
    ]

    const result = movingAverage(entries, 7)

    // Pada 2026-11-08: entri dalam [2026-11-02..2026-11-08] adalah 72.0, 71.4, 71.1 -> rata-rata = 71.5
    expect(result[3]).toEqual({
      date: '2026-11-08',
      weightKg: 71.1,
      avgKg: 71.5,
    })
  })

  it('menangani satu entri tunggal dengan benar', () => {
    const result = movingAverage([{ date: '2026-11-01', weightKg: 68.4 }], 7)
    expect(result).toEqual([
      {
        date: '2026-11-01',
        weightKg: 68.4,
        avgKg: 68.4,
      },
    ])
  })
})

describe('weeklyRate', () => {
  it('mengembalikan null jika rentang data belum mencakup 7 hari', () => {
    const sixDaySpan = movingAverage([
      { date: '2026-11-01', weightKg: 72.0 },
      { date: '2026-11-04', weightKg: 71.8 },
      { date: '2026-11-07', weightKg: 71.5 }, // selisih 6 hari dari 2026-11-01
    ])

    expect(weeklyRate(sixDaySpan)).toBeNull()
    expect(weeklyRate([{ date: '2026-11-01', weightKg: 72, avgKg: 72 }])).toBeNull()
  })

  it('menghitung laju perubahan kg/minggu ketika data mencakup >= 7 hari', () => {
    const smoothed = [
      { date: '2026-11-01', weightKg: 72.0, avgKg: 72.0 },
      { date: '2026-11-04', weightKg: 71.7, avgKg: 71.85 },
      { date: '2026-11-08', weightKg: 71.2, avgKg: 71.45 }, // 2026-11-08 - 7 hari = 2026-11-01
    ]

    expect(weeklyRate(smoothed)).toBe(-0.55)
  })
})

describe('expectedWeightOn', () => {
  const goal = {
    startDate: '2026-11-01',
    startKg: 72,
    targetDate: '2026-12-31',
    targetKg: 68,
  }

  it('menginterpolasi linear dari 72 kg (2026-11-01) ke 68 kg (2026-12-31) -> 2026-11-16 = 71.0', () => {
    expect(expectedWeightOn('2026-11-16', goal)).toBe(71.0)
  })

  it('melakukan clamp ke startKg sebelum startDate dan targetKg sesudah targetDate', () => {
    expect(expectedWeightOn('2026-10-20', goal)).toBe(72)
    expect(expectedWeightOn('2026-11-01', goal)).toBe(72)
    expect(expectedWeightOn('2026-12-31', goal)).toBe(68)
    expect(expectedWeightOn('2027-01-15', goal)).toBe(68)
  })

  it('mengembalikan targetKg jika startDate == targetDate', () => {
    expect(
      expectedWeightOn('2026-11-10', {
        startDate: '2026-11-10',
        startKg: 72,
        targetDate: '2026-11-10',
        targetKg: 68,
      })
    ).toBe(68)
  })
})

describe('trackStatus', () => {
  it('menentukan status ahead, on_track, dan behind untuk cutting (direction < 0)', () => {
    // Cutting: expected 71.0, direction = -1
    // Lebih ringan > 0.3 kg (mis. 70.5) -> lag = (70.5 - 71.0) * 1 = -0.5 < -0.3 -> ahead
    expect(trackStatus(70.5, 71.0, -1, 0.3)).toBe('ahead')
    // Dalam toleransi (mis. 71.1) -> lag = 0.1 -> on_track
    expect(trackStatus(71.1, 71.0, -1, 0.3)).toBe('on_track')
    // Lebih berat > 0.3 kg (mis. 71.5) -> lag = 0.5 > 0.3 -> behind
    expect(trackStatus(71.5, 71.0, -1, 0.3)).toBe('behind')
  })

  it('menentukan status ahead, on_track, dan behind untuk bulking (direction > 0)', () => {
    // Bulking: expected 65.0, direction = +1
    // Lebih berat > 0.3 kg (mis. 65.5) -> lag = (65.5 - 65.0) * -1 = -0.5 < -0.3 -> ahead
    expect(trackStatus(65.5, 65.0, 1, 0.3)).toBe('ahead')
    // Dalam toleransi (mis. 64.8) -> lag = 0.2 -> on_track
    expect(trackStatus(64.8, 65.0, 1, 0.3)).toBe('on_track')
    // Lebih ringan > 0.3 kg (mis. 64.5) -> lag = 0.5 > 0.3 -> behind
    expect(trackStatus(64.5, 65.0, 1, 0.3)).toBe('behind')
  })

  it('mengembalikan on_track saat tepat berada di batas toleransi (±0.3 kg)', () => {
    expect(trackStatus(71.3, 71.0, -1, 0.3)).toBe('on_track')
    expect(trackStatus(70.7, 71.0, -1, 0.3)).toBe('on_track')
    expect(trackStatus(71.3, 71.0, 1, 0.3)).toBe('on_track')
    expect(trackStatus(70.7, 71.0, 1, 0.3)).toBe('on_track')
  })

  it('menangani direction == 0: on_track bila |avg - expected| <= tolerance, selain itu behind', () => {
    expect(trackStatus(70.0, 70.0, 0, 0.3)).toBe('on_track')
    expect(trackStatus(70.3, 70.0, 0, 0.3)).toBe('on_track')
    expect(trackStatus(69.7, 70.0, 0, 0.3)).toBe('on_track')
    expect(trackStatus(70.4, 70.0, 0, 0.3)).toBe('behind')
    expect(trackStatus(69.5, 70.0, 0, 0.3)).toBe('behind')
  })
})
