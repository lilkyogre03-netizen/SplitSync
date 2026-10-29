import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ClipboardList,
  Pencil,
  Plus,
  RotateCw,
  Trash2,
} from 'lucide-react'
import { Spinner } from '../../../components/ui/Spinner'
import { useAuth } from '../../auth'
import { getMuscleGroupLabel } from '../../exercises'
import { getRoutineErrorMessage } from '../api/routinesApi'
import { useDeleteRoutine, useRoutines } from '../hooks/useRoutines'

function formatTargetReps(min, max) {
  if (min === max) return `${min}`
  return `${min}–${max}`
}

export function RoutinesPage() {
  const { user } = useAuth()
  const {
    data: routines = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useRoutines(user?.id)

  const deleteMutation = useDeleteRoutine()
  const [routineToDelete, setRoutineToDelete] = useState(null)
  const [deleteError, setDeleteError] = useState(null)

  const handleOpenDelete = (routine) => {
    setDeleteError(null)
    setRoutineToDelete(routine)
  }

  const handleCancelDelete = () => {
    if (deleteMutation.isPending) return
    setRoutineToDelete(null)
    setDeleteError(null)
  }

  const handleConfirmDelete = async () => {
    if (!routineToDelete) return
    setDeleteError(null)

    try {
      await deleteMutation.mutateAsync(routineToDelete.id)
      setRoutineToDelete(null)
    } catch (err) {
      setDeleteError(getRoutineErrorMessage(err, 'delete'))
    }
  }

  return (
    <div className="min-h-screen bg-bg px-4 pb-8 pt-6 text-text">
      {/* Header */}
      <header className="mb-6">
        <h1 className="text-xl font-bold tracking-tight text-text">Rutinitas</h1>
        <p className="mt-0.5 text-xs text-muted">
          Template split latihan dan urutan gerakan
        </p>
      </header>

      {/* Content */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted">
          <Spinner size="lg" />
          <p className="mt-3 text-sm">Memuat rutinitas...</p>
        </div>
      ) : isError ? (
        <div
          role="alert"
          className="rounded-md border border-danger/40 bg-surface-2 p-5 text-center"
        >
          <AlertCircle
            size={28}
            className="mx-auto mb-2 text-danger"
            aria-hidden="true"
          />
          <h2 className="text-sm font-semibold text-danger">Gagal Memuat Rutinitas</h2>
          <p className="mt-1 text-xs text-muted">
            {getRoutineErrorMessage(error, 'fetch')}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="mt-4 inline-flex h-12 items-center justify-center gap-2 rounded-sm border border-border bg-surface px-4 text-xs font-semibold text-text transition hover:border-accent active:scale-95 disabled:opacity-50"
          >
            <RotateCw
              size={15}
              className={isFetching ? 'animate-spin' : ''}
              aria-hidden="true"
            />
            Coba Lagi
          </button>
        </div>
      ) : routines.length === 0 ? (
        <div className="rounded-md border border-border bg-surface p-6 text-center">
          <ClipboardList
            size={32}
            className="mx-auto mb-3 text-muted"
            aria-hidden="true"
          />
          <h2 className="text-base font-semibold text-text">Belum ada rutinitas</h2>
          <p className="mt-1 text-xs text-muted">
            Buat template split latihan pertamamu untuk mulai mencatat sesi.
          </p>
          <Link
            to="/routines/new"
            className="mt-6 flex h-[52px] w-full items-center justify-center gap-2 rounded-sm bg-accent font-semibold text-on-accent transition active:scale-[0.98]"
          >
            <Plus size={18} aria-hidden="true" />
            Buat rutinitas
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <ul className="space-y-3">
            {routines.map((routine) => {
              const items = routine.routine_exercises ?? []

              return (
                <li
                  key={routine.id}
                  className="rounded-md border border-border bg-surface p-4"
                >
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate text-base font-bold text-text">
                        {routine.name}
                      </h2>
                      <p className="mt-0.5 text-xs text-muted tabular-nums">
                        {items.length} gerakan
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <Link
                        to={`/routines/${routine.id}/edit`}
                        aria-label={`Ubah rutinitas ${routine.name}`}
                        className="flex h-12 w-12 items-center justify-center rounded-sm border border-border bg-surface-2 text-muted transition hover:border-accent hover:text-text active:scale-95"
                      >
                        <Pencil size={16} aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleOpenDelete(routine)}
                        aria-label={`Hapus rutinitas ${routine.name}`}
                        className="flex h-12 w-12 items-center justify-center rounded-sm border border-border bg-surface-2 text-muted transition hover:border-danger hover:text-danger active:scale-95"
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Exercises List */}
                  {items.length === 0 ? (
                    <p className="mt-3 border-t border-border pt-3 text-xs text-muted">
                      Belum ada gerakan di rutinitas ini.
                    </p>
                  ) : (
                    <ol className="mt-3 divide-y divide-border border-t border-border">
                      {items.map((item, index) => {
                        const exercise = item.master_exercises
                        const exerciseName = exercise?.name || 'Gerakan tidak ditemukan'
                        const muscleGroup = exercise?.muscle_group

                        return (
                          <li
                            key={item.id}
                            className="flex items-center justify-between gap-3 py-2.5 text-xs"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span className="w-5 shrink-0 font-semibold text-muted tabular-nums">
                                {index + 1}.
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-text">
                                  {exerciseName}
                                </p>
                                {muscleGroup && (
                                  <span className="mt-0.5 inline-block text-[11px] text-accent-ink">
                                    {getMuscleGroupLabel(muscleGroup)}
                                  </span>
                                )}
                              </div>
                            </div>

                            <span className="shrink-0 rounded-sm border border-border bg-surface-2 px-2 py-1 text-xs font-medium text-text tabular-nums">
                              {item.target_sets} ×{' '}
                              {formatTargetReps(
                                item.target_reps_min,
                                item.target_reps_max
                              )}
                            </span>
                          </li>
                        )
                      })}
                    </ol>
                  )}
                </li>
              )
            })}
          </ul>

          {/* Primary CTA in thumb zone */}
          <Link
            to="/routines/new"
            className="flex h-[52px] w-full items-center justify-center gap-2 rounded-sm bg-accent font-semibold text-on-accent transition active:scale-[0.98]"
          >
            <Plus size={18} aria-hidden="true" />
            Buat rutinitas
          </Link>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {routineToDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-routine-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-bg/80 p-4"
        >
          <div className="w-full max-w-sm rounded-md border border-border bg-surface p-5 shadow-2xl">
            <h3 id="delete-routine-title" className="text-base font-bold text-text">
              Hapus Rutinitas
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Hapus rutinitas{' '}
              <strong className="text-text">&ldquo;{routineToDelete.name}&rdquo;</strong>?
              Daftar gerakan di dalam template ini akan ikut terhapus.
            </p>

            {deleteError && (
              <div
                role="alert"
                className="mt-3 rounded-sm border border-danger/40 bg-surface-2 p-2.5 text-xs text-danger"
              >
                {deleteError}
              </div>
            )}

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={handleCancelDelete}
                disabled={deleteMutation.isPending}
                className="flex h-12 flex-1 items-center justify-center rounded-sm border border-border bg-surface-2 text-xs font-semibold text-text transition active:scale-95 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleteMutation.isPending}
                className="flex h-12 flex-1 items-center justify-center rounded-sm border border-danger bg-danger/10 text-xs font-semibold text-danger transition hover:bg-danger/20 active:scale-95 disabled:opacity-50"
              >
                {deleteMutation.isPending ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

