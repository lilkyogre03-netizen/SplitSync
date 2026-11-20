import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { BottomNav } from './BottomNav'
import { ErrorBoundary } from './ErrorBoundary'
import { OfflineBanner } from './OfflineBanner'

export function AppShell() {
  const location = useLocation()
  const navigate = useNavigate()

  return (
    <div className="flex min-h-screen flex-col bg-bg text-text">
      <OfflineBanner />

      <main className="flex-1 pb-[calc(48px+env(safe-area-inset-bottom,0px))]">
        <ErrorBoundary
          key={`${location.pathname}${location.search}`}
          onGoHome={() => navigate('/')}
        >
          <Outlet />
        </ErrorBoundary>
      </main>

      <BottomNav />
    </div>
  )
}
