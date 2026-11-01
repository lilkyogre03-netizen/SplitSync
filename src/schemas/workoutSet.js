import { z } from 'zod'

const weightKgField = z.any().transform((val, ctx) => {
  if (val === '' || val === null || val === undefined) {
    ctx.addIssue({
      code: 'custom',
      message: 'Beban wajib diisi',
    })
    return z.NEVER
  }

  const normalized =
    typeof val === 'number' ? val : Number(String(val).trim().replace(',', '.'))

  if (Number.isNaN(normalized) || !Number.isFinite(normalized)) {
    ctx.addIssue({
      code: 'custom',
      message: 'Beban harus berupa angka',
    })
    return z.NEVER
  }

  if (normalized < 0) {
    ctx.addIssue({
      code: 'custom',
      message: 'Beban minimal 0 kg',
    })
    return z.NEVER
  }

  if (normalized > 1000) {
    ctx.addIssue({
      code: 'custom',
      message: 'Beban maksimal 1000 kg',
    })
    return z.NEVER
  }

  return normalized
})

const repsField = z.any().transform((val, ctx) => {
  if (val === '' || val === null || val === undefined) {
    ctx.addIssue({
      code: 'custom',
      message: 'Reps wajib diisi',
    })
    return z.NEVER
  }

  const num = typeof val === 'number' ? val : Number(String(val).trim())

  if (Number.isNaN(num) || !Number.isFinite(num)) {
    ctx.addIssue({
      code: 'custom',
      message: 'Reps harus berupa angka',
    })
    return z.NEVER
  }

  if (!Number.isInteger(num)) {
    ctx.addIssue({
      code: 'custom',
      message: 'Reps harus bilangan bulat',
    })
    return z.NEVER
  }

  if (num < 1) {
    ctx.addIssue({
      code: 'custom',
      message: 'Reps minimal 1',
    })
    return z.NEVER
  }

  if (num > 100) {
    ctx.addIssue({
      code: 'custom',
      message: 'Reps maksimal 100',
    })
    return z.NEVER
  }

  return num
})

export const workoutSetSchema = z.object({
  weight_kg: weightKgField,
  reps: repsField,
})

