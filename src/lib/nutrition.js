function roundOneDecimal(value) {
  const rounded = Math.round(value * 10) / 10
  return Object.is(rounded, -0) ? 0 : rounded
}

function toSafeNumber(value) {
  if (value === null || value === undefined || value === '') {
    return 0
  }
  const num = Number(value)
  return Number.isFinite(num) ? num : 0
}

/**
 * Sums nutrition fields across meal rows (`est_*` DB columns or plain keys),
 * treating null/undefined values as 0 and rounding every field to 1 decimal place.
 *
 * @param {Array<Object>} [meals=[]]
 * @returns {{ calories: number, protein_g: number, carbs_g: number, fat_g: number }}
 */
export function sumMeals(meals = []) {
  if (!Array.isArray(meals) || meals.length === 0) {
    return { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 }
  }

  const totals = meals.reduce(
    (acc, meal) => ({
      calories:
        acc.calories + toSafeNumber(meal?.est_calories ?? meal?.calories),
      protein_g:
        acc.protein_g + toSafeNumber(meal?.est_protein_g ?? meal?.protein_g),
      carbs_g: acc.carbs_g + toSafeNumber(meal?.est_carbs_g ?? meal?.carbs_g),
      fat_g: acc.fat_g + toSafeNumber(meal?.est_fat_g ?? meal?.fat_g),
    }),
    { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 }
  )

  return {
    calories: roundOneDecimal(totals.calories),
    protein_g: roundOneDecimal(totals.protein_g),
    carbs_g: roundOneDecimal(totals.carbs_g),
    fat_g: roundOneDecimal(totals.fat_g),
  }
}

/**
 * Computes remaining amount relative to `target`. Returns null if target is missing or <= 0.
 * When `consumed` exceeds `target`, returns `{ amount: excess, over: true }`.
 *
 * @param {number|null|undefined} consumed
 * @param {number|null|undefined} target
 * @returns {{ amount: number, over: boolean } | null}
 */
export function remaining(consumed, target) {
  if (target === null || target === undefined || target === '') {
    return null
  }

  const targetNum = Number(target)
  if (!Number.isFinite(targetNum) || targetNum <= 0) {
    return null
  }

  const consumedNum = toSafeNumber(consumed)
  const diff = roundOneDecimal(targetNum - consumedNum)

  if (diff < 0) {
    return {
      amount: roundOneDecimal(Math.abs(diff)),
      over: true,
    }
  }

  return {
    amount: diff,
    over: false,
  }
}
