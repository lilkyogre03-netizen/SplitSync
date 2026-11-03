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

export async function fetchMasterExerciseById(id) {
  if (!id) {
    return null
  }

  const { data, error } = await supabase
    .from('master_exercises')
    .select('*')
    .eq('id', id)
    .maybeSingle()

  if (error) {
    if (error.code === '22P02' || error.code === 'PGRST116') {
      return null
    }
    throw error
  }

  return data ?? null
}

export async function createMasterExercise({ name, muscle_group, description }) {
  const payload = {
    name: name.trim(),
    muscle_group,
    description: description?.trim() || null,
  }

  const { data, error } = await supabase
    .from('master_exercises')
    .insert(payload)
    .select()
    .single()

  if (error) {
    throw error
  }

  return data
}

export async function updateMasterExercise(id, { name, muscle_group, description }) {
  const payload = {
    name: name.trim(),
    muscle_group,
    description: description?.trim() || null,
  }

  const { data, error } = await supabase
    .from('master_exercises')
    .update(payload)
    .eq('id', id)
    .select()
    .single()

  if (error) {
    throw error
  }

  return data
}

export async function deleteMasterExercise(id) {
  const { error } = await supabase
    .from('master_exercises')
    .delete()
    .eq('id', id)

  if (error) {
    throw error
  }

  return true
}

export function getExerciseErrorMessage(error, action = 'save') {
  if (!error) return ''

  const code = error.code || ''
  if (code === '23505') {
    return 'Nama gerakan sudah ada'
  }
  if (code === '23503') {
    return 'Gerakan ini sudah dipakai di riwayat latihan, tidak bisa dihapus'
  }
  if (code === '42501') {
    return 'Hanya admin yang memiliki izin untuk mengubah data gerakan'
  }

  const message = (error.message || '').toLowerCase()
  if (message.includes('unique') || message.includes('already exists')) {
    return 'Nama gerakan sudah ada'
  }
  if (
    message.includes('foreign key') ||
    message.includes('violates foreign key constraint')
  ) {
    return 'Gerakan ini sudah dipakai di riwayat latihan, tidak bisa dihapus'
  }

  if (action === 'delete') {
    return 'Gagal menghapus gerakan. Silakan coba beberapa saat lagi.'
  }
  if (action === 'fetch') {
    return 'Gagal memuat detail atau progres gerakan. Periksa koneksi lalu coba lagi.'
  }
  return 'Gagal menyimpan gerakan. Silakan coba beberapa saat lagi.'
}
