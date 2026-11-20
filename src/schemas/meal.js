import { z } from 'zod'
import { todayJakarta } from '../lib/date'

export const MEAL_LIMITS = {
  calories: 10000,
  protein_g: 500,
  carbs_g: 1500,
  fat_g: 1000,
}

function roundOneDecimal(value) {
  const rounded = Math.round(value * 10) / 10
  return Object.is(rounded, -0) ? 0 : rounded
}

function isValidCalendarDate(dateString) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return false
  }

  const [yearStr, monthStr, dayStr] = dateString.split('-')
  const year = Number(yearStr)
  const month = Number(monthStr)
  const day = Number(dayStr)

  const parsed = new Date(Date.UTC(year, month - 1, day))
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  )
}

function parseLooseNumber(value) {
  if (value === '' || value === null || value === undefined) {
    return 0
  }

  const normalized = String(value).trim().replace(',', '.')
  if (!normalized) return 0

  const num = Number(normalized)
  if (!Number.isFinite(num) || num < 0) {
    return 0
  }

  return num
}

/**
 * Computes summed nutrition totals from an array of meal items.
 */
export function computeMealItemsTotal(items = []) {
  if (!Array.isArray(items) || items.length === 0) {
    return { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 }
  }

  const sums = items.reduce(
    (acc, item) => ({
      calories: acc.calories + parseLooseNumber(item?.calories),
      protein_g: acc.protein_g + parseLooseNumber(item?.protein_g),
      carbs_g: acc.carbs_g + parseLooseNumber(item?.carbs_g),
      fat_g: acc.fat_g + parseLooseNumber(item?.fat_g),
    }),
    { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 }
  )

  return {
    calories: Math.round(sums.calories),
    protein_g: roundOneDecimal(sums.protein_g),
    carbs_g: roundOneDecimal(sums.carbs_g),
    fat_g: roundOneDecimal(sums.fat_g),
  }
}

/**
 * Returns true only if any numeric macro/calorie value or item count differs
 * from the original AI estimate. Editing text, date, or photo toggle returns false.
 */
export function hasNumericEditsFromAi(submittedItems, aiItems) {
  if (!Array.isArray(aiItems)) {
    return false
  }

  const safeSubmitted = Array.isArray(submittedItems) ? submittedItems : []
  if (safeSubmitted.length !== aiItems.length) {
    return true
  }

  const submittedTotals = computeMealItemsTotal(safeSubmitted)
  const aiTotals = computeMealItemsTotal(aiItems)

  if (
    submittedTotals.calories !== aiTotals.calories ||
    submittedTotals.protein_g !== aiTotals.protein_g ||
    submittedTotals.carbs_g !== aiTotals.carbs_g ||
    submittedTotals.fat_g !== aiTotals.fat_g
  ) {
    return true
  }

  return safeSubmitted.some((item, index) => {
    const aiItem = aiItems[index]
    return (
      Math.round(parseLooseNumber(item?.calories)) !==
        Math.round(parseLooseNumber(aiItem?.calories)) ||
      roundOneDecimal(parseLooseNumber(item?.protein_g)) !==
        roundOneDecimal(parseLooseNumber(aiItem?.protein_g)) ||
      roundOneDecimal(parseLooseNumber(item?.carbs_g)) !==
        roundOneDecimal(parseLooseNumber(aiItem?.carbs_g)) ||
      roundOneDecimal(parseLooseNumber(item?.fat_g)) !==
        roundOneDecimal(parseLooseNumber(aiItem?.fat_g))
    )
  })
}

/**
 * Builds the meal description from explicit user input or falls back to joined item names.
 */
export function buildMealDescription(description, items = []) {
  const trimmed = typeof description === 'string' ? description.trim() : ''
  if (trimmed) {
    return trimmed.slice(0, 300)
  }

  const itemNames = (Array.isArray(items) ? items : [])
    .map((item) => (typeof item?.name === 'string' ? item.name.trim() : ''))
    .filter(Boolean)

  return itemNames.join(', ').slice(0, 300)
}

const caloriesField = z
  .any()
  .optional()
  .transform((val, ctx) => {
  if (
    val === '' ||
    val === null ||
    val === undefined ||
    (typeof val === 'string' && val.trim() === '')
  ) {
    ctx.addIssue({
      code: 'custom',
      message: 'Kalori wajib diisi',
    })
    return z.NEVER
  }

  const normalizedStr = String(val).trim().replace(',', '.')
  if (!/^-?\d+(\.\d+)?$/.test(normalizedStr)) {
    ctx.addIssue({
      code: 'custom',
      message: 'Kalori harus berupa bilangan bulat',
    })
    return z.NEVER
  }

  const num = Number(normalizedStr)
  if (!Number.isFinite(num) || !Number.isInteger(num)) {
    ctx.addIssue({
      code: 'custom',
      message: 'Kalori harus berupa bilangan bulat',
    })
    return z.NEVER
  }

  if (num < 0) {
    ctx.addIssue({
      code: 'custom',
      message: 'Kalori minimal 0',
    })
    return z.NEVER
  }

  if (num > MEAL_LIMITS.calories) {
    ctx.addIssue({
      code: 'custom',
      message: 'Kalori maksimal 10.000 kkal',
    })
    return z.NEVER
  }

  return num
})

function createMacroField({ label, max, maxLabel }) {
  return z
    .any()
    .optional()
    .transform((val, ctx) => {
    if (
      val === '' ||
      val === null ||
      val === undefined ||
      (typeof val === 'string' && val.trim() === '')
    ) {
      return 0
    }

    const normalizedStr = String(val).trim().replace(',', '.')
    if (!/^-?\d+(\.\d+)?$/.test(normalizedStr)) {
      ctx.addIssue({
        code: 'custom',
        message: `${label} harus berupa angka`,
      })
      return z.NEVER
    }

    const [, decimalPart = ''] = normalizedStr.split('.')
    if (decimalPart.length > 1) {
      ctx.addIssue({
        code: 'custom',
        message: `${label} maksimal 1 angka di belakang koma`,
      })
      return z.NEVER
    }

    const num = Number(normalizedStr)
    if (!Number.isFinite(num)) {
      ctx.addIssue({
        code: 'custom',
        message: `${label} harus berupa angka`,
      })
      return z.NEVER
    }

    if (num < 0) {
      ctx.addIssue({
        code: 'custom',
        message: `${label} minimal 0`,
      })
      return z.NEVER
    }

    if (num > max) {
      ctx.addIssue({
        code: 'custom',
        message: `${label} maksimal ${maxLabel} g`,
      })
      return z.NEVER
    }

    return roundOneDecimal(num)
  })
}

const loggedOnField = z
  .any()
  .optional()
  .transform((val, ctx) => {
  if (
    val === '' ||
    val === null ||
    val === undefined ||
    (typeof val === 'string' && val.trim() === '')
  ) {
    ctx.addIssue({
      code: 'custom',
      message: 'Tanggal wajib diisi',
    })
    return z.NEVER
  }

  const trimmed = String(val).trim()
  if (!isValidCalendarDate(trimmed)) {
    ctx.addIssue({
      code: 'custom',
      message: 'Format tanggal tidak valid',
    })
    return z.NEVER
  }

  if (trimmed > todayJakarta()) {
    ctx.addIssue({
      code: 'custom',
      message: 'Tanggal tidak boleh di masa depan',
    })
    return z.NEVER
  }

  return trimmed
})

export const mealItemSchema = z.object({
  name: z
    .string({
      error: 'Nama makanan wajib diisi',
    })
    .trim()
    .min(1, 'Nama makanan wajib diisi')
    .max(80, 'Nama makanan maksimal 80 karakter'),
  portion: z
    .string()
    .trim()
    .max(80, 'Porsi maksimal 80 karakter')
    .optional()
    .default(''),
  calories: caloriesField,
  protein_g: createMacroField({
    label: 'Protein',
    max: MEAL_LIMITS.protein_g,
    maxLabel: '500',
  }),
  carbs_g: createMacroField({
    label: 'Karbohidrat',
    max: MEAL_LIMITS.carbs_g,
    maxLabel: '1.500',
  }),
  fat_g: createMacroField({
    label: 'Lemak',
    max: MEAL_LIMITS.fat_g,
    maxLabel: '1.000',
  }),
})

export const mealFormSchema = z
  .object({
    logged_on: loggedOnField,
    description: z
      .string()
      .trim()
      .max(300, 'Catatan maksimal 300 karakter')
      .optional()
      .default(''),
    items: z
      .array(mealItemSchema)
      .min(1, 'Minimal harus ada 1 item makanan')
      .max(20, 'Maksimal 20 item makanan'),
  })
  .superRefine((data, ctx) => {
    const totals = computeMealItemsTotal(data.items)

    const limitChecks = [
      {
        value: totals.calories,
        limit: MEAL_LIMITS.calories,
        message: 'Total kalori maksimal 10.000 kkal',
      },
      {
        value: totals.protein_g,
        limit: MEAL_LIMITS.protein_g,
        message: 'Total protein maksimal 500 g',
      },
      {
        value: totals.carbs_g,
        limit: MEAL_LIMITS.carbs_g,
        message: 'Total karbohidrat maksimal 1.500 g',
      },
      {
        value: totals.fat_g,
        limit: MEAL_LIMITS.fat_g,
        message: 'Total lemak maksimal 1.000 g',
      },
    ]

    for (const check of limitChecks) {
      if (check.value > check.limit) {
        ctx.addIssue({
          code: 'custom',
          message: check.message,
          path: ['items'],
        })
        break
      }
    }
  })
