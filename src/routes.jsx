import { createBrowserRouter, Link, Navigate, RouterProvider } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { AdminRoute } from './components/layout/AdminRoute'
import { ProtectedRoute } from './components/layout/ProtectedRoute'
import { PublicRoute } from './components/layout/PublicRoute'
import { LoginPage, RegisterPage } from './features/auth'
import { HomePage } from './features/home'
import { MealNewPage, MealScanPage } from './features/nutrition'
import { ProfilePage } from './features/profile'
import {
  AdminExercisesPage,
  ExerciseDetailPage,
} from './features/exercises'
import { RoutineFormPage, RoutinesPage } from './features/routines'
import { WeightPage } from './features/weight'
import {
  HistoryDetailPage,
  SessionPage,
  WorkoutStartPage,
} from './features/workout'

/* ─── Placeholder Pages ───────────────────────────────── */

function NutritionPage() {
  return (
    <div className="min-h-screen bg-bg px-4 pb-8 pt-6 text-text">
      <h1 className="text-xl font-bold text-text">Makanan</h1>
      <p className="mt-1 text-xs text-muted">
        Ringkasan kalori &amp; protein (segera hadir)
      </p>
      <Link
        to="/nutrition/scan"
        className="mt-4 flex h-[52px] w-full items-center justify-center rounded-sm bg-accent text-sm font-semibold text-on-accent transition active:scale-[0.98]"
      >
        Scan Foto Makanan
      </Link>
      <Link
        to="/nutrition/new"
        className="mt-2.5 flex h-12 w-full items-center justify-center rounded-sm border border-border bg-surface text-xs font-semibold text-text transition hover:border-accent active:scale-[0.98]"
      >
        Catat Manual
      </Link>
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
          {
            path: '/history',
            element: <Navigate to="/workout/start?tab=riwayat" replace />,
          },
          { path: '/history/:sessionId', element: <HistoryDetailPage /> },
          {
            path: '/exercises',
            element: <Navigate to="/workout/start?tab=gerakan" replace />,
          },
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
          { path: '/nutrition/scan', element: <MealScanPage /> },
          { path: '/nutrition/new', element: <MealNewPage /> },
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
