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

export async function deleteRoutine(routineId) {
  const { error } = await supabase.from('routines').delete().eq('id', routineId)

  if (error) {
    throw error
  }

  return true
}

export function getRoutineErrorMessage(error, action = 'fetch') {
  if (!error) return ''

  if (error.code === '42501') {
    return 'Anda tidak memiliki izin untuk mengubah rutinitas ini.'
  }

  if (action === 'delete') {
    return 'Gagal menghapus rutinitas. Silakan coba lagi.'
  }

  return 'Gagal memuat daftar rutinitas. Periksa koneksi lalu coba lagi.'
}

