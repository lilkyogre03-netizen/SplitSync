import { useCallback, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Dumbbell,
  FileX2,
  RotateCw,
} from 'lucide-react'
import { Spinner } from '../../../components/ui/Spinner'
import { useAuth } from '../../auth'
import { useExercisesProgress, useLastPerformances } from '../../progress'
import { getWorkoutErrorMessage } from '../api/workoutApi'
import {
  useFinishWorkoutSession,
  useWorkoutSession,
} from '../hooks/useWorkout'
import {
  DEFAULT_REST_SECONDS,
  EXTRA_REST_SECONDS,
  getLatestSavedTimestamp,
} from '../restTime'
import { ExerciseSetCard } from './ExerciseSetCard'
import { RestTimerBar } from './RestTimerBar'

function formatSessionDate(dateString) {
  if (!dateString) return ''
  const parsed = new Date(`${dateString}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return dateString

  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parsed)
}

export function SessionPage() {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const {
    data: session,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useWorkoutSession(sessionId)

  const lastPerformances = useLastPerformances(
    session?.exercises ?? [],
    session?.id
  )

  const exercisesProgress = useExercisesProgress(session?.exercises ?? [])

  const finishMutation = useFinishWorkoutSession()

  const [lastSetSavedAt, setLastSetSavedAt] = useState(null)
  const [restTimer, setRestTimer] = useState(null)
  const [restEndedAt, setRestEndedAt] = useState(null)
  const [finishError, setFinishError] = useState(null)

  const handleSetSaved = useCallback((savedAtMs) => {
    const now = savedAtMs ?? Date.now()
    setLastSetSavedAt(now)
    setRestEndedAt(null)

    const durationMs = DEFAULT_REST_SECONDS * 1000
    setRestTimer({
      startedAt: now,
      endAt: now + durationMs,
      durationMs,
    })
  }, [])

  const handleAddRestSeconds = useCallback(() => {
    const extraMs = EXTRA_REST_SECONDS * 1000
    setRestTimer((prev) => {
      if (!prev) return null
      return {
        ...prev,
        endAt: prev.endAt + extraMs,
        durationMs: prev.durationMs + extraMs,
      }
    })
  }, [])

  const handleEndRest = useCallback((endedAtMs) => {
    setRestTimer(null)
    setRestEndedAt(
      typeof endedAtMs === 'number' && Number.isFinite(endedAtMs)
        ? endedAtMs
        : Date.now()
    )
  }, [])

  const handleFinishSession = async () => {
    if (!session?.id || finishMutation.isPending) {
      return
    }

    setFinishError(null)
    setRestTimer(null)
    setRestEndedAt(null)

    try {
      await finishMutation.mutateAsync(session.id)
      navigate(`/history/${session.id}`)
    } catch (err) {
      setFinishError(getWorkoutErrorMessage(err, 'finish'))
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-4 py-16 text-muted">
        <Spinner size="lg" />
        <p className="mt-3 text-sm">Memuat sesi latihan...</p>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="min-h-screen bg-bg px-4 pb-8 pt-6 text-text">
        <div
          role="alert"
          className="rounded-md border border-danger/40 bg-surface-2 p-5 text-center"
        >
          <AlertCircle
            size={28}
            className="mx-auto mb-2 text-danger"
            aria-hidden="true"
          />
          <h1 className="text-sm font-semibold text-danger">
            Gagal Memuat Sesi
          </h1>
          <p className="mt-1 text-xs text-muted">
            {getWorkoutErrorMessage(error, 'fetch')}
          </p>
          <div className="mt-4 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-sm border border-border bg-surface px-4 text-xs font-semibold text-text transition hover:border-accent active:scale-95 disabled:opacity-50"
            >
              <RotateCw
                size={15}
                className={isFetching ? 'animate-spin' : ''}
                aria-hidden="true"
              />
              Coba Lagi
            </button>
            <Link
              to="/workout/start"
              className="flex h-12 w-full items-center justify-center rounded-sm bg-accent text-xs font-semibold text-on-accent transition active:scale-[0.98]"
            >
              Kembali ke Pilih Rutinitas
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-bg px-4 pb-8 pt-6 text-text">
        <div className="rounded-md border border-border bg-surface p-6 text-center">
          <FileX2
            size={32}
            className="mx-auto mb-3 text-muted"
            aria-hidden="true"
          />
          <h1 className="text-base font-bold text-text">
            Sesi tidak ditemukan
          </h1>
          <p className="mt-1 text-xs text-muted">
            Sesi latihan ini tidak tersedia atau bukan milik akunmu.
          </p>
          <Link
            to="/workout/start"
            className="mt-6 flex h-[52px] w-full items-center justify-center rounded-sm bg-accent text-sm font-semibold text-on-accent transition active:scale-[0.98]"
          >
            Kembali ke Pilih Rutinitas
          </Link>
        </div>
      </div>
    )
  }

  const exercises = session.exercises ?? []
  const allLogs = session.workout_logs ?? []
  const previousSetSavedAt = getLatestSavedTimestamp(allLogs, lastSetSavedAt)

  return (
    <div
      className={`min-h-screen bg-bg px-4 pt-6 text-text ${
        restTimer ? 'pb-28' : 'pb-8'
      }`}
    >
      {/* Header */}
      <header className="mb-6 flex items-center gap-3">
        <Link
          to="/workout/start"
          aria-label="Kembali ke pilih rutinitas"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm border border-border bg-surface text-muted transition hover:border-accent hover:text-text active:scale-95"
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-bold tracking-tight text-text">
            {session.split_type}
          </h1>
          <p className="mt-0.5 truncate text-xs text-muted tabular-nums">
            {formatSessionDate(session.session_date)} · {allLogs.length} set
            tercatat
          </p>
        </div>
      </header>

      {/* Exercises List */}
      {exercises.length === 0 ? (
        <div className="rounded-md border border-border bg-surface p-6 text-center">
          <Dumbbell
            size={32}
            className="mx-auto mb-3 text-muted"
            aria-hidden="true"
          />
          <h2 className="text-base font-semibold text-text">
            Belum ada gerakan pada sesi ini
          </h2>
          <p className="mt-1 text-xs text-muted">
            Tambahkan gerakan ke rutinitas terlebih dahulu sebelum mencatat set.
          </p>
          <Link
            to="/routines"
            className="mt-6 flex h-12 w-full items-center justify-center rounded-sm border border-border bg-surface-2 text-xs font-semibold text-text transition hover:border-accent active:scale-[0.98]"
          >
            Kelola Rutinitas
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {exercises.map((exercise, index) => {
            const exerciseLogs = allLogs.filter(
              (log) => log.exercise_id === exercise.exercise_id
            )

            return (
              <ExerciseSetCard
                key={exercise.id}
                index={index}
                sessionId={session.id}
                userId={user?.id}
                exercise={exercise}
                logs={exerciseLogs}
                lastPerformanceQuery={lastPerformances[exercise.exercise_id]}
                exerciseProgressQuery={exercisesProgress[exercise.exercise_id]}
                previousSetSavedAt={previousSetSavedAt}
                restEndedAt={restEndedAt}
                onSetSaved={handleSetSaved}
              />
            )
          })}
        </div>
      )}

      {/* Finish Session Section */}
      <div className="mt-6 space-y-3 border-t border-border pt-5">
        {finishError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-sm border border-danger/40 bg-surface-2 p-3 text-xs text-danger"
          >
            <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
            <span>{finishError}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleFinishSession}
          disabled={finishMutation.isPending}
          className="flex h-[52px] w-full items-center justify-center gap-2 rounded-sm border border-accent bg-surface px-4 text-sm font-semibold text-accent-ink transition hover:bg-accent hover:text-on-accent active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>
            {finishMutation.isPending
              ? 'Menyelesaikan...'
              : 'Selesaikan sesi'}
          </span>
        </button>
      </div>

      <RestTimerBar
        timer={restTimer}
        onAddSeconds={handleAddRestSeconds}
        onSkip={handleEndRest}
        onComplete={handleEndRest}
      />
    </div>
  )
}
