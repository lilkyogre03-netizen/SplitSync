import { supabase } from '../../../lib/supabase'

export async function fetchUserRoutines() {
  const { data, error } = await supabase
    .from('routines')
    .select(
      `
      id,
      name,
      created_at,
      routine_exercises (
        id,
        position,
        target_sets,
        target_reps_min,
        target_reps_max,
        master_exercises (
          name,
          muscle_group
        )
      )
    `
    )
    .order('created_at', { ascending: false })
    .order('position', { referencedTable: 'routine_exercises', ascending: true })

  if (error) {
    throw error
  }

  return (data ?? []).map((routine) => ({
    ...routine,
    routine_exercises: [...(routine.routine_exercises ?? [])].sort(
      (a, b) => a.position - b.position
    ),
  }))
}

export async function fetchRoutineById(routineId) {
  if (!routineId) {
    throw new Error('ID rutinitas tidak valid')
  }

  const { data, error } = await supabase
    .from('routines')
    .select(
      `
      id,
      name,
      created_at,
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
    `
    )
    .eq('id', routineId)
    .order('position', { referencedTable: 'routine_exercises', ascending: true })
    .single()

  if (error) {
    throw error
  }

  return {
    ...data,
    routine_exercises: [...(data.routine_exercises ?? [])].sort(
      (a, b) => a.position - b.position
    ),
  }
}

export async function saveRoutine({ routineId = null, name, exercises }) {
  const p_exercises = exercises.map((item) => ({
    exercise_id: item.exercise_id,
    target_sets: Number(item.target_sets),
    target_reps_min: Number(item.target_reps_min),
    target_reps_max: Number(item.target_reps_max),
  }))

  const { data, error } = await supabase.rpc('save_routine', {
    p_routine_id: routineId ?? null,
    p_name: name.trim(),
    p_exercises,
  })

  if (error) {
    throw error
  }

  return data
}

export async function deleteRoutine(routineId) {
  const { error } = await supabase.from('routines').delete().eq('id', routineId)

  if (error) {
    throw error
  }

  return true
}

export function getRoutineErrorMessage(error, action = 'fetch') {
  if (!error) return ''

  const code = error.code || ''
  const message = (error.message || '').toLowerCase()

  if (
    code === '23505' ||
    message.includes('routines_user_name_unique') ||
    message.includes('duplicate key')
  ) {
    return 'Nama rutinitas sudah ada'
  }

  if (code === 'PGRST116' || message.includes('routine not found')) {
    return 'Rutinitas tidak ditemukan.'
  }

  if (code === '42501') {
    return 'Anda tidak memiliki izin untuk mengubah rutinitas ini.'
  }

  if (action === 'save') {
    return 'Gagal menyimpan rutinitas. Silakan coba lagi.'
  }

  if (action === 'delete') {
    return 'Gagal menghapus rutinitas. Silakan coba lagi.'
  }

  return 'Gagal memuat data rutinitas. Periksa koneksi lalu coba lagi.'
}
