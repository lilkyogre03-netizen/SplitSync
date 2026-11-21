import { DEFAULT_PAGE_SIZE, getPaginationMeta } from '../../../lib/pagination'
import { supabase } from '../../../lib/supabase'

const WORKOUT_HISTORY_SELECT = `
  id,
  user_id,
  routine_id,
  split_type,
  session_date,
  started_at,
  finished_at,
  workout_logs (
    id,
    weight_kg,
    reps
  )
`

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
    .select(
      'id, user_id, routine_id, split_type, session_date, started_at, finished_at'
    )
    .single()

  if (error) {
    throw error
  }

  return data
}

export async function finishWorkoutSession(sessionId) {
  if (!sessionId) {
    throw new Error('ID sesi tidak valid')
  }

  const { data, error } = await supabase
    .from('workout_sessions')
    .update({
      finished_at: new Date().toISOString(),
    })
    .eq('id', sessionId)
    .select('id, finished_at')
    .single()

  if (error) {
    throw error
  }

  return data
}

export async function deleteWorkoutSession(sessionId) {
  if (!sessionId) {
    throw new Error('ID sesi tidak valid')
  }

  const { error } = await supabase
    .from('workout_sessions')
    .delete()
    .eq('id', sessionId)

  if (error) {
    throw error
  }

  return true
}

export async function fetchWorkoutHistory() {
  const { data, error } = await supabase
    .from('workout_sessions')
    .select(WORKOUT_HISTORY_SELECT)
    .order('session_date', { ascending: false })
    .order('started_at', { ascending: false })

  if (error) {
    throw error
  }

  return data ?? []
}

export async function fetchRecentWorkoutSessionsSummary(limit = 100) {
  const { data, error } = await supabase
    .from('workout_sessions')
    .select('id, routine_id, split_type, session_date, started_at, finished_at')
    .order('session_date', { ascending: false })
    .order('started_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw error
  }

  return data ?? []
}

export async function fetchWorkoutHistoryPage({
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE,
} = {}) {
  const { from, to } = getPaginationMeta({
    page,
    pageSize,
    totalItems: Math.max(1, Number(page) || 1) * pageSize,
  })

  const { data, count, error } = await supabase
    .from('workout_sessions')
    .select(WORKOUT_HISTORY_SELECT, { count: 'exact' })
    .order('session_date', { ascending: false })
    .order('started_at', { ascending: false })
    .range(from, to)

  if (error) {
    throw error
  }

  return {
    items: data ?? [],
    totalCount: count ?? 0,
  }
}

export async function fetchWorkoutSessionDetail(sessionId) {
  if (!sessionId) {
    return null
  }

  const { data, error } = await supabase
    .from('workout_sessions')
    .select(
      `
      id,
      user_id,
      routine_id,
      split_type,
      session_date,
      started_at,
      finished_at,
      routines (
        id,
        name,
        routine_exercises (
          id,
          exercise_id,
          position,
          target_sets,
          target_reps_min,
          target_reps_max,
          master_exercises (
            id,
            name,
            muscle_group
          )
        )
      ),
      workout_logs (
        id,
        session_id,
        user_id,
        exercise_id,
        set_number,
        weight_kg,
        reps,
        rest_seconds,
        created_at,
        master_exercises (
          id,
          name,
          muscle_group
        )
      )
    `
    )
    .eq('id', sessionId)
    .maybeSingle()

  if (error) {
    // 22P02 = invalid UUID format in URL; treat as session not found
    if (error.code === '22P02' || error.code === 'PGRST116') {
      return null
    }
    throw error
  }

  if (!data) {
    return null
  }

  const sortedRoutineExercises = [
    ...(data.routines?.routine_exercises ?? []),
  ].sort((a, b) => a.position - b.position)

  const sortedLogs = [...(data.workout_logs ?? [])].sort(
    (a, b) => a.set_number - b.set_number
  )

  let exercises = sortedRoutineExercises.map((item) => ({
    id: item.id,
    exercise_id: item.exercise_id,
    position: item.position,
    target_sets: item.target_sets,
    target_reps_min: item.target_reps_min,
    target_reps_max: item.target_reps_max,
    exercise_name: item.master_exercises?.name || 'Gerakan',
    muscle_group: item.master_exercises?.muscle_group || '',
  }))

  // Fallback if routine template was deleted later (on delete set null)
  if (exercises.length === 0 && sortedLogs.length > 0) {
    const seen = new Set()
    exercises = sortedLogs
      .filter((log) => {
        if (seen.has(log.exercise_id)) return false
        seen.add(log.exercise_id)
        return true
      })
      .map((log, index) => ({
        id: `fallback-${log.exercise_id}`,
        exercise_id: log.exercise_id,
        position: index,
        target_sets: null,
        target_reps_min: null,
        target_reps_max: null,
        exercise_name: log.master_exercises?.name || 'Gerakan',
        muscle_group: log.master_exercises?.muscle_group || '',
      }))
  }

  return {
    id: data.id,
    user_id: data.user_id,
    routine_id: data.routine_id,
    split_type: data.split_type,
    session_date: data.session_date,
    started_at: data.started_at,
    finished_at: data.finished_at,
    exercises,
    workout_logs: sortedLogs,
  }
}

export async function insertWorkoutSet({
  sessionId,
  userId,
  exerciseId,
  setNumber,
  weightKg,
  reps,
  restSeconds = null,
}) {
  const { data, error } = await supabase
    .from('workout_logs')
    .insert({
      session_id: sessionId,
      user_id: userId,
      exercise_id: exerciseId,
      set_number: Number(setNumber),
      weight_kg: Number(weightKg),
      reps: Number(reps),
      rest_seconds:
        restSeconds === null || restSeconds === undefined
          ? null
          : Number(restSeconds),
    })
    .select(
      'id, session_id, user_id, exercise_id, set_number, weight_kg, reps, rest_seconds, created_at'
    )
    .single()

  if (error) {
    throw error
  }

  return data
}

export async function updateWorkoutSet({ logId, weightKg, reps }) {
  const { data, error } = await supabase
    .from('workout_logs')
    .update({
      weight_kg: Number(weightKg),
      reps: Number(reps),
    })
    .eq('id', logId)
    .select(
      'id, session_id, user_id, exercise_id, set_number, weight_kg, reps, rest_seconds, created_at'
    )
    .single()

  if (error) {
    throw error
  }

  return data
}

export async function deleteWorkoutSet(logId) {
  const { error } = await supabase.rpc('delete_workout_set', {
    p_log_id: logId,
  })

  if (error) {
    throw error
  }

  return true
}

export function getWorkoutErrorMessage(error, action = 'fetch') {
  if (!error) return ''

  const code = error.code || ''
  const message = (error.message || '').toLowerCase()

  if (code === '42501') {
    return 'Kamu tidak memiliki izin untuk mengakses sesi latihan ini.'
  }

  if (code === '23505') {
    return 'Nomor set ini sudah tercatat. Muat ulang halaman lalu coba lagi.'
  }

  if (code === 'PGRST116' || message.includes('set not found')) {
    return 'Data sesi atau set tidak ditemukan.'
  }

  if (code === '42883' || message.includes('delete_workout_set')) {
    return 'Fungsi hapus set belum aktif di database. Jalankan migrasi SQL terbaru terlebih dahulu.'
  }

  if (code === '23503') {
    if (action === 'save_set' || action === 'update_set') {
      return 'Sesi atau gerakan tidak ditemukan. Muat ulang halaman lalu coba lagi.'
    }
    return 'Rutinitas ini sudah tidak tersedia. Muat ulang halaman lalu coba lagi.'
  }

  if (action === 'create') {
    return 'Gagal memulai sesi latihan. Periksa koneksi lalu coba lagi.'
  }

  if (action === 'finish') {
    return 'Gagal menyelesaikan sesi latihan. Periksa koneksi lalu coba lagi.'
  }

  if (action === 'save_set') {
    return 'Gagal menyimpan set. Periksa koneksi lalu coba lagi.'
  }

  if (action === 'update_set') {
    return 'Gagal menyimpan perubahan set. Periksa koneksi lalu coba lagi.'
  }

  if (action === 'delete_set') {
    return 'Gagal menghapus set. Periksa koneksi lalu coba lagi.'
  }

  if (action === 'delete_session') {
    return 'Gagal menghapus sesi latihan. Periksa koneksi lalu coba lagi.'
  }

  return 'Gagal memuat riwayat sesi latihan. Periksa koneksi lalu coba lagi.'
}
