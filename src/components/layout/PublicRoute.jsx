import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../features/auth'
import { FullScreenSpinner } from '../ui/Spinner'

export function PublicRoute() {
  const { user, loading } = useAuth()

  if (loading) {
    return <FullScreenSpinner />
  }

  if (user) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}

