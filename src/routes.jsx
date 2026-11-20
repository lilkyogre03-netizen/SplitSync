import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { AdminRoute } from './components/layout/AdminRoute'
import { NotFoundPage } from './components/layout/NotFoundPage'
import { ProtectedRoute } from './components/layout/ProtectedRoute'
import { PublicRoute } from './components/layout/PublicRoute'
import { LoginPage, RegisterPage } from './features/auth'
import { HomePage } from './features/home'
import { MealNewPage, MealScanPage, NutritionPage } from './features/nutrition'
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
  { path: '*', element: <NotFoundPage /> },
])

export function AppRouter() {
  return <RouterProvider router={router} />
}
