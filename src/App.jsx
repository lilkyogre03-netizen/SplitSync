import { useState } from 'react'
import { AuthProvider, LoginPage, RegisterPage, useAuth } from './features/auth'

function AppContent() {
  const { user, profile, loading, signOut } = useAuth()
  const [authMode, setAuthMode] = useState('login')

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg text-muted">
        <p className="text-sm">Memeriksa sesi...</p>
      </div>
    )
  }

  if (user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-bg p-4 text-text">
        <main className="w-full max-w-sm rounded-md border border-border bg-surface p-6 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-text">SplitSync</h1>
          <div className="mt-4 rounded-sm border border-border bg-surface-2 p-3 text-sm">
            <p className="font-medium text-text">
              {profile?.username || user.email}
            </p>
            <p className="text-xs text-muted">
              Peran: <span className="font-semibold text-accent-ink">{profile?.role || 'user'}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => signOut()}
            className="mt-6 flex h-[52px] w-full items-center justify-center rounded-sm bg-surface-2 font-semibold text-text transition hover:border-danger hover:text-danger active:scale-[0.98]"
          >
            Keluar
          </button>
        </main>
      </div>
    )
  }

  if (authMode === 'register') {
    return <RegisterPage onSwitchToLogin={() => setAuthMode('login')} />
  }

  return <LoginPage onSwitchToRegister={() => setAuthMode('register')} />
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}
