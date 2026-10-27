import { z } from 'zod'

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email wajib diisi')
    .email('Format email tidak valid'),
  password: z
    .string()
    .trim()
    .min(1, 'Password wajib diisi')
    .min(8, 'Password minimal 8 karakter'),
})

export const registerSchema = z
  .object({
    email: z
      .string()
      .trim()
      .min(1, 'Email wajib diisi')
      .email('Format email tidak valid'),
    password: z
      .string()
      .trim()
      .min(1, 'Password wajib diisi')
      .min(8, 'Password minimal 8 karakter'),
    confirmPassword: z
      .string()
      .trim()
      .min(1, 'Konfirmasi password wajib diisi'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Konfirmasi password tidak cocok',
    path: ['confirmPassword'],
  })

