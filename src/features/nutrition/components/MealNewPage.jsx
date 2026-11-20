import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { MealReviewForm } from './MealReviewForm'

export function MealNewPage() {
  return (
    <div className="min-h-screen bg-bg px-4 pb-8 pt-6 text-text">
      <header className="mb-5 flex items-center gap-3">
        <Link
          to="/nutrition"
          aria-label="Kembali ke halaman Makanan"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm border border-border bg-surface text-text transition hover:border-accent active:scale-95"
        >
          <ArrowLeft size={18} aria-hidden="true" />
        </Link>
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold tracking-tight text-text">
            Catat Makanan
          </h1>
          <p className="mt-0.5 text-xs text-muted">
            Masukkan rincian makanan secara manual
          </p>
        </div>
      </header>

      <MealReviewForm />
    </div>
  )
}
