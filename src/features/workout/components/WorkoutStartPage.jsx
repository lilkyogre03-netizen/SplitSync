import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ClipboardList,
  History,
  Play,
  Plus,
  RotateCw,
  Settings2,
} from 'lucide-react'
import { Fab } from '../../../components/ui/Fab'
import { Spinner } from '../../../components/ui/Spinner'
import { useAuth } from '../../auth'
import { getRoutineErrorMessage, useRoutines } from '../../routines'
import { getWorkoutErrorMessage } from '../api/workoutApi'
import { useCreateWorkoutSession } from '../hooks/useWorkout'

function formatExercisePreview(routineExercises = []) {
  const names = routineExercises
    .map((item) => item.master_exercises?.name)
    .filter(Boolean)

  if (names.length === 0) {
    return 'Belum ada gerakan di rutinitas ini'
  }

  return names.join(' · ')
}

export function WorkoutStartPage() {
  const navigate = useNavigate()
  const { user } = useAuth()

  const {
    data: routines = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useRoutines(user?.id)

  const createSessionMutation = useCreateWorkoutSession()
  const isStartingRef = useRef(false)
  const [startingRoutineId, setStartingRoutineId] = useState(null)
  const [startError, setStartError] = useState(null)

  const handleStartSession = async (routine) => {
    if (!user?.id || isStartingRef.current || createSessionMutation.isPending) {
      return
    }

    isStartingRef.current = true
    setStartError(null)
    setStartingRoutineId(routine.id)

    try {
      const session = await createSessionMutation.mutateAsync({
        userId: user.id,
        routineId: routine.id,
        splitType: routine.name,
      })
      navigate(`/workout/${session.id}`)
    } catch (err) {
      setStartError(getWorkoutErrorMessage(err, 'create'))
      isStartingRef.current = false
      setStartingRoutineId(null)
    }
  }

  const isCreating = createSessionMutation.isPending

  return (
    <div className="min-h-screen bg-bg px-4 pb-28 pt-6 text-text">
      {/* Header */}
      <header className="mb-6">
        <h1 className="text-xl font-bold tracking-tight text-text">
          Mulai Latihan
        </h1>
        <p className="mt-0.5 text-xs text-muted">
          Ketuk rutinitas untuk langsung memulai sesi hari ini
        </p>
      </header>

      {startError && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-2 rounded-sm border border-danger/40 bg-surface-2 p-3 text-xs text-danger"
        >
          <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
          <span>{startError}</span>
        </div>
      )}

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
          <h2 className="text-sm font-semibold text-danger">
            Gagal Memuat Rutinitas
          </h2>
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
        <div className="space-y-3">
          <div className="rounded-md border border-border bg-surface p-6 text-center">
            <ClipboardList
              size={32}
              className="mx-auto mb-3 text-muted"
              aria-hidden="true"
            />
            <h2 className="text-base font-semibold text-text">
              Belum ada rutinitas
            </h2>
            <p className="mt-1 text-xs text-muted">
              Susun rutinitas pertamamu dulu sebelum mulai mencatat latihan.
            </p>
            <Link
              to="/routines/new"
              className="mt-6 flex h-[52px] w-full items-center justify-center gap-2 rounded-sm bg-accent font-semibold text-on-accent transition active:scale-[0.98]"
            >
              <Plus size={18} aria-hidden="true" />
              Buat rutinitas
            </Link>
          </div>

          <Link
            to="/history"
            className="flex h-12 w-full items-center justify-center gap-2 rounded-sm border border-border bg-surface-2 px-4 text-xs font-semibold text-text transition hover:border-accent active:scale-[0.98]"
          >
            <History size={16} className="text-muted" aria-hidden="true" />
            Riwayat Latihan
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <ul className="space-y-3">
            {routines.map((routine) => {
              const items = routine.routine_exercises ?? []
              const isThisStarting =
                isCreating && startingRoutineId === routine.id

              return (
                <li key={routine.id}>
                  <button
                    type="button"
                    disabled={isCreating}
                    onClick={() => handleStartSession(routine)}
                    className="flex min-h-[64px] w-full items-center justify-between gap-3 rounded-md border border-border bg-surface p-4 text-left transition hover:border-accent active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <h2 className="truncate text-base font-bold text-text">
                          {routine.name}
                        </h2>
                        <span className="shrink-0 text-xs text-muted tabular-nums">
                          {items.length} gerakan
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs text-muted">
                        {formatExercisePreview(items)}
                      </p>
                    </div>

                    <span
                      className={`flex h-12 shrink-0 items-center justify-center rounded-sm px-3 text-xs font-semibold ${
                        isThisStarting
                          ? 'border border-border bg-surface-2 text-muted'
                          : 'bg-accent text-on-accent'
                      }`}
                    >
                      {isThisStarting ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Spinner size="sm" />
                          <span>Mulai...</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5">
                          <Play size={15} aria-hidden="true" />
                          <span>Mulai</span>
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>

          {/* Secondary Actions: History & Manage Routines */}
          <div className="grid grid-cols-2 gap-2">
            <Link
              to="/history"
              className="flex h-12 items-center justify-center gap-2 rounded-sm border border-border bg-surface-2 px-3 text-xs font-semibold text-text transition hover:border-accent active:scale-[0.98]"
            >
              <History size={16} className="text-muted" aria-hidden="true" />
              <span>Riwayat</span>
            </Link>
            <Link
              to="/routines"
              className="flex h-12 items-center justify-center gap-2 rounded-sm border border-border bg-surface-2 px-3 text-xs font-semibold text-text transition hover:border-accent active:scale-[0.98]"
            >
              <Settings2 size={16} className="text-muted" aria-hidden="true" />
              <span>Rutinitas</span>
            </Link>
          </div>
        </div>
      )}

      <Fab to="/routines/new" ariaLabel="Buat rutinitas" />
    </div>
  )
}
