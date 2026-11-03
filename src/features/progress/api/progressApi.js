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

