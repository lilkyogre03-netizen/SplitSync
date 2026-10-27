import { createBrowserRouter, Link, Navigate, RouterProvider } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { AdminRoute } from './components/layout/AdminRoute'
import { ProtectedRoute } from './components/layout/ProtectedRoute'
import { PublicRoute } from './components/layout/PublicRoute'
import { LoginPage, RegisterPage, useAuth } from './features/auth'
import { ProfilePage } from './features/profile'
import { ExercisesPage } from './features/exercises'

/* ─── Placeholder Pages ───────────────────────────────── */

function HomePage() {
  const { user, profile } = useAuth()
  return (
    <div className="p-4">
      <h1 className="text-xl font-bold text-text">Beranda</h1>
      <p className="mt-1 text-sm text-muted">Halo, {profile?.username || user?.email}</p>
      <div className="mt-4">
        <Link
          to="/exercises"
          className="inline-flex h-10 items-center justify-center rounded-sm border border-border bg-surface px-4 text-xs font-semibold text-text transition hover:border-accent"
        >
          Buka Katalog Gerakan
        </Link>
      </div>
    </div>
  )
}

function WorkoutStartPage() {
  return (
    <div className="p-4">
      <h1 className="text-xl font-bold text-text">Latihan</h1>
      <p className="mt-1 text-sm text-muted">Pilih rutinitas atau eksplorasi katalog gerakan</p>
      <div className="mt-4">
        <Link
          to="/exercises"
          className="flex h-12 w-full items-center justify-center rounded-sm border border-border bg-surface-2 text-sm font-semibold text-text transition hover:border-accent active:scale-[0.98]"
        >
          Katalog Gerakan
        </Link>
      </div>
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
          { path: '/exercises', element: <ExercisesPage /> },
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
