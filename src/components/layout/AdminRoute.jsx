import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../features/auth'
import { FullScreenSpinner } from '../ui/Spinner'

export function AdminRoute() {
  const { user, profile, loading } = useAuth()

  if (loading) {
    return <FullScreenSpinner />
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (profile?.role !== 'admin') {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}

