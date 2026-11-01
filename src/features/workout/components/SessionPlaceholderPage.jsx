import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Dumbbell } from 'lucide-react'

export function SessionPlaceholderPage() {
  const { sessionId } = useParams()

  return (
    <div className="min-h-screen bg-bg px-4 pb-8 pt-6 text-text">
      <header className="mb-6 flex items-center gap-3">
        <Link
          to="/workout/start"
          aria-label="Kembali ke pilih rutinitas"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm border border-border bg-surface text-muted transition hover:border-accent hover:text-text active:scale-95"
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-text">
            Sesi Latihan Aktif
          </h1>
          <p className="mt-0.5 truncate text-xs text-muted">
            Pencatatan set segera hadir
          </p>
        </div>
      </header>

      <div className="rounded-md border border-border bg-surface p-6 text-center">
        <Dumbbell
          size={32}
          className="mx-auto mb-3 text-accent-ink"
          aria-hidden="true"
        />
        <h2 className="text-base font-semibold text-text">
          Sesi berhasil dibuat
        </h2>
        <p className="mt-1 text-xs text-muted">ID Sesi:</p>
        <p className="mt-1 break-all rounded-sm border border-border bg-surface-2 px-3 py-2 text-xs font-medium text-text tabular-nums">
          {sessionId}
        </p>

        <Link
          to="/workout/start"
          className="mt-6 flex h-12 w-full items-center justify-center rounded-sm border border-border bg-surface-2 text-xs font-semibold text-text transition hover:border-accent active:scale-[0.98]"
        >
          Kembali ke Pilih Rutinitas
        </Link>
      </div>
    </div>
  )
}

