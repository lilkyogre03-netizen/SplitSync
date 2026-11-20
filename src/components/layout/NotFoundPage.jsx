import { Link } from 'react-router-dom'
import { Home } from 'lucide-react'

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4 py-8 text-text">
      <div className="w-full max-w-sm rounded-md border border-border bg-surface p-6 text-center">
        <p className="text-4xl font-bold tracking-tight text-accent-ink tabular-nums">
          404
        </p>
        <h1 className="mt-2 text-base font-bold text-text">
          Halaman tidak ditemukan
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Alamat yang kamu buka tidak tersedia atau sudah dipindahkan.
        </p>

        <Link
          to="/"
          className="mt-6 flex h-[52px] w-full items-center justify-center gap-2 rounded-sm bg-accent text-sm font-semibold text-on-accent transition active:scale-[0.98]"
        >
          <Home size={16} aria-hidden="true" />
          <span>Ke Beranda</span>
        </Link>
      </div>
    </div>
  )
}
