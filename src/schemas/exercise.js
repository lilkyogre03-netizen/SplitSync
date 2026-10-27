import { z } from 'zod'
import { MUSCLE_GROUP_OPTIONS } from '../features/exercises/muscleGroups'

const validMuscleGroupValues = MUSCLE_GROUP_OPTIONS.map((g) => g.value)

export const exerciseSchema = z.object({
  name: z
    .string({ required_error: 'Nama gerakan wajib diisi' })
    .trim()
    .min(1, 'Nama gerakan wajib diisi')
    .max(100, 'Nama gerakan maksimal 100 karakter'),
  muscle_group: z
    .string({ required_error: 'Grup otot wajib dipilih' })
    .refine((val) => validMuscleGroupValues.includes(val), {
      message: 'Grup otot wajib dipilih',
    }),
  description: z
    .string()
    .trim()
    .optional()
    .or(z.literal('')),
})

