import { supabase } from '../../../lib/supabase'

export async function getInitialSession() {
  return await supabase.auth.getSession()
}

export function subscribeAuthState(callback) {
  return supabase.auth.onAuthStateChange(callback)
}

export async function getProfile(userId) {
  if (!userId) {
    return { data: null, error: null }
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()

  if (error && error.code === 'PGRST116') {
    return { data: null, error: null }
  }

  return { data, error }
}

export async function signInWithEmail({ email, password }) {
  return await supabase.auth.signInWithPassword({
    email,
    password,
  })
}

export async function signUpWithEmail({ email, password, options }) {
  return await supabase.auth.signUp({
    email,
    password,
    options,
  })
}

export async function signOutUser() {
  return await supabase.auth.signOut()
}

export { getAuthErrorMessage } from './authError'


