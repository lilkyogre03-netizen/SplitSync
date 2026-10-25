import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { AdminRoute } from './components/layout/AdminRoute'
import { ProtectedRoute } from './components/layout/ProtectedRoute'
import { PublicRoute } from './components/layout/PublicRoute'
import { LoginPage, RegisterPage, useAuth } from './features/auth'

/* ─── Placeholder Pages ─────────────────────────────── */

function HomePage() {
  const { user, profile } = useAuth()
  return (
    <div className="p-4">
      <h1 className="text-xl font-bold text-text">Beranda</h1>
      <p className="mt-1 text-sm text-muted">Halo, {profile?.username || user?.email}</p>
    </div>
  )
}

function WorkoutStartPage() {
  return (
    <div className="p-4">
      <h1 className="text-xl font-bold text-text">Mulai Latihan</h1>
      <p className="mt-1 text-sm text-muted">Halaman pilih rutinitas (segera hadir)</p>
    </div>
  )
}

function NutritionPage() {
  return (
    <div className="p-4">
      <h1 className="text-xl font-bold text-text">Makanan</h1>
      <p className="mt-1 text-sm text-muted">Ringkasan kalori & protein (segera hadir)</p>
    </div>
  )
}

function WeightPage() {
  return (
    <div className="p-4">
      <h1 className="text-xl font-bold text-text">Berat Badan</h1>
      <p className="mt-1 text-sm text-muted">Grafik tren berat (segera hadir)</p>
    </div>
  )
}

function ProfilePage() {
  const { user, profile, signOut } = useAuth()
  return (
    <div className="p-4">
      <h1 className="text-xl font-bold text-text">Profil</h1>
      <div className="mt-3 space-y-1.5 rounded-sm border border-border bg-surface p-3 text-sm">
        <p className="text-text">
          <span className="text-muted">Email: </span>
          {user?.email}
        </p>
        <p className="text-text">
          <span className="text-muted">Username: </span>
          {profile?.username || '-'}
        </p>
        <p className="text-text">
          <span className="text-muted">Peran: </span>
          <span className="font-semibold text-accent-ink">{profile?.role || 'user'}</span>
        </p>
      </div>
      <button
        type="button"
        onClick={() => signOut()}
        className="mt-4 flex h-[52px] w-full items-center justify-center rounded-sm bg-surface-2 font-semibold text-text transition hover:text-danger active:scale-[0.98]"
      >
        Keluar
      </button>
    </div>
  )
}

function AdminExercisesPage() {
  const { profile } = useAuth()
  return (
    <div className="p-4">
      <div className="inline-block rounded-sm bg-accent/20 px-2 py-0.5 text-xs font-semibold text-accent-ink">
        Admin — {profile?.role}
      </div>
      <h1 className="mt-2 text-xl font-bold text-text">Kelola Gerakan</h1>
      <p className="mt-1 text-sm text-muted">Placeholder katalog gerakan admin</p>
    </div>
  )
}

/* ─── Router ─────────────────────────────────────────── */

const router = createBrowserRouter([
  {
    element: <PublicRoute />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppShell />,
        children: [
          { path: '/', element: <HomePage /> },
          { path: '/workout/start', element: <WorkoutStartPage /> },
          { path: '/nutrition', element: <NutritionPage /> },
          { path: '/weight', element: <WeightPage /> },
          { path: '/profile', element: <ProfilePage /> },
        ],
      },
    ],
  },
  {
    element: <AdminRoute />,
    children: [
      {
        element: <AppShell />,
        children: [
          { path: '/admin/exercises', element: <AdminExercisesPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])

export function AppRouter() {
  return <RouterProvider router={router} />
}
