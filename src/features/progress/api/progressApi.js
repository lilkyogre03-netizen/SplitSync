import { supabase } from '../../../lib/supabase'

export async function fetchLastPerformance({
  exerciseId,
  excludeSessionId = null,
}) {
  if (!exerciseId) {
    return []
  }

  const { data, error } = await supabase.rpc('get_last_performance', {
    p_exercise_id: exerciseId,
    p_exclude_session: excludeSessionId ?? null,
  })

  if (error) {
    throw error
  }

  return data ?? []
}

export async function fetchExerciseProgress(exerciseId) {
  if (!exerciseId) {
    return []
  }

  const { data, error } = await supabase.rpc('get_exercise_progress', {
    p_exercise_id: exerciseId,
  })

  if (error) {
    if (error.code === '22P02') {
      return []
    }
    throw error
  }

  return data ?? []
}
