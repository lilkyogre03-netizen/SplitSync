import { AuthProvider, useAuth } from './features/auth'

function AppContent() {
  const { user, profile, loading } = useAuth()

  return (
    <div className="min-h-screen bg-[#0F0F0E] text-[#EDEDE8] flex flex-col items-center justify-center p-4">
      <main className="w-full max-w-sm rounded-xl border border-[#2C2C29] bg-[#1A1A18] p-6 text-center">
        <h1 className="text-2xl font-bold tracking-tight">SplitSync</h1>
        <div className="mt-4 rounded-md border border-[#2C2C29] bg-[#0F0F0E] p-3 text-sm">
          {loading ? (
            <p className="text-[#8A8A82]">Memeriksa sesi...</p>
          ) : user ? (
            <div className="space-y-1">
              <p className="font-medium text-[#EDEDE8]">
                {profile?.username || user.email}
              </p>
              <p className="text-xs text-[#8A8A82]">
                Peran: <span className="text-[#E8572A]">{profile?.role || 'user'}</span>
              </p>
            </div>
          ) : (
            <p className="text-[#8A8A82]">Belum ada sesi aktif</p>
          )}
        </div>
        <button
          type="button"
          className="mt-6 w-full h-[52px] rounded-[6px] bg-[#E8572A] font-semibold text-white transition hover:opacity-90 active:scale-[0.98]"
        >
          Mulai Latihan
        </button>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}
