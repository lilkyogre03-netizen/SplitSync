import { useMemo } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Dumbbell,
  FileX2,
  RotateCw,
} from 'lucide-react'
import { Spinner } from '../../../components/ui/Spinner'
import {
  buildExerciseProgressChartData,
  ExerciseProgressChart,
  summarizeExerciseProgress,
  useExerciseProgress,
} from '../../progress'
import { getExerciseErrorMessage } from '../api/exercisesApi'
import { useExercise } from '../hooks/useExercises'
import { getMuscleGroupLabel } from '../muscleGroups'

export function ExerciseDetailPage() {
  const { id } = useParams()
  const location = useLocation()
  const backHref =
    typeof location.state?.from === 'string' && location.state.from.startsWith('/')
      ? location.state.from
      : '/workout/start?tab=gerakan'

  const exerciseQuery = useExercise(id)
  const progressQuery = useExerciseProgress(id)

  const progressRows = progressQuery.data
  const chartData = useMemo(
    () => buildExerciseProgressChartData(progressRows ?? []),
    [progressRows]
  )
  const summary = useMemo(
    () => summarizeExerciseProgress(progressRows ?? []),
    [progressRows]
  )

  const isLoading = exerciseQuery.isLoading || progressQuery.isLoading
  const isError = exerciseQuery.isError || progressQuery.isError
  const isFetching = exerciseQuery.isFetching || progressQuery.isFetching
  const activeError = exerciseQuery.error || progressQuery.error

  const handleRetry = () => {
    void exerciseQuery.refetch()
    void progressQuery.refetch()
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-4 py-16 text-muted">
        <Spinner size="lg" />
        <p className="mt-3 text-sm">Memuat progres gerakan...</p>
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
            Gagal Memuat Progres Gerakan
          </h1>
          <p className="mt-1 text-xs text-muted">
            {getExerciseErrorMessage(activeError, 'fetch')}
          </p>
          <div className="mt-4 flex flex-col gap-2">
            <button
              type="button"
              onClick={handleRetry}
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
              Kembali
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const exercise = exerciseQuery.data

  if (!exercise) {
    return (
      <div className="min-h-screen bg-bg px-4 pb-8 pt-6 text-text">
        <div className="rounded-md border border-border bg-surface p-6 text-center">
          <FileX2
            size={32}
            className="mx-auto mb-3 text-muted"
            aria-hidden="true"
          />
          <h1 className="text-base font-bold text-text">
            Gerakan tidak ditemukan
          </h1>
          <p className="mt-1 text-xs text-muted">
            Data gerakan ini tidak tersedia atau sudah dihapus dari katalog.
          </p>
          <Link
            to={backHref}
            className="mt-6 flex h-[52px] w-full items-center justify-center rounded-sm bg-accent text-sm font-semibold text-on-accent transition active:scale-[0.98]"
          >
            Kembali ke Katalog Gerakan
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-bg px-4 pb-8 pt-6 text-text">
      {/* Header */}
      <header className="mb-5 flex items-start gap-3">
        <Link
          to={backHref}
          aria-label="Kembali"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm border border-border bg-surface text-muted transition hover:border-accent hover:text-text active:scale-95"
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <div className="min-w-0 flex-1 pt-0.5">
          <h1 className="break-words text-xl font-bold leading-snug tracking-tight text-text">
            {exercise.name}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            {exercise.muscle_group && (
              <span className="rounded-sm border border-border bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-accent-ink">
                {getMuscleGroupLabel(exercise.muscle_group)}
              </span>
            )}
          </div>
          {exercise.description && (
            <p className="mt-2 text-xs leading-relaxed text-muted">
              {exercise.description}
            </p>
          )}
        </div>
      </header>

      {/* Summary Strip */}
      <section
        aria-label="Ringkasan progres gerakan"
        className="mb-5 grid grid-cols-3 divide-x divide-border rounded-md border border-border bg-surface py-3 text-center"
      >
        <div className="px-2">
          <p className="text-[11px] font-medium text-muted">Jumlah Sesi</p>
          <p className="mt-1 text-sm font-bold text-text tabular-nums">
            {summary.sessionCount}
          </p>
        </div>
        <div className="px-2">
          <p className="text-[11px] font-medium text-muted">Beban Tertinggi</p>
          <p className="mt-1 text-sm font-bold text-text tabular-nums">
            {summary.maxWeightLabel}
          </p>
        </div>
        <div className="px-2">
          <p className="text-[11px] font-medium text-muted">e1RM Tertinggi</p>
          <p className="mt-1 text-sm font-bold text-text tabular-nums">
            {summary.maxE1rmLabel}
          </p>
        </div>
      </section>

      {/* Progress Chart or Empty State */}
      {chartData.length === 0 ? (
        <div className="rounded-md border border-border bg-surface p-6 text-center">
          <Dumbbell
            size={32}
            className="mx-auto mb-3 text-muted"
            aria-hidden="true"
          />
          <h2 className="text-base font-semibold text-text">
            Belum ada riwayat untuk gerakan ini
          </h2>
          <p className="mt-1 text-xs text-muted">
            Catat set gerakan ini pada sesi latihan untuk melihat grafik progres
            beban dan estimasi 1RM.
          </p>
        </div>
      ) : (
        <section
          aria-label="Grafik progres beban dan estimasi 1RM"
          className="space-y-3 rounded-md border border-border bg-surface p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-text">Grafik Progres</h2>
            {chartData.length === 1 && (
              <span className="text-[11px] text-muted">1 sesi tercatat</span>
            )}
          </div>

          <ExerciseProgressChart data={chartData} />
        </section>
      )}
    </div>
  )
}

