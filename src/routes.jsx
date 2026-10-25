import { createBrowserRouter, Link, Navigate, RouterProvider } from 'react-router-dom'
import { AdminRoute } from './components/layout/AdminRoute'
import { ProtectedRoute } from './components/layout/ProtectedRoute'
import { PublicRoute } from './components/layout/PublicRoute'
import { LoginPage, RegisterPage, useAuth } from './features/auth'

function HomePage() {
  const { user, profile, signOut } = useAuth()

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg p-4 text-text">
      <main className="w-full max-w-sm rounded-md border border-border bg-surface p-6 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-text">SplitSync</h1>
        <p className="mt-1 text-sm text-muted">Beranda (Placeholder)</p>

        <div className="mt-4 space-y-2 rounded-sm border border-border bg-surface-2 p-3 text-left text-sm">
          <p className="text-text">
            <span className="text-muted">Akun: </span>
            <span className="font-medium">{profile?.username || user?.email}</span>
          </p>
          <p className="text-text">
            <span className="text-muted">Peran: </span>
            <span className="font-semibold text-accent-ink">{profile?.role || 'user'}</span>
          </p>
        </div>

        <div className="mt-4 space-y-2 text-sm">
          <Link
            to="/profile"
            className="flex h-11 w-full items-center justify-center rounded-sm border border-border bg-surface-2 font-medium text-text transition hover:border-accent"
          >
            Lihat Profil
          </Link>
          {profile?.role === 'admin' && (
            <Link
              to="/admin/exercises"
              className="flex h-11 w-full items-center justify-center rounded-sm border border-accent bg-accent/10 font-medium text-accent-ink transition hover:bg-accent/20"
            >
              Kelola Gerakan (Admin)
            </Link>
          )}
        </div>

        <button
          type="button"
          onClick={() => signOut()}
          className="mt-4 flex h-[52px] w-full items-center justify-center rounded-sm bg-surface-2 font-semibold text-text transition hover:border-danger hover:text-danger active:scale-[0.98]"
        >
          Keluar
        </button>
      </main>
    </div>
  )
}

function ProfilePage() {
  const { user, profile } = useAuth()

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg p-4 text-text">
      <main className="w-full max-w-sm rounded-md border border-border bg-surface p-6 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-text">Profil</h1>
        <p className="mt-1 text-sm text-muted">Placeholder Halaman Profil</p>

        <div className="mt-4 space-y-2 rounded-sm border border-border bg-surface-2 p-3 text-left text-sm">
          <p className="text-text">
            <span className="text-muted">Email: </span>
            <span>{user?.email}</span>
          </p>
          <p className="text-text">
            <span className="text-muted">Username: </span>
            <span>{profile?.username || '-'}</span>
          </p>
          <p className="text-text">
            <span className="text-muted">Role: </span>
            <span className="font-semibold text-accent-ink">{profile?.role || 'user'}</span>
          </p>
        </div>

        <Link
          to="/"
          className="mt-6 flex h-[52px] w-full items-center justify-center rounded-sm bg-accent font-semibold text-on-accent transition active:scale-[0.98]"
        >
          Kembali ke Beranda
        </Link>
      </main>
    </div>
  )
}

function AdminExercisesPage() {
  const { profile } = useAuth()

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg p-4 text-text">
      <main className="w-full max-w-sm rounded-md border border-border bg-surface p-6 text-center">
        <div className="inline-block rounded-sm bg-accent/20 px-2 py-0.5 text-xs font-semibold text-accent-ink">
          Area Admin ({profile?.role})
        </div>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-text">Kelola Gerakan</h1>
        <p className="mt-1 text-sm text-muted">Placeholder Katalog Gerakan Admin</p>

        <Link
          to="/"
          className="mt-6 flex h-[52px] w-full items-center justify-center rounded-sm bg-accent font-semibold text-on-accent transition active:scale-[0.98]"
        >
          Kembali ke Beranda
        </Link>
      </main>
    </div>
  )
}

const router = createBrowserRouter([
  {
    element: <PublicRoute />,
    children: [
      {
        path: '/login',
        element: <LoginPage />,
      },
      {
        path: '/register',
        element: <RegisterPage />,
      },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: '/',
        element: <HomePage />,
      },
      {
        path: '/profile',
        element: <ProfilePage />,
      },
    ],
  },
  {
    element: <AdminRoute />,
    children: [
      {
        path: '/admin/exercises',
        element: <AdminExercisesPage />,
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
])

export function AppRouter() {
  return <RouterProvider router={router} />
}
