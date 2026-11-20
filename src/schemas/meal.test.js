import { describe, expect, it } from 'vitest'
import { todayJakarta } from '../lib/date'
import {
  buildMealDescription,
  computeMealItemsTotal,
  hasNumericEditsFromAi,
  mealFormSchema,
} from './meal'

describe('mealFormSchema', () => {
  const validToday = todayJakarta()

  it('menerima item valid dengan koma/titik desimal dan makro kosong default 0', () => {
    const parsed = mealFormSchema.parse({
      logged_on: validToday,
      description: 'Makan siang',
      items: [
        {
          name: 'Nasi Putih',
          portion: '1 piring',
          calories: '200',
          protein_g: '4,2',
          carbs_g: '44.5',
          fat_g: '',
        },
      ],
    })

    expect(parsed).toEqual({
      logged_on: validToday,
      description: 'Makan siang',
      items: [
        {
          name: 'Nasi Putih',
          portion: '1 piring',
          calories: 200,
          protein_g: 4.2,
          carbs_g: 44.5,
          fat_g: 0,
        },
      ],
    })
  })

  it('menolak tanggal di masa depan', () => {
    const res = mealFormSchema.safeParse({
      logged_on: '2099-01-01',
      items: [
        {
          name: 'Telur',
          calories: '75',
        },
      ],
    })

    expect(res.success).toBe(false)
    expect(res.error.issues[0].message).toBe('Tanggal tidak boleh di masa depan')
  })

  it('menolak nilai item di luar batas dan kalori desimal', () => {
    const decimalCalories = mealFormSchema.safeParse({
      logged_on: validToday,
      items: [{ name: 'Nasi', calories: '150.5' }],
    })
    expect(decimalCalories.success).toBe(false)

    const overCalories = mealFormSchema.safeParse({
      logged_on: validToday,
      items: [{ name: 'Pesta', calories: '10001' }],
    })
    expect(overCalories.success).toBe(false)

    const overProtein = mealFormSchema.safeParse({
      logged_on: validToday,
      items: [{ name: 'Shake', calories: '200', protein_g: '501' }],
    })
    expect(overProtein.success).toBe(false)
  })

  it('menolak total gabungan item yang melebihi batas DB', () => {
    const overTotal = mealFormSchema.safeParse({
      logged_on: validToday,
      items: [
        { name: 'Item 1', calories: '6000', protein_g: '300' },
        { name: 'Item 2', calories: '5000', protein_g: '100' },
      ],
    })

    expect(overTotal.success).toBe(false)
    expect(overTotal.error.issues[0].message).toBe(
      'Total kalori maksimal 10.000 kkal'
    )
  })

  it('menolak array items kosong', () => {
    const emptyItems = mealFormSchema.safeParse({
      logged_on: validToday,
      items: [],
    })

    expect(emptyItems.success).toBe(false)
    expect(emptyItems.error.issues[0].message).toBe(
      'Minimal harus ada 1 item makanan'
    )
  })
})

describe('computeMealItemsTotal', () => {
  it('menjumlahkan seluruh item dan membulatkan makro 1 angka desimal', () => {
    expect(
      computeMealItemsTotal([
        { calories: 205, protein_g: '4,2', carbs_g: 44.1, fat_g: 0.4 },
        { calories: '310', protein_g: '28.3', carbs_g: '', fat_g: '12,7' },
      ])
    ).toEqual({
      calories: 515,
      protein_g: 32.5,
      carbs_g: 44.1,
      fat_g: 13.1,
    })
  })
})

describe('hasNumericEditsFromAi', () => {
  const aiItems = [
    {
      name: 'Nasi Goreng',
      portion: '1 piring',
      calories: 450,
      protein_g: 14.5,
      carbs_g: 58,
      fat_g: 16.2,
    },
    {
      name: 'Telur Ceplok',
      portion: '1 butir',
      calories: 90,
      protein_g: 6.3,
      carbs_g: 0.6,
      fat_g: 7,
    },
  ]

  it('mengembalikan false untuk catat manual (aiItems null)', () => {
    expect(hasNumericEditsFromAi(aiItems, null)).toBe(false)
  })

  it('mengembalikan false bila hanya nama atau porsi yang diubah', () => {
    const renamedOnly = [
      { ...aiItems[0], name: 'Nasi Goreng Kampung', portion: '1 piring penuh' },
      { ...aiItems[1] },
    ]
    expect(hasNumericEditsFromAi(renamedOnly, aiItems)).toBe(false)
  })

  it('mengembalikan true bila ada angka kalori/makro atau jumlah item yang berubah', () => {
    const editedNumber = [
      { ...aiItems[0], calories: 480 },
      { ...aiItems[1] },
    ]
    expect(hasNumericEditsFromAi(editedNumber, aiItems)).toBe(true)

    const removedItem = [aiItems[0]]
    expect(hasNumericEditsFromAi(removedItem, aiItems)).toBe(true)
  })
})

describe('buildMealDescription', () => {
  it('memakai deskripsi jika diisi atau menggabungkan nama item jika kosong', () => {
    expect(
      buildMealDescription('Sarapan cepat', [{ name: 'Roti' }, { name: 'Telur' }])
    ).toBe('Sarapan cepat')

    expect(
      buildMealDescription('  ', [{ name: 'Nasi Putih' }, { name: 'Ayam Bakar' }])
    ).toBe('Nasi Putih, Ayam Bakar')
  })
})
