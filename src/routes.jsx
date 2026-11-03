import { createBrowserRouter, Link, Navigate, RouterProvider } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { AdminRoute } from './components/layout/AdminRoute'
import { ProtectedRoute } from './components/layout/ProtectedRoute'
import { PublicRoute } from './components/layout/PublicRoute'
import { LoginPage, RegisterPage, useAuth } from './features/auth'
import { ProfilePage } from './features/profile'
import {
  AdminExercisesPage,
  ExerciseDetailPage,
  ExercisesPage,
} from './features/exercises'
import { RoutineFormPage, RoutinesPage } from './features/routines'
import {
  HistoryDetailPage,
  HistoryPage,
  SessionPage,
  WorkoutStartPage,
} from './features/workout'

/* ─── Placeholder Pages ───────────────────────────────── */

function HomePage() {
  const { user, profile } = useAuth()
  return (
    <div className="p-4">
      <h1 className="text-xl font-bold text-text">Beranda</h1>
      <p className="mt-1 text-sm text-muted">Halo, {profile?.username || user?.email}</p>
      <div className="mt-4 flex flex-col gap-2">
        <Link
          to="/history"
          className="inline-flex h-12 items-center justify-center rounded-sm border border-border bg-surface px-4 text-xs font-semibold text-text transition hover:border-accent"
        >
          Riwayat Latihan
        </Link>
        <Link
          to="/exercises"
          className="inline-flex h-12 items-center justify-center rounded-sm border border-border bg-surface px-4 text-xs font-semibold text-text transition hover:border-accent"
        >
          Buka Katalog Gerakan
        </Link>
        {profile?.role === 'admin' && (
          <Link
            to="/admin/exercises"
            className="inline-flex h-12 items-center justify-center rounded-sm border border-accent bg-accent/10 px-4 text-xs font-semibold text-accent-ink transition hover:bg-accent/20"
          >
            Kelola Gerakan (Admin)
          </Link>
        )}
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
          { path: '/workout/:sessionId', element: <SessionPage /> },
          { path: '/history', element: <HistoryPage /> },
          { path: '/history/:sessionId', element: <HistoryDetailPage /> },
          { path: '/exercises', element: <ExercisesPage /> },
          { path: '/exercises/:id', element: <ExerciseDetailPage /> },
          { path: '/routines', element: <RoutinesPage /> },
          {
            path: '/routines/new',
            element: <RoutineFormPage />,
          },
          {
            path: '/routines/:id/edit',
            element: <RoutineFormPage />,
          },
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
