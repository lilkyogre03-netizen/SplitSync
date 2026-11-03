import { Outlet } from 'react-router-dom'
import { BottomNav } from './BottomNav'

export function AppShell() {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-text">
      <main className="flex-1 pb-[calc(48px+env(safe-area-inset-bottom,0px))]">
        <Outlet />
      </main>

      <BottomNav />
    </div>
  )
}

