import { supabase } from '../../../lib/supabase'

const DEFAULT_RECENT_LIMIT = 14

export async function fetchWeightLogs() {
  const { data, error } = await supabase
    .from('weight_logs')
    .select('id, user_id, weight_kg, logged_on, created_at')
    .order('logged_on', { ascending: false })

  if (error) {
    throw error
  }

  return data ?? []
}

export async function fetchRecentWeightLogs(limit = DEFAULT_RECENT_LIMIT) {
  const { data, error } = await supabase
    .from('weight_logs')
    .select('id, user_id, weight_kg, logged_on, created_at')
    .order('logged_on', { ascending: false })
    .limit(limit)

  if (error) {
    throw error
  }

  return data ?? []
}

export async function upsertWeightLog({ userId, weightKg, loggedOn }) {
  if (!userId) {
    throw new Error('Sesi pengguna tidak ditemukan')
  }

  const { data, error } = await supabase
    .from('weight_logs')
    .upsert(
      {
        user_id: userId,
        weight_kg: Number(weightKg),
        logged_on: loggedOn,
      },
      { onConflict: 'user_id,logged_on' }
    )
    .select('id, user_id, weight_kg, logged_on, created_at')
    .single()

  if (error) {
    throw error
  }

  return data
}

export async function deleteWeightLog(logId) {
  if (!logId) {
    throw new Error('ID catatan berat tidak valid')
  }

  const { error } = await supabase.from('weight_logs').delete().eq('id', logId)

  if (error) {
    throw error
  }

  return true
}

export function getWeightErrorMessage(error, action = 'fetch') {
  if (!error) return ''

  const code = error.code || ''
  if (code === '42501') {
    return 'Kamu tidak memiliki izin untuk mengubah catatan berat badan ini.'
  }

  if (code === '23514') {
    return 'Berat badan harus berada di rentang 20 sampai 400 kg.'
  }

  if (action === 'save') {
    return 'Gagal menyimpan catatan berat badan. Periksa koneksi lalu coba lagi.'
  }

  if (action === 'delete') {
    return 'Gagal menghapus catatan berat badan. Periksa koneksi lalu coba lagi.'
  }

  return 'Gagal memuat riwayat berat badan. Periksa koneksi lalu coba lagi.'
}
