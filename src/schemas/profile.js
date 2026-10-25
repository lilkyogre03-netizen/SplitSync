import { z } from 'zod'

const positiveNumber = (label) =>
  z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? undefined : Number(v)),
    z
      .number({ invalid_type_error: `${label} harus berupa angka` })
      .positive(`${label} harus lebih dari 0`)
      .optional()
  )

const positiveInt = (label) =>
  z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? undefined : Number(v)),
    z
      .number({ invalid_type_error: `${label} harus berupa angka` })
      .int(`${label} harus bilangan bulat`)
      .positive(`${label} harus lebih dari 0`)
      .optional()
  )

export const profileSchema = z.object({
  username: z
    .string()
    .max(50, 'Username maksimal 50 karakter')
    .optional()
    .or(z.literal('')),

  height_cm: positiveNumber('Tinggi badan'),

  start_weight_kg: positiveNumber('Berat awal'),

  target_weight_kg: positiveNumber('Berat target'),

  target_date: z
    .string()
    .refine((v) => !v || !isNaN(Date.parse(v)), 'Tanggal target tidak valid')
    .optional()
    .or(z.literal('')),

  daily_calorie_target: positiveInt('Target kalori'),

  daily_protein_target_g: positiveInt('Target protein'),
})

