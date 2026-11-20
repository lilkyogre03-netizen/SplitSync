import { supabase } from '../../../lib/supabase'

const ANALYZE_ERROR_MESSAGES = {
  daily_limit:
    'Batas scan hari ini sudah habis, coba lagi besok atau catat manual',
  ai_unavailable:
    'Layanan analisis AI sedang tidak tersedia. Coba lagi sebentar lagi atau catat manual.',
  ai_invalid:
    'Hasil analisis AI belum terbaca dengan baik. Coba foto ulang makananmu atau catat manual.',
  bad_request:
    'Foto atau petunjuk tidak valid. Pastikan memilih foto makanan yang jelas.',
  unauthorized: 'Sesi login kamu sudah berakhir. Silakan masuk kembali.',
}

async function extractErrorCodeFromInvokeError(invokeError) {
  if (!invokeError) {
    return null
  }

  if (typeof invokeError.code === 'string' && invokeError.code) {
    return invokeError.code
  }

  const context = invokeError.context
  if (context && typeof context.json === 'function') {
    try {
      const responseClone =
        typeof context.clone === 'function' ? context.clone() : context
      const body = await responseClone.json()
      const code = body?.error?.code
      if (typeof code === 'string' && code) {
        return code
      }
    } catch {
      // Fall through to status code check
    }
  }

  const status = context?.status
  if (status === 401) return 'unauthorized'
  if (status === 429) return 'daily_limit'
  if (status === 400) return 'bad_request'
  if (status === 502) return 'ai_unavailable'

  return null
}

export async function analyzeMealPhoto({ imageBase64, mimeType, hint }) {
  const trimmedHint = typeof hint === 'string' ? hint.trim() : ''

  const body = {
    image_base64: imageBase64,
    mime_type: mimeType,
    ...(trimmedHint ? { hint: trimmedHint } : {}),
  }

  const { data, error } = await supabase.functions.invoke('analyze-meal', {
    body,
  })

  if (error) {
    const code = await extractErrorCodeFromInvokeError(error)
    const mappedError = new Error('ANALYZE_MEAL_FAILED')
    mappedError.code = code || 'unknown'
    throw mappedError
  }

  if (data?.error?.code) {
    const mappedError = new Error('ANALYZE_MEAL_FAILED')
    mappedError.code = data.error.code
    throw mappedError
  }

  if (!data || typeof data.is_food !== 'boolean') {
    const mappedError = new Error('ANALYZE_MEAL_INVALID_RESPONSE')
    mappedError.code = 'ai_invalid'
    throw mappedError
  }

  return data
}

export function getAnalyzeMealErrorMessage(error) {
  const code = error?.code
  if (code && ANALYZE_ERROR_MESSAGES[code]) {
    return ANALYZE_ERROR_MESSAGES[code]
  }

  return 'Gagal menganalisis foto makanan. Periksa koneksi lalu coba lagi.'
}
