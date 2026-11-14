import { useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  ChevronRight,
  Clock,
  History,
  Play,
  Plus,
  RotateCw,
} from 'lucide-react'
import { Pagination } from '../../../components/ui/Pagination'
import { Spinner } from '../../../components/ui/Spinner'
import {
  DEFAULT_PAGE_SIZE,
  getPaginationMeta,
  parsePositivePage,
} from '../../../lib/pagination'
import { useAuth } from '../../auth'
import { getWorkoutErrorMessage } from '../api/workoutApi'
import { useWorkoutHistoryPage } from '../hooks/useWorkout'
import {
  calculateSessionDurationSeconds,
  calculateTotalVolume,
  formatSessionDuration,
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

export function HistoryPage() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedPage = parsePositivePage(searchParams.get('page'), 1)

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
    isPlaceholderData,
  } = useWorkoutHistoryPage(user?.id, requestedPage, DEFAULT_PAGE_SIZE)

  const sessions = data?.items ?? []
  const totalCount = data?.totalCount ?? 0

  const paginationMeta = getPaginationMeta({
    page: requestedPage,
    pageSize: DEFAULT_PAGE_SIZE,
    totalItems: totalCount,
  })

  useEffect(() => {
    if (
      !isLoading &&
      !isError &&
      data &&
      requestedPage > paginationMeta.totalPages
    ) {
      const nextParams = new URLSearchParams(searchParams)
      if (paginationMeta.totalPages <= 1) {
        nextParams.delete('page')
      } else {
        nextParams.set('page', String(paginationMeta.totalPages))
      }
      setSearchParams(nextParams, { replace: true })
    }
  }, [
    isLoading,
    isError,
    data,
    requestedPage,
    paginationMeta.totalPages,
    searchParams,
    setSearchParams,
  ])

  const handlePageChange = (nextPage) => {
    const clampedPage = Math.max(
      1,
      Math.min(nextPage, paginationMeta.totalPages)
    )
    const nextParams = new URLSearchParams(searchParams)
    if (clampedPage <= 1) {
      nextParams.delete('page')
    } else {
      nextParams.set('page', String(clampedPage))
    }
    setSearchParams(nextParams)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const isPaging = isPlaceholderData && isFetching

  return (
    <div className="min-h-screen bg-bg px-4 pb-8 pt-6 text-text">
      {/* Header */}
      <header className="mb-6 flex items-center gap-3">
        <Link
          to="/workout/start"
          aria-label="Kembali ke mulai latihan"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm border border-border bg-surface text-muted transition hover:border-accent hover:text-text active:scale-95"
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold tracking-tight text-text">
            Riwayat Latihan
          </h1>
          <p className="mt-0.5 truncate text-xs text-muted">
            Daftar sesi latihan dari yang terbaru
          </p>
        </div>
      </header>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted">
          <Spinner size="lg" />
          <p className="mt-3 text-sm">Memuat riwayat latihan...</p>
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
            Gagal Memuat Riwayat
          </h2>
          <p className="mt-1 text-xs text-muted">
            {getWorkoutErrorMessage(error, 'fetch')}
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
      ) : totalCount === 0 ? (
        <div className="rounded-md border border-border bg-surface p-6 text-center">
          <History
            size={32}
            className="mx-auto mb-3 text-muted"
            aria-hidden="true"
          />
          <h2 className="text-base font-semibold text-text">
            Belum ada riwayat latihan
          </h2>
          <p className="mt-1 text-xs text-muted">
            Mulai sesi latihan pertamamu untuk melihat catatan progres di sini.
          </p>
          <Link
            to="/workout/start"
            className="mt-6 flex h-[52px] w-full items-center justify-center gap-2 rounded-sm bg-accent font-semibold text-on-accent transition active:scale-[0.98]"
          >
            <Plus size={18} aria-hidden="true" />
            Mulai latihan
          </Link>
        </div>
      ) : (
        <div>
          <ul
            className={`space-y-3 transition-opacity ${
              isPaging ? 'opacity-60' : 'opacity-100'
            }`}
          >
          {sessions.map((item) => {
            const logs = item.workout_logs ?? []
            const setCount = logs.length
            const isFinished = Boolean(item.finished_at)
            const durationSec = calculateSessionDurationSeconds(
              item.started_at,
              item.finished_at
            )
            const durationLabel = formatSessionDuration(durationSec)
            const totalVolume = calculateTotalVolume(logs)

            if (!isFinished) {
              return (
                <li
                  key={item.id}
                  className="space-y-3 rounded-md border border-accent/60 bg-surface p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate text-base font-bold text-text">
                        {item.split_type}
                      </h2>
                      <p className="mt-0.5 text-xs text-muted tabular-nums">
                        {formatSessionDate(item.session_date)} · {setCount} set
                      </p>
                    </div>
                    <span className="shrink-0 rounded-sm border border-accent bg-accent/10 px-2 py-1 text-[11px] font-semibold text-accent-ink">
                      Belum selesai
                    </span>
                  </div>

                  <div className="flex gap-2 border-t border-border pt-3">
                    <Link
                      to={`/workout/${item.id}`}
                      className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-sm bg-accent px-3 text-xs font-semibold text-on-accent transition active:scale-[0.98]"
                    >
                      <Play size={14} aria-hidden="true" />
                      <span>Lanjutkan</span>
                    </Link>
                    <Link
                      to={`/history/${item.id}`}
                      className="flex h-12 min-w-[48px] items-center justify-center rounded-sm border border-border bg-surface-2 px-3.5 text-xs font-semibold text-text transition hover:border-accent active:scale-[0.98]"
                    >
                      Detail
                    </Link>
                  </div>
                </li>
              )
            }

            return (
              <li key={item.id}>
                <Link
                  to={`/history/${item.id}`}
                  className="flex min-h-[64px] w-full items-center justify-between gap-3 rounded-md border border-border bg-surface p-4 transition hover:border-accent active:scale-[0.99]"
                >
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-base font-bold text-text">
                      {item.split_type}
                    </h2>
                    <p className="mt-0.5 text-xs text-muted">
                      {formatSessionDate(item.session_date)}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted tabular-nums">
                      <span>{setCount} set</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock size={12} aria-hidden="true" />
                        {durationLabel}
                      </span>
                      <span>{totalVolume} kg</span>
                    </div>
                  </div>

                  <ChevronRight
                    size={18}
                    className="shrink-0 text-muted"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            )
          })}
          </ul>

          <Pagination
            currentPage={paginationMeta.currentPage}
            totalPages={paginationMeta.totalPages}
            totalItems={paginationMeta.totalItems}
            startItem={paginationMeta.startItem}
            endItem={paginationMeta.endItem}
            onPageChange={handlePageChange}
            isPending={isPaging}
            ariaLabel="Navigasi halaman riwayat latihan"
          />
        </div>
      )}
    </div>
  )
}

