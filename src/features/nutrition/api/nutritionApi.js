import { supabase } from '../../../lib/supabase'

const MEAL_PHOTOS_BUCKET = 'meal-photos'
const SIGNED_URL_TTL_SECONDS = 3600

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

export async function createMealLog({
  userId,
  loggedOn,
  description,
  totals,
  aiConfidence = null,
  editedByUser = false,
  photoBlob = null,
  savePhoto = false,
}) {
  if (!userId) {
    throw new Error('Sesi pengguna tidak ditemukan')
  }

  let uploadedPhotoPath = null

  if (savePhoto && photoBlob) {
    const fileId = crypto.randomUUID()
    const photoPath = `${userId}/${fileId}.jpg`

    const { error: uploadError } = await supabase.storage
      .from(MEAL_PHOTOS_BUCKET)
      .upload(photoPath, photoBlob, {
        contentType: 'image/jpeg',
        upsert: false,
      })

    if (uploadError) {
      uploadError.stage = 'upload'
      throw uploadError
    }

    uploadedPhotoPath = photoPath
  }

  const { data, error: insertError } = await supabase
    .from('meal_logs')
    .insert({
      user_id: userId,
      logged_on: loggedOn,
      photo_path: uploadedPhotoPath,
      description: description || null,
      est_calories: Math.round(Number(totals?.calories) || 0),
      est_protein_g: Number(totals?.protein_g) || 0,
      est_carbs_g: Number(totals?.carbs_g) || 0,
      est_fat_g: Number(totals?.fat_g) || 0,
      ai_confidence: aiConfidence ?? null,
      edited_by_user: Boolean(editedByUser),
    })
    .select(
      'id, user_id, logged_on, logged_at, photo_path, description, est_calories, est_protein_g, est_carbs_g, est_fat_g, ai_confidence, edited_by_user'
    )
    .single()

  if (insertError) {
    if (uploadedPhotoPath) {
      try {
        await supabase.storage
          .from(MEAL_PHOTOS_BUCKET)
          .remove([uploadedPhotoPath])
      } catch {
        // Ignore cleanup errors to preserve the original insert error
      }
    }
    throw insertError
  }

  return data
}

export function getMealSaveErrorMessage(error) {
  if (!error) return ''

  if (error.stage === 'upload') {
    return 'Gagal mengunggah foto makanan. Periksa koneksi lalu coba lagi.'
  }

  const code = error.code || ''
  if (code === '42501') {
    return 'Kamu tidak memiliki izin untuk menyimpan catatan makanan ini.'
  }

  if (code === '23514') {
    return 'Nilai kalori, makronutrisi, atau tanggal berada di luar batas yang diizinkan.'
  }

  return 'Gagal menyimpan catatan makanan. Periksa koneksi lalu coba lagi.'
}

export async function fetchMealsByDate(loggedOn) {
  const { data, error } = await supabase
    .from('meal_logs')
    .select(
      'id, user_id, logged_on, logged_at, photo_path, description, est_calories, est_protein_g, est_carbs_g, est_fat_g, ai_confidence, edited_by_user'
    )
    .eq('logged_on', loggedOn)
    .order('logged_at', { ascending: false })

  if (error) {
    throw error
  }

  const rows = data ?? []
  const photoPaths = Array.from(
    new Set(rows.map((row) => row.photo_path).filter(Boolean))
  )

  const signedUrlMap = new Map()

  if (photoPaths.length > 0) {
    try {
      const { data: signedEntries, error: signedError } = await supabase.storage
        .from(MEAL_PHOTOS_BUCKET)
        .createSignedUrls(photoPaths, SIGNED_URL_TTL_SECONDS)

      if (!signedError && Array.isArray(signedEntries)) {
        for (const entry of signedEntries) {
          if (entry?.path && entry?.signedUrl && !entry?.error) {
            signedUrlMap.set(entry.path, entry.signedUrl)
          }
        }
      }
    } catch {
      // Keep map empty so meal rows still render with fallback icons
    }
  }

  return rows.map((row) => ({
    ...row,
    photo_url: row.photo_path ? (signedUrlMap.get(row.photo_path) ?? null) : null,
  }))
}

export async function deleteMealLog({ id, photoPath }) {
  if (!id) {
    throw new Error('ID catatan makanan tidak valid')
  }

  const { error: deleteError } = await supabase
    .from('meal_logs')
    .delete()
    .eq('id', id)

  if (deleteError) {
    throw deleteError
  }

  if (photoPath) {
    try {
      await supabase.storage.from(MEAL_PHOTOS_BUCKET).remove([photoPath])
    } catch {
      // Ignore Storage cleanup failure after DB row is deleted
    }
  }

  return true
}

export function getMealListErrorMessage(error, action = 'fetch') {
  if (!error) return ''

  const code = error.code || ''
  if (code === '42501') {
    return 'Kamu tidak memiliki izin untuk mengakses catatan makanan ini.'
  }

  if (action === 'delete') {
    return 'Gagal menghapus catatan makanan. Periksa koneksi lalu coba lagi.'
  }

  return 'Gagal memuat catatan makanan. Periksa koneksi lalu coba lagi.'
}
