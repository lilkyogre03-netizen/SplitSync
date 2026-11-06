import { describe, expect, it } from 'vitest'
import { todayJakarta } from '../lib/date'
import { weightLogSchema } from './weight'

describe('weightLogSchema', () => {
  const validToday = todayJakarta()

  it('menerima berat valid 20..400 kg baik dengan koma maupun titik desimal', () => {
    expect(
      weightLogSchema.parse({ weight_kg: '20', logged_on: validToday })
    ).toEqual({ weight_kg: 20, logged_on: validToday })

    expect(
      weightLogSchema.parse({ weight_kg: '400', logged_on: validToday })
    ).toEqual({ weight_kg: 400, logged_on: validToday })

    expect(
      weightLogSchema.parse({ weight_kg: '68,45', logged_on: validToday })
    ).toEqual({ weight_kg: 68.45, logged_on: validToday })

    expect(
      weightLogSchema.parse({ weight_kg: '68.5', logged_on: validToday })
    ).toEqual({ weight_kg: 68.5, logged_on: validToday })
  })

  it('menolak berat 19 kg (< 20) dan 401 kg (> 400)', () => {
    const underMin = weightLogSchema.safeParse({
      weight_kg: '19',
      logged_on: validToday,
    })
    expect(underMin.success).toBe(false)
    expect(underMin.error.issues[0].message).toBe('Berat badan minimal 20 kg')

    const overMax = weightLogSchema.safeParse({
      weight_kg: '401',
      logged_on: validToday,
    })
    expect(overMax.success).toBe(false)
    expect(overMax.error.issues[0].message).toBe('Berat badan maksimal 400 kg')
  })

  it('menolak berat dengan lebih dari 2 angka desimal', () => {
    const threeDecimals = weightLogSchema.safeParse({
      weight_kg: '65,125',
      logged_on: validToday,
    })
    expect(threeDecimals.success).toBe(false)
    expect(threeDecimals.error.issues[0].message).toBe(
      'Berat badan maksimal 2 angka di belakang koma'
    )
  })

  it('menolak tanggal di masa depan', () => {
    const futureDate = weightLogSchema.safeParse({
      weight_kg: '70',
      logged_on: '2099-01-01',
    })
    expect(futureDate.success).toBe(false)
    expect(futureDate.error.issues[0].message).toBe(
      'Tanggal tidak boleh di masa depan'
    )
  })
})
