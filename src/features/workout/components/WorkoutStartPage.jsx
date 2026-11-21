import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  ClipboardList,
  Pencil,
  Play,
  Plus,
  RotateCw,
  Settings2,
} from 'lucide-react'
import { Fab } from '../../../components/ui/Fab'
import { Spinner } from '../../../components/ui/Spinner'
import { todayJakarta } from '../../../lib/date'
import {
  findLatestActiveSession,
  formatRelativeStartedAt,
  formatRoutineExerciseSummary,
  lastDoneByRoutine,
  relativeDayLabel,
} from '../../../lib/relativeDay'
import { useAuth } from '../../auth'
import { ExerciseCatalog } from '../../exercises'
import { getRoutineErrorMessage, useRoutines } from '../../routines'
import { getWorkoutErrorMessage } from '../api/workoutApi'
import {
  useCreateWorkoutSession,
  useRecentWorkoutSessions,
} from '../hooks/useWorkout'
import { HistoryList } from './HistoryList'

const HUB_TABS = [
  { id: 'mulai', label: 'Mulai' },
  { id: 'gerakan', label: 'Gerakan' },
  { id: 'riwayat', label: 'Riwayat' },
]

const VALID_TAB_IDS = new Set(HUB_TABS.map((tab) => tab.id))

function StartWorkoutTab({ userId }) {
  const navigate = useNavigate()
  const routinesQuery = useRoutines(userId)
  const recentSessionsQuery = useRecentWorkoutSessions(userId, 100)

  const createSessionMutation = useCreateWorkoutSession()
  const isStartingRef = useRef(false)
  const [startingRoutineId, setStartingRoutineId] = useState(null)
  const [startError, setStartError] = useState(null)
  const [nowMs, setNowMs] = useState(() => Date.now())

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNowMs(Date.now())
    }, 60_000)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [])

  const routines = routinesQuery.data ?? []
  const recentSessions = useMemo(
    () => recentSessionsQuery.data ?? [],
    [recentSessionsQuery.data]
  )
  const todayStr = todayJakarta()

  const activeSession = useMemo(
    () => findLatestActiveSession(recentSessions, nowMs),
    [recentSessions, nowMs]
  )

  const lastDoneMap = useMemo(
    () => lastDoneByRoutine(recentSessions),
    [recentSessions]
  )

  const handleStartSession = async (routine) => {
    if (!userId || isStartingRef.current || createSessionMutation.isPending) {
      return
    }

    isStartingRef.current = true
    setStartError(null)
    setStartingRoutineId(routine.id)

    try {
      const session = await createSessionMutation.mutateAsync({
        userId,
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

  const handleRetryAll = () => {
    void routinesQuery.refetch()
    void recentSessionsQuery.refetch()
  }

  const isCreating = createSessionMutation.isPending

  if (routinesQuery.isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-muted">
        <Spinner size="lg" />
        <p className="mt-3 text-sm">Memuat rutinitas...</p>
      </div>
    )
  }

  if (routinesQuery.isError) {
    return (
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
          {getRoutineErrorMessage(routinesQuery.error, 'fetch')}
        </p>
        <button
          type="button"
          onClick={handleRetryAll}
          disabled={routinesQuery.isFetching}
          className="mt-4 inline-flex h-12 items-center justify-center gap-2 rounded-sm border border-border bg-surface px-4 text-xs font-semibold text-text transition hover:border-accent active:scale-95 disabled:opacity-50"
        >
          <RotateCw
            size={15}
            className={routinesQuery.isFetching ? 'animate-spin' : ''}
            aria-hidden="true"
          />
          Coba Lagi
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-4 pb-24">
      {startError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-sm border border-danger/40 bg-surface-2 p-3 text-xs text-danger"
        >
          <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
          <span>{startError}</span>
        </div>
      )}

      {recentSessionsQuery.isError && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-sm border border-border bg-surface-2 px-3 py-2 text-xs text-muted"
        >
          <span>Status sesi terakhir gagal dimuat.</span>
          <button
            type="button"
            onClick={() => void recentSessionsQuery.refetch()}
            className="shrink-0 font-semibold text-accent-ink underline underline-offset-2"
          >
            Muat ulang
          </button>
        </div>
      )}

      {/* Active Unfinished Session within Last 24h */}
      {activeSession && (
        <section
          aria-label="Lanjutkan sesi aktif"
          className="rounded-md border border-accent bg-surface p-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <span className="inline-block rounded-sm bg-accent/15 px-2 py-0.5 text-[11px] font-semibold text-accent-ink">
                Lanjutkan sesi
              </span>
              <h2 className="mt-1.5 truncate text-base font-bold text-text">
                {activeSession.split_type}
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Dimulai {formatRelativeStartedAt(activeSession.started_at, nowMs)}
              </p>
            </div>

            <Link
              to={`/workout/${activeSession.id}`}
              className="flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-sm bg-accent px-4 text-xs font-semibold text-on-accent transition active:scale-[0.98]"
            >
              <Play size={15} aria-hidden="true" />
              <span>Lanjutkan</span>
            </Link>
          </div>
        </section>
      )}

      {/* Routines List or Empty State */}
      {routines.length === 0 ? (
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
      ) : (
        <>
          <ul className="space-y-3">
            {routines.map((routine) => {
              const items = routine.routine_exercises ?? []
              const isThisStarting =
                isCreating && startingRoutineId === routine.id
              const lastDate = lastDoneMap[routine.id]
              const lastDoneLabel =
                relativeDayLabel(lastDate, todayStr) || 'Belum pernah'

              return (
                <li
                  key={routine.id}
                  className="rounded-md border border-border bg-surface p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate text-base font-bold text-text">
                        {routine.name}
                      </h2>
                      <p className="mt-0.5 text-xs text-muted">
                        Terakhir: {lastDoneLabel}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <Link
                        to={`/routines/${routine.id}/edit`}
                        aria-label={`Ubah rutinitas ${routine.name}`}
                        className="flex h-12 w-12 items-center justify-center rounded-sm border border-border bg-surface-2 text-muted transition hover:border-accent hover:text-text active:scale-95"
                      >
                        <Pencil size={16} aria-hidden="true" />
                      </Link>

                      <button
                        type="button"
                        disabled={isCreating}
                        onClick={() => handleStartSession(routine)}
                        className={`flex h-12 items-center justify-center rounded-sm px-3.5 text-xs font-semibold transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 ${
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
                      </button>
                    </div>
                  </div>

                  <p className="mt-2.5 border-t border-border pt-2.5 text-xs leading-relaxed text-muted">
                    {formatRoutineExerciseSummary(items)}
                  </p>
                </li>
              )
            })}
          </ul>

          <div className="flex justify-center pt-1">
            <Link
              to="/routines"
              className="inline-flex min-h-[48px] items-center gap-1.5 px-3 text-xs font-semibold text-muted transition hover:text-accent-ink"
            >
              <Settings2 size={15} aria-hidden="true" />
              <span>Kelola rutinitas</span>
            </Link>
          </div>
        </>
      )}
    </div>
  )
}

export function WorkoutStartPage() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()

  const rawTab = searchParams.get('tab')
  const activeTab = VALID_TAB_IDS.has(rawTab) ? rawTab : 'mulai'

  const handleSelectTab = (tabId) => {
    if (!VALID_TAB_IDS.has(tabId)) return
    setSearchParams({ tab: tabId })
  }

  return (
    <div className="min-h-screen bg-bg px-4 pb-8 pt-6 text-text">
      {/* Header */}
      <header className="mb-4">
        <h1 className="text-xl font-bold tracking-tight text-text">Latihan</h1>
      </header>

      {/* Segmented Tab Control */}
      <div
        role="tablist"
        aria-label="Bagian latihan"
        className="mb-5 grid grid-cols-3 gap-1 rounded-sm border border-border bg-surface-2 p-1"
      >
        {HUB_TABS.map((tab) => {
          const isSelected = activeTab === tab.id

          return (
            <button
              key={tab.id}
              id={`latihan-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`latihan-panel-${tab.id}`}
              onClick={() => handleSelectTab(tab.id)}
              className={`flex min-h-[48px] items-center justify-center rounded-sm px-2 text-xs font-semibold transition active:scale-95 ${
                isSelected
                  ? 'bg-accent text-on-accent'
                  : 'text-muted hover:text-text'
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Active Tab Panel Only */}
      <div
        id={`latihan-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`latihan-tab-${activeTab}`}
      >
        {activeTab === 'mulai' && <StartWorkoutTab userId={user?.id} />}
        {activeTab === 'gerakan' && <ExerciseCatalog />}
        {activeTab === 'riwayat' && <HistoryList />}
      </div>

      {(activeTab === 'mulai' || activeTab === 'gerakan') && (
        <Fab to="/routines/new" ariaLabel="Buat rutinitas" />
      )}
    </div>
  )
}
