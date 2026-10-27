import { supabase } from '../../../lib/supabase'

export async function fetchMasterExercises() {
  const { data, error } = await supabase
    .from('master_exercises')
    .select('*')
    .order('name', { ascending: true })

  if (error) {
    throw error
  }

  return data ?? []
}

