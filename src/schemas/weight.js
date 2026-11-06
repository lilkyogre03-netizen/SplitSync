import { z } from 'zod'
import { todayJakarta } from '../lib/date'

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

const weightKgField = z.any().transform((val, ctx) => {
  if (
    val === '' ||
    val === null ||
    val === undefined ||
    (typeof val === 'string' && val.trim() === '')
  ) {
    ctx.addIssue({
      code: 'custom',
      message: 'Berat badan wajib diisi',
    })
    return z.NEVER
  }

  const normalizedStr = String(val).trim().replace(',', '.')

  if (!/^-?\d+(\.\d+)?$/.test(normalizedStr)) {
    ctx.addIssue({
      code: 'custom',
      message: 'Berat badan harus berupa angka',
    })
    return z.NEVER
  }

  const [, decimalPart = ''] = normalizedStr.split('.')
  if (decimalPart.length > 2) {
    ctx.addIssue({
      code: 'custom',
      message: 'Berat badan maksimal 2 angka di belakang koma',
    })
    return z.NEVER
  }

  const num = Number(normalizedStr)

  if (!Number.isFinite(num)) {
    ctx.addIssue({
      code: 'custom',
      message: 'Berat badan harus berupa angka',
    })
    return z.NEVER
  }

  if (num < 20) {
    ctx.addIssue({
      code: 'custom',
      message: 'Berat badan minimal 20 kg',
    })
    return z.NEVER
  }

  if (num > 400) {
    ctx.addIssue({
      code: 'custom',
      message: 'Berat badan maksimal 400 kg',
    })
    return z.NEVER
  }

  return Math.round(num * 100) / 100
})

const loggedOnField = z.any().transform((val, ctx) => {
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

export const weightLogSchema = z.object({
  weight_kg: weightKgField,
  logged_on: loggedOnField,
})
