import { describe, expect, it } from 'vitest'
import {
  formatLastPerformanceLine,
  formatPerformanceDate,
  formatPerformanceSets,
  formatWeightId,
} from './formatLastPerformance'

describe('formatWeightId', () => {
  it('menampilkan bilangan bulat tanpa akhiran .0', () => {
    expect(formatWeightId(60)).toBe('60')
    expect(formatWeightId('60.0')).toBe('60')
    expect(formatWeightId('60.00')).toBe('60')
    expect(formatWeightId(0)).toBe('0')
  })

  it('menggunakan koma untuk angka desimal Indonesia', () => {
    expect(formatWeightId(62.5)).toBe('62,5')
    expect(formatWeightId('62.50')).toBe('62,5')
    expect(formatWeightId(17.25)).toBe('17,25')
  })
})

describe('formatPerformanceSets', () => {
  it('menggabungkan set dengan beban seragam sesuai pola 60 kg × 8, 8, 7', () => {
    const rows = [
      { set_number: 2, weight_kg: '60.0', reps: 8 },
      { set_number: 1, weight_kg: 60, reps: 8 },
      { set_number: 3, weight_kg: 60, reps: 7 },
    ]

    expect(formatPerformanceSets(rows)).toBe('60 kg × 8, 8, 7')
  })

  it('memisahkan kelompok set bila beban berubah di tengah gerakan', () => {
    const rows = [
      { set_number: 1, weight_kg: 60, reps: 8 },
      { set_number: 2, weight_kg: 60, reps: 8 },
      { set_number: 3, weight_kg: 62.5, reps: 6 },
    ]

    expect(formatPerformanceSets(rows)).toBe('60 kg × 8, 8 · 62,5 kg × 6')
  })
})

describe('formatPerformanceDate & formatLastPerformanceLine', () => {
  const refDate2026 = new Date('2026-11-03T12:00:00')

  it('mengembalikan Sesi pertama jika belum ada riwayat', () => {
    expect(formatLastPerformanceLine([])).toBe('Sesi pertama')
    expect(formatLastPerformanceLine(null)).toBe('Sesi pertama')
  })

  it('memformat baris lengkap dengan tanggal bahasa Indonesia dan koma desimal', () => {
    const dateLabel = formatPerformanceDate('2026-11-02', refDate2026)
    const rows = [
      { session_date: '2026-11-02', set_number: 1, weight_kg: '62.50', reps: 8 },
      { session_date: '2026-11-02', set_number: 2, weight_kg: 62.5, reps: 8 },
      { session_date: '2026-11-02', set_number: 3, weight_kg: 62.5, reps: 7 },
    ]

    expect(formatLastPerformanceLine(rows, refDate2026)).toBe(
      `Terakhir (${dateLabel}): 62,5 kg × 8, 8, 7`
    )
  })

  it('menyertakan tahun jika riwayat berasal dari tahun berbeda', () => {
    const dateLabel = formatPerformanceDate('2025-12-28', refDate2026)
    expect(dateLabel).toContain('2025')
  })
})

