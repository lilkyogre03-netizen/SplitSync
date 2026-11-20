import { describe, expect, it } from 'vitest'
import { remaining, sumMeals } from './nutrition'

describe('sumMeals', () => {
  it('mengembalikan semua 0 untuk array kosong atau input tidak valid', () => {
    expect(sumMeals([])).toEqual({
      calories: 0,
      protein_g: 0,
      carbs_g: 0,
      fat_g: 0,
    })
    expect(sumMeals(null)).toEqual({
      calories: 0,
      protein_g: 0,
      carbs_g: 0,
      fat_g: 0,
    })
  })

  it('menjumlahkan beberapa baris meal_logs (est_*) dan menganggap null sebagai 0', () => {
    const rows = [
      {
        est_calories: 450,
        est_protein_g: 28.5,
        est_carbs_g: 52,
        est_fat_g: null,
      },
      {
        est_calories: 320,
        est_protein_g: null,
        est_carbs_g: 15.2,
        est_fat_g: 12.4,
      },
    ]

    expect(sumMeals(rows)).toEqual({
      calories: 770,
      protein_g: 28.5,
      carbs_g: 67.2,
      fat_g: 12.4,
    })
  })

  it('mendukung key tanpa prefiks est_ dan membulatkan 1 angka desimal', () => {
    const items = [
      { calories: 100.14, protein_g: 0.1, carbs_g: 12.34, fat_g: 5.55 },
      { calories: 200.12, protein_g: 0.2, carbs_g: 10.12, fat_g: 4.11 },
    ]

    expect(sumMeals(items)).toEqual({
      calories: 300.3,
      protein_g: 0.3,
      carbs_g: 22.5,
      fat_g: 9.7,
    })
  })
})

describe('remaining', () => {
  it('mengembalikan null bila target kosong, nol, atau negatif', () => {
    expect(remaining(500, null)).toBeNull()
    expect(remaining(500, undefined)).toBeNull()
    expect(remaining(500, '')).toBeNull()
    expect(remaining(500, 0)).toBeNull()
    expect(remaining(500, -100)).toBeNull()
  })

  it('menghitung sisa di bawah atau tepat sama dengan target dengan over false', () => {
    expect(remaining(1400, 2000)).toEqual({ amount: 600, over: false })
    expect(remaining(2000, 2000)).toEqual({ amount: 0, over: false })
    expect(remaining(null, 150)).toEqual({ amount: 150, over: false })
  })

  it('mengembalikan selisih kelebihan dengan over true saat konsumsi melebihi target', () => {
    expect(remaining(2250, 2000)).toEqual({ amount: 250, over: true })
    expect(remaining(162.7, 150.2)).toEqual({ amount: 12.5, over: true })
  })
})
