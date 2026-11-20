import { useSyncExternalStore } from 'react'
import { WifiOff } from 'lucide-react'

function subscribeOnline(callback) {
  window.addEventListener('online', callback)
  window.addEventListener('offline', callback)

  return () => {
    window.removeEventListener('online', callback)
    window.removeEventListener('offline', callback)
  }
}

function getOnlineSnapshot() {
  return typeof navigator !== 'undefined' ? navigator.onLine : true
}

function getServerSnapshot() {
  return true
}

export function OfflineBanner() {
  const isOnline = useSyncExternalStore(
    subscribeOnline,
    getOnlineSnapshot,
    getServerSnapshot
  )

  if (isOnline) {
    return null
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky top-0 z-40 flex items-center justify-center gap-2 border-b border-danger/40 bg-surface-2 px-4 py-2 text-xs font-semibold text-danger"
    >
      <WifiOff size={14} className="shrink-0" aria-hidden="true" />
      <span>Tidak ada koneksi</span>
    </div>
  )
}
