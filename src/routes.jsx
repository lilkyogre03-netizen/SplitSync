import { lazy, Suspense, useEffect } from 'react'
import {
  createBrowserRouter,
  Navigate,
  Outlet,
  RouterProvider,
  useLocation,
} from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { AdminRoute } from './components/layout/AdminRoute'
import { NotFoundPage } from './components/layout/NotFoundPage'
import { ProtectedRoute } from './components/layout/ProtectedRoute'
import { PublicRoute } from './components/layout/PublicRoute'
import { FullScreenSpinner, Spinner } from './components/ui/Spinner'
import { HomePage } from './features/home'

const LoginPage = lazy(() =>
  import('./features/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
)
const RegisterPage = lazy(() =>
  import('./features/auth/RegisterPage').then((m) => ({
    default: m.RegisterPage,
  }))
)
const WorkoutStartPage = lazy(() =>
  import('./features/workout/components/WorkoutStartPage').then((m) => ({
    default: m.WorkoutStartPage,
  }))
)
const SessionPage = lazy(() =>
  import('./features/workout/components/SessionPage').then((m) => ({
    default: m.SessionPage,
  }))
)
const HistoryDetailPage = lazy(() =>
  import('./features/workout/components/HistoryDetailPage').then((m) => ({
    default: m.HistoryDetailPage,
  }))
)
const ExerciseDetailPage = lazy(() =>
  import('./features/exercises/components/ExerciseDetailPage').then((m) => ({
    default: m.ExerciseDetailPage,
  }))
)
const AdminExercisesPage = lazy(() =>
  import('./features/exercises/components/AdminExercisesPage').then((m) => ({
    default: m.AdminExercisesPage,
  }))
)
const RoutinesPage = lazy(() =>
  import('./features/routines/components/RoutinesPage').then((m) => ({
    default: m.RoutinesPage,
  }))
)
const RoutineFormPage = lazy(() =>
  import('./features/routines/components/RoutineFormPage').then((m) => ({
    default: m.RoutineFormPage,
  }))
)
const NutritionPage = lazy(() =>
  import('./features/nutrition/components/NutritionPage').then((m) => ({
    default: m.NutritionPage,
  }))
)
const MealScanPage = lazy(() =>
  import('./features/nutrition/components/MealScanPage').then((m) => ({
    default: m.MealScanPage,
  }))
)
const MealNewPage = lazy(() =>
  import('./features/nutrition/components/MealNewPage').then((m) => ({
    default: m.MealNewPage,
  }))
)
const WeightPage = lazy(() =>
  import('./features/weight/components/WeightPage').then((m) => ({
    default: m.WeightPage,
  }))
)
const ProfilePage = lazy(() =>
  import('./features/profile/components/ProfilePage').then((m) => ({
    default: m.ProfilePage,
  }))
)

function PageLoadingFallback() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center bg-bg px-4 text-muted">
      <Spinner size="lg" />
      <p className="mt-3 text-sm">Memuat halaman...</p>
    </div>
  )
}

function withSuspense(LazyComponent, { fullScreen = false } = {}) {
  return (
    <Suspense
      fallback={fullScreen ? <FullScreenSpinner /> : <PageLoadingFallback />}
    >
      <LazyComponent />
    </Suspense>
  )
}

const STATIC_ROUTE_TITLES = {
  '/': 'Beranda',
  '/login': 'Masuk',
  '/register': 'Daftar',
  '/routines': 'Rutinitas',
  '/routines/new': 'Buat Rutinitas',
  '/nutrition': 'Makanan',
  '/nutrition/scan': 'Scan Makanan',
  '/nutrition/new': 'Catat Makanan',
  '/weight': 'Berat Badan',
  '/profile': 'Profil',
  '/admin/exercises': 'Kelola Gerakan',
}

function getPageTitle(pathname, search) {
  if (pathname === '/workout/start') {
    const tab = new URLSearchParams(search).get('tab')
    if (tab === 'gerakan') return 'Gerakan | SplitSync'
    if (tab === 'riwayat') return 'Riwayat | SplitSync'
    return 'Latihan | SplitSync'
  }

  if (STATIC_ROUTE_TITLES[pathname]) {
    return `${STATIC_ROUTE_TITLES[pathname]} | SplitSync`
  }

  if (pathname.startsWith('/workout/')) return 'Sesi Latihan | SplitSync'
  if (pathname.startsWith('/history/')) return 'Detail Riwayat | SplitSync'
  if (pathname.startsWith('/exercises/')) return 'Detail Gerakan | SplitSync'
  if (/^\/routines\/[^/]+\/edit$/.test(pathname)) {
    return 'Ubah Rutinitas | SplitSync'
  }

  return 'Halaman Tidak Ditemukan | SplitSync'
}

function RootTitleLayout() {
  const { pathname, search } = useLocation()

  useEffect(() => {
    document.title = getPageTitle(pathname, search)
  }, [pathname, search])

  return <Outlet />
}

/* ─── Router ─────────────────────────────────────────── */

const router = createBrowserRouter([
  {
    element: <RootTitleLayout />,
    children: [
      {
        element: <PublicRoute />,
        children: [
          { path: '/login', element: withSuspense(LoginPage, { fullScreen: true }) },
          {
            path: '/register',
            element: withSuspense(RegisterPage, { fullScreen: true }),
          },
        ],
      },
      {
        element: <ProtectedRoute />,
        children: [
          {
            element: <AppShell />,
            children: [
              { path: '/', element: <HomePage /> },
              { path: '/workout/start', element: withSuspense(WorkoutStartPage) },
              { path: '/workout/:sessionId', element: withSuspense(SessionPage) },
              {
                path: '/history',
                element: <Navigate to="/workout/start?tab=riwayat" replace />,
              },
              {
                path: '/history/:sessionId',
                element: withSuspense(HistoryDetailPage),
              },
              {
                path: '/exercises',
                element: <Navigate to="/workout/start?tab=gerakan" replace />,
              },
              {
                path: '/exercises/:id',
                element: withSuspense(ExerciseDetailPage),
              },
              { path: '/routines', element: withSuspense(RoutinesPage) },
              { path: '/routines/new', element: withSuspense(RoutineFormPage) },
              {
                path: '/routines/:id/edit',
                element: withSuspense(RoutineFormPage),
              },
              { path: '/nutrition', element: withSuspense(NutritionPage) },
              { path: '/nutrition/scan', element: withSuspense(MealScanPage) },
              { path: '/nutrition/new', element: withSuspense(MealNewPage) },
              { path: '/weight', element: withSuspense(WeightPage) },
              { path: '/profile', element: withSuspense(ProfilePage) },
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
              {
                path: '/admin/exercises',
                element: withSuspense(AdminExercisesPage),
              },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

export function AppRouter() {
  return <RouterProvider router={router} />
}
