import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './AuthContext'
import {
  getInitialSession,
  getProfile,
  signInWithEmail,
  signOutUser,
  signUpWithEmail,
  subscribeAuthState,
} from './api/authApi'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchProfile = useCallback(async (userId) => {
    if (!userId) {
      setProfile(null)
      return null
    }

    const { data } = await getProfile(userId)
    setProfile(data ?? null)
    return data ?? null
  }, [])

  const refreshProfile = useCallback(async () => {
    if (!user?.id) return null
    return await fetchProfile(user.id)
  }, [fetchProfile, user])

  useEffect(() => {
    let isMounted = true

    async function initAuth() {
      try {
        const { data } = await getInitialSession()
        const initialSession = data?.session ?? null

        if (!isMounted) return

        setSession(initialSession)
        setUser(initialSession?.user ?? null)

        if (initialSession?.user?.id) {
          const { data: profileData } = await getProfile(initialSession.user.id)
          if (isMounted) {
            setProfile(profileData ?? null)
          }
        } else {
          if (isMounted) {
            setProfile(null)
          }
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    initAuth()

    const {
      data: { subscription },
    } = subscribeAuthState(async (_event, currentSession) => {
      if (!isMounted) return

      setSession(currentSession)
      setUser(currentSession?.user ?? null)

      if (currentSession?.user?.id) {
        const { data: profileData } = await getProfile(currentSession.user.id)
        if (isMounted) {
          setProfile(profileData ?? null)
        }
      } else {
        if (isMounted) {
          setProfile(null)
        }
      }

      setLoading(false)
    })

    return () => {
      isMounted = false
      subscription?.unsubscribe()
    }
  }, [])

  const signIn = useCallback(async (credentials) => {
    return await signInWithEmail(credentials)
  }, [])

  const signUp = useCallback(async (credentials) => {
    return await signUpWithEmail(credentials)
  }, [])

  const signOut = useCallback(async () => {
    const result = await signOutUser()
    setSession(null)
    setUser(null)
    setProfile(null)
    return result
  }, [])

  const value = useMemo(
    () => ({
      session,
      user,
      profile,
      loading,
      signIn,
      signUp,
      signOut,
      refreshProfile,
    }),
    [session, user, profile, loading, signIn, signUp, signOut, refreshProfile]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
