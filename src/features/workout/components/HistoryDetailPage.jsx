import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Dumbbell,
  FileX2,
  Play,
  RotateCw,
  Trash2,
} from 'lucide-react'
import { Spinner } from '../../../components/ui/Spinner'
import { getMuscleGroupLabel } from '../../exercises'
import { getWorkoutErrorMessage } from '../api/workoutApi'
import { useDeleteWorkoutSession, useWorkoutSession } from '../hooks/useWorkout'
import {
  calculateSessionDurationSeconds,
  calculateTotalVolume,
  formatSessionDuration,
  groupLogsByExercise,
} from '../stats'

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

export function HistoryDetailPage() {
  const { sessionId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const backHref =
    typeof location.state?.from === 'string' && location.state.from.startsWith('/')
      ? location.state.from
      : '/workout/start?tab=riwayat'

  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false)
  const [deleteError, setDeleteError] = useState(null)

  const {
    data: session,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useWorkoutSession(sessionId)

  const deleteSessionMutation = useDeleteWorkoutSession()

  const handleConfirmDelete = async () => {
    if (!session?.id || deleteSessionMutation.isPending) return
    setDeleteError(null)

    try {
      await deleteSessionMutation.mutateAsync(session.id)
      navigate(backHref, { replace: true })
    } catch (err) {
      setDeleteError(getWorkoutErrorMessage(err, 'delete_session'))
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-4 py-16 text-muted">
        <Spinner size="lg" />
        <p className="mt-3 text-sm">Memuat detail sesi...</p>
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
            Gagal Memuat Detail Sesi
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
              to={backHref}
              className="flex h-12 w-full items-center justify-center rounded-sm bg-accent text-xs font-semibold text-on-accent transition active:scale-[0.98]"
            >
              Kembali ke Riwayat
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
            to={backHref}
            className="mt-6 flex h-[52px] w-full items-center justify-center rounded-sm bg-accent text-sm font-semibold text-on-accent transition active:scale-[0.98]"
          >
            Kembali ke Riwayat
          </Link>
        </div>
      </div>
    )
  }

  const allLogs = session.workout_logs ?? []
  const isFinished = Boolean(session.finished_at)
  const durationSec = calculateSessionDurationSeconds(
    session.started_at,
    session.finished_at
  )
  const durationLabel = formatSessionDuration(durationSec)
  const totalVolume = calculateTotalVolume(allLogs)
  const exerciseGroups = groupLogsByExercise(allLogs, session.exercises)

  return (
    <div className="min-h-screen bg-bg px-4 pb-8 pt-6 text-text">
      {/* Header */}
      <header className="mb-5 flex items-center gap-3">
        <Link
          to={backHref}
          aria-label="Kembali ke riwayat latihan"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm border border-border bg-surface text-muted transition hover:border-accent hover:text-text active:scale-95"
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-xl font-bold tracking-tight text-text">
              {session.split_type}
            </h1>
            {!isFinished && (
              <span className="shrink-0 rounded-sm border border-accent bg-accent/10 px-2 py-0.5 text-[11px] font-semibold text-accent-ink">
                Belum selesai
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-xs text-muted">
            {formatSessionDate(session.session_date)}
          </p>
        </div>
      </header>

      {/* Summary Stats */}
      <section
        aria-label="Ringkasan sesi"
        className="mb-5 grid grid-cols-3 divide-x divide-border rounded-md border border-border bg-surface py-3 text-center"
      >
        <div className="px-2">
          <p className="text-[11px] font-medium text-muted">Durasi</p>
          <p className="mt-1 text-sm font-bold text-text tabular-nums">
            {isFinished ? durationLabel : 'Belum selesai'}
          </p>
        </div>
        <div className="px-2">
          <p className="text-[11px] font-medium text-muted">Total Set</p>
          <p className="mt-1 text-sm font-bold text-text tabular-nums">
            {allLogs.length}
          </p>
        </div>
        <div className="px-2">
          <p className="text-[11px] font-medium text-muted">Volume</p>
          <p className="mt-1 text-sm font-bold text-text tabular-nums">
            {totalVolume} kg
          </p>
        </div>
      </section>

      {!isFinished && (
        <div className="mb-5">
          <Link
            to={`/workout/${session.id}`}
            className="flex h-[52px] w-full items-center justify-center gap-2 rounded-sm bg-accent text-sm font-semibold text-on-accent transition active:scale-[0.98]"
          >
            <Play size={16} aria-hidden="true" />
            <span>Lanjutkan sesi</span>
          </Link>
        </div>
      )}

      {/* Sets Grouped per Exercise */}
      {exerciseGroups.length === 0 ? (
        <div className="rounded-md border border-border bg-surface p-6 text-center">
          <Dumbbell
            size={32}
            className="mx-auto mb-3 text-muted"
            aria-hidden="true"
          />
          <h2 className="text-base font-semibold text-text">
            Belum ada set tercatat
          </h2>
          <p className="mt-1 text-xs text-muted">
            Sesi ini belum memiliki catatan set gerakan.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {exerciseGroups.map((group, index) => (
            <section
              key={group.exercise_id}
              className="space-y-3 rounded-md border border-border bg-surface p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 flex-1 items-start gap-2">
                  <span className="mt-0.5 text-sm font-bold text-muted tabular-nums">
                    {index + 1}.
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="break-words text-sm font-bold leading-snug text-text">
                      {group.exercise_name}
                    </h2>
                    {group.muscle_group && (
                      <span className="mt-0.5 inline-block text-xs text-accent-ink">
                        {getMuscleGroupLabel(group.muscle_group)}
                      </span>
                    )}
                  </div>
                </div>

                <span className="shrink-0 rounded-sm border border-border bg-surface-2 px-2 py-1 text-xs font-semibold text-text tabular-nums">
                  {group.total_volume} kg
                </span>
              </div>

              <ol className="divide-y divide-border rounded-sm border border-border bg-surface-2">
                {group.sets.map((setItem) => (
                  <li
                    key={setItem.id}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 text-sm"
                  >
                    <div className="min-w-0">
                      <span className="block text-xs font-semibold uppercase tracking-wider text-muted tabular-nums">
                        Set {setItem.set_number}
                      </span>
                      {setItem.rest_seconds !== null &&
                        setItem.rest_seconds !== undefined && (
                          <span className="block text-[11px] text-muted tabular-nums">
                            Istirahat {setItem.rest_seconds} dtk
                          </span>
                        )}
                    </div>
                    <span className="font-bold text-text tabular-nums">
                      {setItem.weight_kg} kg × {setItem.reps} reps
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}

      {/* Delete Session Section */}
      <div className="mt-6 space-y-3 border-t border-border pt-5">
        {deleteError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-sm border border-danger/40 bg-surface-2 p-3 text-xs text-danger"
          >
            <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
            <span>{deleteError}</span>
          </div>
        )}

        {isConfirmingDelete ? (
          <div className="space-y-3 rounded-md border border-danger/40 bg-surface p-4">
            <p className="text-xs font-medium leading-relaxed text-danger">
              {allLogs.length > 0
                ? `Hapus sesi ini? Semua ${allLogs.length} set pada sesi ini akan ikut terhapus dan tidak dapat dikembalikan.`
                : 'Hapus sesi latihan kosong ini?'}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={deleteSessionMutation.isPending}
                onClick={() => {
                  setIsConfirmingDelete(false)
                  setDeleteError(null)
                }}
                className="h-12 rounded-sm border border-border bg-surface-2 px-3 text-xs font-semibold text-text transition hover:border-accent disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleteSessionMutation.isPending}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex h-12 items-center justify-center gap-1.5 rounded-sm border border-danger bg-danger/15 px-3 text-xs font-semibold text-danger transition hover:bg-danger/25 disabled:opacity-50"
              >
                {deleteSessionMutation.isPending && <Spinner size="sm" />}
                <span>
                  {deleteSessionMutation.isPending ? 'Menghapus...' : 'Hapus'}
                </span>
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setDeleteError(null)
              setIsConfirmingDelete(true)
            }}
            className="flex h-[52px] w-full items-center justify-center gap-2 rounded-sm border border-danger/40 bg-surface px-4 text-sm font-semibold text-danger transition hover:border-danger hover:bg-danger/10 active:scale-[0.98]"
          >
            <Trash2 size={16} aria-hidden="true" />
            <span>Hapus sesi</span>
          </button>
        )}
      </div>
    </div>
  )
}

