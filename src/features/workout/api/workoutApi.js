import { supabase } from '../../../lib/supabase'

export async function createWorkoutSession({ userId, routineId, splitType }) {
  if (!userId) {
    throw new Error('Sesi pengguna tidak ditemukan')
  }

  const trimmedSplit = (splitType ?? '').trim()
  if (!trimmedSplit) {
    throw new Error('Nama rutinitas tidak valid')
  }

  const { data, error } = await supabase
    .from('workout_sessions')
    .insert({
      user_id: userId,
      routine_id: routineId ?? null,
      split_type: trimmedSplit,
    })
    .select('id, user_id, routine_id, split_type, session_date, started_at')
    .single()

  if (error) {
    throw error
  }

  return data
}

export function getWorkoutErrorMessage(error, action = 'create') {
  if (!error) return ''

  const code = error.code || ''

  if (code === '42501') {
    return 'Anda tidak memiliki izin untuk melakukan aksi ini.'
  }

  if (code === '23503') {
    return 'Rutinitas ini sudah tidak tersedia. Muat ulang halaman lalu coba lagi.'
  }

  if (action === 'create') {
    return 'Gagal memulai sesi latihan. Periksa koneksi lalu coba lagi.'
  }

  return 'Gagal memuat sesi latihan. Periksa koneksi lalu coba lagi.'
}

