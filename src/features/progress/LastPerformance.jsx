import { AlertCircle } from 'lucide-react'
import { formatLastPerformanceLine } from './formatLastPerformance'

export function LastPerformance({ isLoading = false, isError = false, rows = [] }) {
  if (isLoading) {
    return (
      <div
        role="status"
        aria-label="Memuat performa terakhir"
        className="h-4 w-44 max-w-full animate-pulse rounded-sm bg-surface-2"
      />
    )
  }

  if (isError) {
    return (
      <p className="flex items-center gap-1.5 text-xs leading-snug text-muted">
        <AlertCircle
          size={13}
          className="shrink-0 text-danger"
          aria-hidden="true"
        />
        <span>Riwayat terakhir gagal dimuat</span>
      </p>
    )
  }

  return (
    <p className="break-words text-xs leading-snug text-muted tabular-nums">
      {formatLastPerformanceLine(rows)}
    </p>
  )
}

