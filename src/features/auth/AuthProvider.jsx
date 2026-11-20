import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { queryClient, setSessionExpiredHandler } from '../../lib/queryClient'
import { SESSION_EXPIRED_MESSAGE } from '../../lib/sessionError'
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
  const [sessionNotice, setSessionNotice] = useState(null)

  const wasSignedInRef = useRef(false)
  const isManualSignOutRef = useRef(false)

  const clearSessionNotice = useCallback(() => {
    setSessionNotice(null)
  }, [])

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

  const handleSessionExpired = useCallback(async () => {
    if (!wasSignedInRef.current) {
      return
    }

    wasSignedInRef.current = false
    setSessionNotice(SESSION_EXPIRED_MESSAGE)
    queryClient.clear()
    setSession(null)
    setUser(null)
    setProfile(null)

    try {
      await signOutUser()
    } catch {
      // Ignore network errors while signing out an already invalid session
    }
  }, [])

  useEffect(() => {
    return setSessionExpiredHandler(handleSessionExpired)
  }, [handleSessionExpired])

  useEffect(() => {
    let isMounted = true

    async function initAuth() {
      try {
        const { data } = await getInitialSession()
        const initialSession = data?.session ?? null

        if (!isMounted) return

        wasSignedInRef.current = Boolean(initialSession?.user)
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
    } = subscribeAuthState(async (event, currentSession) => {
      if (!isMounted) return

      const hasUser = Boolean(currentSession?.user)

      if (
        !hasUser &&
        wasSignedInRef.current &&
        !isManualSignOutRef.current &&
        event === 'SIGNED_OUT'
      ) {
        setSessionNotice(SESSION_EXPIRED_MESSAGE)
        queryClient.clear()
      }

      wasSignedInRef.current = hasUser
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

      if (event === 'SIGNED_OUT') {
        isManualSignOutRef.current = false
      }

      setLoading(false)
    })

    return () => {
      isMounted = false
      subscription?.unsubscribe()
    }
  }, [])

  const signIn = useCallback(async (credentials) => {
    const result = await signInWithEmail(credentials)
    if (!result?.error) {
      setSessionNotice(null)
    }
    return result
  }, [])

  const signUp = useCallback(async (credentials) => {
    return await signUpWithEmail(credentials)
  }, [])

  const signOut = useCallback(async () => {
    isManualSignOutRef.current = true
    wasSignedInRef.current = false
    setSessionNotice(null)
    queryClient.clear()

    try {
      return await signOutUser()
    } finally {
      setSession(null)
      setUser(null)
      setProfile(null)
      isManualSignOutRef.current = false
    }
  }, [])

  const value = useMemo(
    () => ({
      session,
      user,
      profile,
      loading,
      sessionNotice,
      clearSessionNotice,
      signIn,
      signUp,
      signOut,
      refreshProfile,
    }),
    [
      session,
      user,
      profile,
      loading,
      sessionNotice,
      clearSessionNotice,
      signIn,
      signUp,
      signOut,
      refreshProfile,
    ]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
