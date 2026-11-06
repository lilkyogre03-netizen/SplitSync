import { describe, expect, it } from 'vitest'
import { todayJakarta } from './date'

describe('todayJakarta', () => {
  it('mengembalikan tanggal hari berikutnya di Jakarta saat UTC masih pukul 18:30 hari sebelumnya (01:30 WIB)', () => {
    // 2026-11-06 18:30:00 UTC = 2026-11-07 01:30:00 WIB (Asia/Jakarta, UTC+7)
    const utcNight = new Date('2026-11-06T18:30:00Z')
    expect(todayJakarta(utcNight)).toBe('2026-11-07')
  })

  it('menangani pergantian tahun tepat setelah tengah malam WIB (00:05 WIB)', () => {
    // 2026-12-31 17:05:00 UTC = 2027-01-01 00:05:00 WIB
    const newYearWib = new Date('2026-12-31T17:05:00Z')
    expect(todayJakarta(newYearWib)).toBe('2027-01-01')
  })

  it('mengembalikan format YYYY-MM-DD dengan nol di depan untuk bulan dan tanggal 1 digit', () => {
    const midDayUtc = new Date('2026-05-09T08:00:00Z')
    expect(todayJakarta(midDayUtc)).toBe('2026-05-09')
  })

  it('mengembalikan string YYYY-MM-DD yang valid saat dipanggil tanpa argumen', () => {
    expect(todayJakarta()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})
