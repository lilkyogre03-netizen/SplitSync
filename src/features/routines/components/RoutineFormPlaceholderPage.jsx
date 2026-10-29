import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

export function RoutineFormPlaceholderPage({ mode = 'create' }) {
  const { id } = useParams()
  const isEdit = mode === 'edit'

  return (
    <div className="min-h-screen bg-bg px-4 pb-8 pt-6 text-text">
      <header className="mb-6 flex items-center gap-3">
        <Link
          to="/routines"
          aria-label="Kembali ke daftar rutinitas"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm border border-border bg-surface text-muted transition hover:border-accent hover:text-text active:scale-95"
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-text">
            {isEdit ? 'Ubah Rutinitas' : 'Buat Rutinitas'}
          </h1>
          <p className="mt-0.5 truncate text-xs text-muted">
            {isEdit ? `ID: ${id}` : 'Susun daftar gerakan latihan'}
          </p>
        </div>
      </header>

      <div className="rounded-md border border-border bg-surface p-6 text-center">
        <p className="text-sm text-muted">
          Form {isEdit ? 'ubah' : 'buat'} rutinitas akan tersedia pada tahap berikutnya.
        </p>

        <Link
          to="/routines"
          className="mt-6 flex h-[52px] w-full items-center justify-center rounded-sm bg-accent font-semibold text-on-accent transition active:scale-[0.98]"
        >
          Kembali ke Rutinitas
        </Link>
      </div>
    </div>
  )
}

