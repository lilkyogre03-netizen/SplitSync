import { supabase } from '../../../lib/supabase'

/**
 * Update profil user. Kolom `role` sengaja tidak disertakan
 * agar tidak dapat diubah dari sisi klien.
 */
export async function updateProfile(userId, values) {
  const payload = {
    username: values.username || null,
    height_cm: values.height_cm ?? null,
    start_weight_kg: values.start_weight_kg ?? null,
    target_weight_kg: values.target_weight_kg ?? null,
    target_date: values.target_date || null,
    daily_calorie_target: values.daily_calorie_target ?? null,
    daily_protein_target_g: values.daily_protein_target_g ?? null,
  }

  const { data, error } = await supabase
    .from('profiles')
    .update(payload)
    .eq('id', userId)
    .select()
    .single()

  return { data, error }
}

