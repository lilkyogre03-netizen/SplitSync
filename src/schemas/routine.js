import { z } from 'zod'

function boundedInt(label, min, max) {
  return z.any().transform((val, ctx) => {
    if (val === '' || val === null || val === undefined) {
      ctx.addIssue({
        code: 'custom',
        message: `${label} wajib diisi`,
      })
      return z.NEVER
    }

    const num = typeof val === 'number' ? val : Number(String(val).trim())

    if (Number.isNaN(num)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Harus berupa angka',
      })
      return z.NEVER
    }

    if (!Number.isInteger(num)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Harus bilangan bulat',
      })
      return z.NEVER
    }

    if (num < min) {
      ctx.addIssue({
        code: 'custom',
        message: `Minimal ${min}`,
      })
      return z.NEVER
    }

    if (num > max) {
      ctx.addIssue({
        code: 'custom',
        message: `Maksimal ${max}`,
      })
      return z.NEVER
    }

    return num
  })
}

export const routineExerciseItemSchema = z
  .object({
    exercise_id: z.string().trim().min(1, 'Gerakan wajib dipilih'),
    exercise_name: z.string().optional(),
    muscle_group: z.string().optional(),
    target_sets: boundedInt('Set', 1, 20),
    target_reps_min: boundedInt('Reps min', 1, 100),
    target_reps_max: boundedInt('Reps maks', 1, 100),
  })
  .refine((item) => item.target_reps_min <= item.target_reps_max, {
    message: 'Tidak boleh kurang dari reps min',
    path: ['target_reps_max'],
  })

export const routineSchema = z.object({
  name: z
    .string({ error: 'Nama rutinitas wajib diisi' })
    .trim()
    .min(1, 'Nama rutinitas wajib diisi')
    .max(100, 'Nama rutinitas maksimal 100 karakter'),
  exercises: z
    .array(routineExerciseItemSchema)
    .min(1, 'Pilih minimal 1 gerakan')
    .refine(
      (items) =>
        new Set(items.map((item) => item.exercise_id)).size === items.length,
      {
        message: 'Gerakan yang sama tidak boleh dipilih dua kali',
      }
    ),
})
