import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ChevronRight,
  Dumbbell,
  Play,
  RotateCw,
  Scale,
  Shield,
  Target,
  UtensilsCrossed,
} from 'lucide-react'
import { Spinner } from '../../../components/ui/Spinner'
import { todayJakarta } from '../../../lib/date'
import { remaining, sumMeals } from '../../../lib/nutrition'
import {
  findLatestActiveSession,
  formatRelativeStartedAt,
  relativeDayLabel,
} from '../../../lib/relativeDay'
import { useAuth } from '../../auth'
import { getMealListErrorMessage } from '../../nutrition/api/nutritionApi'
import { useMealsByDate } from '../../nutrition/hooks/useMeals'
import { getWeightErrorMessage } from '../../weight/api/weightApi'
import { useWeightLogs } from '../../weight/hooks/useWeightLogs'
import { buildWeightTrendView } from '../../weight/weightChartData'
import { getWorkoutErrorMessage } from '../../workout/api/workoutApi'
import { useRecentWorkoutSessions } from '../../workout/hooks/useWorkout'

const STATUS_TONE_CLASSES = {
  success: 'border-success/40 bg-surface-2 text-success',
  danger: 'border-danger/40 bg-surface-2 text-danger',
  muted: 'border-border bg-surface-2 text-muted',
}

function CardErrorState({ title, message, onRetry, isRetrying }) {
  return (
    <div
      role="alert"
      className="rounded-sm border border-danger/40 bg-surface-2 p-4 text-center"
    >
      <AlertCircle
        size={22}
        className="mx-auto mb-1.5 text-danger"
        aria-hidden="true"
      />
      <p className="text-xs font-semibold text-danger">{title}</p>
      <p className="mt-1 text-xs text-muted">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        disabled={isRetrying}
        className="mt-3 inline-flex h-12 items-center justify-center gap-2 rounded-sm border border-border bg-surface px-4 text-xs font-semibold text-text transition hover:border-accent active:scale-95 disabled:opacity-50"
      >
        <RotateCw
          size={14}
          className={isRetrying ? 'animate-spin' : ''}
          aria-hidden="true"
        />
        <span>Coba lagi</span>
      </button>
    </div>
  )
}

function WorkoutSummaryCard({ userId }) {
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useRecentWorkoutSessions(userId, 100)

  const [nowMs, setNowMs] = useState(() => Date.now())

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNowMs(Date.now())
    }, 60_000)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [])

  const sessions = useMemo(() => data ?? [], [data])
  const todayStr = todayJakarta(new Date(nowMs))

  const activeSession = useMemo(
    () => findLatestActiveSession(sessions, nowMs),
    [sessions, nowMs]
  )

  const latestSession = useMemo(() => {
    if (sessions.length === 0) return null
    return sessions.find((item) => Boolean(item?.finished_at)) ?? sessions[0]
  }, [sessions])

  return (
    <section
      aria-label="Ringkasan latihan"
      className="space-y-3 rounded-md border border-border bg-surface p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Dumbbell size={18} className="text-accent-ink" aria-hidden="true" />
          <h2 className="text-sm font-bold text-text">Latihan</h2>
        </div>
        {activeSession && (
          <span className="rounded-sm border border-accent/60 bg-accent/15 px-2 py-0.5 text-[11px] font-semibold text-accent-ink">
            Sesi aktif
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2.5 py-6 text-muted">
          <Spinner size="sm" />
          <span className="text-xs">Memuat ringkasan latihan...</span>
        </div>
      ) : isError ? (
        <CardErrorState
          title="Gagal Memuat Latihan"
          message={getWorkoutErrorMessage(error, 'fetch')}
          onRetry={() => void refetch()}
          isRetrying={isFetching}
        />
      ) : sessions.length === 0 ? (
        <div className="space-y-3">
          <div className="rounded-sm border border-border bg-surface-2 p-3.5">
            <p className="text-xs leading-relaxed text-muted">
              Belum ada sesi. Mulai latihan pertamamu.
            </p>
          </div>
          <Link
            to="/workout/start"
            className="flex h-[52px] w-full items-center justify-center gap-2 rounded-sm bg-accent text-sm font-semibold text-on-accent transition active:scale-[0.98]"
          >
            <Play size={16} aria-hidden="true" />
            <span>Mulai latihan</span>
          </Link>
        </div>
      ) : activeSession ? (
        <div className="space-y-3">
          <div className="rounded-sm border border-accent bg-surface-2 p-3.5">
            <p className="text-[11px] font-semibold text-accent-ink">
              Sedang berlangsung
            </p>
            <p className="mt-1 truncate text-base font-bold text-text">
              {activeSession.split_type}
            </p>
            <p className="mt-0.5 text-xs text-muted">
              Dimulai {formatRelativeStartedAt(activeSession.started_at, nowMs)}{' '}
              · {relativeDayLabel(activeSession.session_date, todayStr)}
            </p>
          </div>

          {latestSession && latestSession.id !== activeSession.id && (
            <p className="text-xs text-muted">
              Sesi terakhir:{' '}
              <span className="font-medium text-text">
                {latestSession.split_type}
              </span>{' '}
              · {relativeDayLabel(latestSession.session_date, todayStr)}
            </p>
          )}

          <div className="space-y-2">
            <Link
              to={`/workout/${activeSession.id}`}
              className="flex h-[52px] w-full items-center justify-center gap-2 rounded-sm bg-accent text-sm font-semibold text-on-accent transition active:scale-[0.98]"
            >
              <Play size={16} aria-hidden="true" />
              <span>Lanjutkan sesi</span>
            </Link>
            <Link
              to="/workout/start"
              className="flex h-12 w-full items-center justify-center rounded-sm border border-border bg-surface-2 text-xs font-semibold text-text transition hover:border-accent active:scale-[0.98]"
            >
              Mulai latihan
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="rounded-sm border border-border bg-surface-2 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-muted">
                Sesi terakhir
              </span>
              <span className="text-[11px] font-medium text-muted">
                {relativeDayLabel(latestSession.session_date, todayStr)}
              </span>
            </div>
            <p className="mt-1 truncate text-base font-bold text-text">
              {latestSession.split_type}
            </p>
          </div>

          <Link
            to="/workout/start"
            className="flex h-[52px] w-full items-center justify-center gap-2 rounded-sm bg-accent text-sm font-semibold text-on-accent transition active:scale-[0.98]"
          >
            <Play size={16} aria-hidden="true" />
            <span>Mulai latihan</span>
          </Link>
        </div>
      )}
    </section>
  )
}

function WeightSummaryCard({ userId, profile }) {
  const {
    data: logs = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useWeightLogs(userId)

  const trendView = useMemo(
    () => buildWeightTrendView({ logs, profile }),
    [logs, profile]
  )

  const { summary, totalEntriesCount, hasCompleteTarget } = trendView
  const statusClasses =
    STATUS_TONE_CLASSES[summary.status.tone] ?? STATUS_TONE_CLASSES.muted

  return (
    <section
      aria-label="Ringkasan berat badan"
      className="space-y-3 rounded-md border border-border bg-surface p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Scale size={18} className="text-accent-ink" aria-hidden="true" />
          <h2 className="text-sm font-bold text-text">Berat Badan</h2>
        </div>

        {!isLoading && !isError && totalEntriesCount > 0 && (
          <span
            className={`rounded-sm border px-2 py-0.5 text-[11px] font-semibold ${statusClasses}`}
          >
            Status: {summary.status.label}
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2.5 py-6 text-muted">
          <Spinner size="sm" />
          <span className="text-xs">Memuat ringkasan berat...</span>
        </div>
      ) : isError ? (
        <CardErrorState
          title="Gagal Memuat Berat Badan"
          message={getWeightErrorMessage(error, 'fetch')}
          onRetry={() => void refetch()}
          isRetrying={isFetching}
        />
      ) : (
        <div className="space-y-3">
          {totalEntriesCount === 0 ? (
            <div className="space-y-3">
              <div className="rounded-sm border border-border bg-surface-2 p-3.5">
                <p className="text-xs font-semibold text-text">
                  Belum ada catatan berat
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Catat berat badan harianmu untuk memantau rata-rata 7 hari dan
                  progres target.
                </p>
              </div>
              <Link
                to="/weight"
                className="flex h-12 w-full items-center justify-between rounded-sm border border-border bg-surface-2 px-3.5 text-xs font-semibold text-text transition hover:border-accent active:scale-[0.99]"
              >
                <span>Catat berat badan</span>
                <ChevronRight
                  size={16}
                  className="shrink-0 text-muted"
                  aria-hidden="true"
                />
              </Link>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-sm border border-border bg-surface-2 p-3">
                  <p className="text-[11px] font-medium text-muted">
                    Berat terakhir
                  </p>
                  <p className="mt-1 text-lg font-bold text-text tabular-nums">
                    {summary.latestWeightLabel}
                  </p>
                </div>

                <div className="rounded-sm border border-border bg-surface-2 p-3">
                  <p className="text-[11px] font-medium text-muted">
                    Rata-rata 7 hari
                  </p>
                  <p className="mt-1 text-lg font-bold text-accent-ink tabular-nums">
                    {summary.latestAvgLabel}
                  </p>
                </div>
              </div>

              <Link
                to="/weight"
                className="flex h-12 w-full items-center justify-between rounded-sm border border-border bg-surface-2 px-3.5 text-xs font-semibold text-text transition hover:border-accent active:scale-[0.99]"
              >
                <span>Lihat tren &amp; catat berat</span>
                <ChevronRight
                  size={16}
                  className="shrink-0 text-muted"
                  aria-hidden="true"
                />
              </Link>
            </>
          )}

          {!hasCompleteTarget && (
            <Link
              to="/profile"
              className="flex min-h-[48px] w-full items-center justify-between gap-2.5 rounded-sm border border-border bg-surface-2 px-3.5 py-2.5 transition hover:border-accent active:scale-[0.99]"
            >
              <div className="flex min-w-0 items-center gap-2">
                <Target
                  size={16}
                  className="shrink-0 text-accent-ink"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-text">
                    Target berat belum diisi
                  </p>
                  <p className="truncate text-[11px] text-muted">
                    Atur berat &amp; tanggal target di Profil
                  </p>
                </div>
              </div>
              <ChevronRight
                size={16}
                className="shrink-0 text-muted"
                aria-hidden="true"
              />
            </Link>
          )}
        </div>
      )}
    </section>
  )
}

function formatNumberId(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return '0'
  return String(num).replace('.', ',')
}

function toPositiveTargetOrNull(value) {
  if (value === null || value === undefined || value === '') {
    return null
  }
  const num = Number(value)
  return Number.isFinite(num) && num > 0 ? num : null
}

function CompactProgressRow({
  label,
  unit,
  consumed,
  target,
  barColorClass,
  statusTextClass,
  statusLabel,
}) {
  const pct =
    target !== null ? Math.min(100, Math.round((consumed / target) * 100)) : 0

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="font-semibold text-text">{label}</span>
        <span className="font-bold text-text tabular-nums">
          {formatNumberId(consumed)}
          {target !== null ? ` / ${formatNumberId(target)} ${unit}` : ` ${unit}`}
        </span>
      </div>

      {target !== null && (
        <>
          <div className="h-2 w-full overflow-hidden rounded-sm bg-accent-dim">
            <div
              className={`h-full rounded-sm transition-all ${barColorClass}`}
              style={{ width: `${pct}%` }}
            />
          </div>
          {statusLabel && (
            <p className={`text-[11px] font-medium tabular-nums ${statusTextClass}`}>
              {statusLabel}
            </p>
          )}
        </>
      )}
    </div>
  )
}

function NutritionSummaryCard({ userId, profile }) {
  const todayStr = todayJakarta()
  const {
    data: meals = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useMealsByDate(userId, todayStr)

  const totals = sumMeals(meals)
  const calorieTarget = toPositiveTargetOrNull(profile?.daily_calorie_target)
  const proteinTarget = toPositiveTargetOrNull(profile?.daily_protein_target_g)

  const calorieRemaining = remaining(totals.calories, calorieTarget)
  const proteinRemaining = remaining(totals.protein_g, proteinTarget)

  const isCalorieOver = calorieRemaining?.over === true
  const isProteinReached =
    proteinRemaining !== null &&
    (proteinRemaining.over || proteinRemaining.amount === 0)

  const calorieStatusLabel = calorieRemaining
    ? isCalorieOver
      ? `Lebih ${formatNumberId(calorieRemaining.amount)} kkal`
      : `Sisa ${formatNumberId(calorieRemaining.amount)} kkal`
    : ''

  const proteinStatusLabel = proteinRemaining
    ? isProteinReached
      ? proteinRemaining.over
        ? `Target tercapai (+${formatNumberId(proteinRemaining.amount)} g)`
        : 'Target tercapai'
      : `Sisa ${formatNumberId(proteinRemaining.amount)} g`
    : ''

  return (
    <section
      aria-label="Ringkasan makanan hari ini"
      className="space-y-3 rounded-md border border-border bg-surface p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <UtensilsCrossed
            size={18}
            className="text-accent-ink"
            aria-hidden="true"
          />
          <h2 className="text-sm font-bold text-text">Makanan Hari Ini</h2>
        </div>

        {!isLoading && !isError && meals.length > 0 && (
          <span className="text-[11px] font-medium text-muted tabular-nums">
            {meals.length} catatan
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2.5 py-6 text-muted">
          <Spinner size="sm" />
          <span className="text-xs">Memuat ringkasan makanan...</span>
        </div>
      ) : isError ? (
        <CardErrorState
          title="Gagal Memuat Makanan"
          message={getMealListErrorMessage(error, 'fetch')}
          onRetry={() => void refetch()}
          isRetrying={isFetching}
        />
      ) : (
        <div className="space-y-3">
          {meals.length === 0 ? (
            <div className="space-y-3">
              <div className="rounded-sm border border-border bg-surface-2 p-3.5">
                <p className="text-xs text-muted">
                  Belum ada catatan makanan hari ini.
                </p>
              </div>
              <Link
                to="/nutrition"
                className="flex h-12 w-full items-center justify-between rounded-sm border border-border bg-surface-2 px-3.5 text-xs font-semibold text-text transition hover:border-accent active:scale-[0.99]"
              >
                <span>Catat atau scan makanan</span>
                <ChevronRight
                  size={16}
                  className="shrink-0 text-muted"
                  aria-hidden="true"
                />
              </Link>
            </div>
          ) : (
            <>
              <div className="space-y-3 rounded-sm border border-border bg-surface-2 p-3">
                <CompactProgressRow
                  label="Kalori"
                  unit="kkal"
                  consumed={totals.calories}
                  target={calorieTarget}
                  barColorClass={isCalorieOver ? 'bg-danger' : 'bg-accent'}
                  statusTextClass={isCalorieOver ? 'text-danger' : 'text-muted'}
                  statusLabel={calorieStatusLabel}
                />

                <CompactProgressRow
                  label="Protein"
                  unit="g"
                  consumed={totals.protein_g}
                  target={proteinTarget}
                  barColorClass={isProteinReached ? 'bg-success' : 'bg-accent'}
                  statusTextClass={
                    isProteinReached ? 'text-success' : 'text-muted'
                  }
                  statusLabel={proteinStatusLabel}
                />
              </div>

              <Link
                to="/nutrition"
                className="flex h-12 w-full items-center justify-between rounded-sm border border-border bg-surface-2 px-3.5 text-xs font-semibold text-text transition hover:border-accent active:scale-[0.99]"
              >
                <span>Lihat &amp; catat makanan</span>
                <ChevronRight
                  size={16}
                  className="shrink-0 text-muted"
                  aria-hidden="true"
                />
              </Link>
            </>
          )}

          {(calorieTarget === null || proteinTarget === null) && (
            <Link
              to="/profile"
              className="flex min-h-[48px] w-full items-center justify-between gap-2.5 rounded-sm border border-border bg-surface-2 px-3.5 py-2.5 transition hover:border-accent active:scale-[0.99]"
            >
              <div className="flex min-w-0 items-center gap-2">
                <Target
                  size={16}
                  className="shrink-0 text-accent-ink"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-text">
                    Target kalori atau protein belum diisi
                  </p>
                  <p className="truncate text-[11px] text-muted">
                    Atur target harian di Profil
                  </p>
                </div>
              </div>
              <ChevronRight
                size={16}
                className="shrink-0 text-muted"
                aria-hidden="true"
              />
            </Link>
          )}
        </div>
      )}
    </section>
  )
}

export function HomePage() {
  const { user, profile } = useAuth()
  const username = profile?.username?.trim()

  return (
    <div className="min-h-screen bg-bg px-4 pb-8 pt-6 text-text">
      <header className="mb-5">
        <h1 className="text-xl font-bold tracking-tight text-text">Beranda</h1>
        <p className="mt-0.5 text-xs text-muted">
          {username ? `Halo, ${username}` : 'Ringkasan hari ini'}
        </p>
      </header>

      <div className="space-y-4">
        <WorkoutSummaryCard userId={user?.id} />
        <WeightSummaryCard userId={user?.id} profile={profile} />
        <NutritionSummaryCard userId={user?.id} profile={profile} />

        {profile?.role === 'admin' && (
          <Link
            to="/admin/exercises"
            className="flex h-12 w-full items-center justify-between rounded-sm border border-accent bg-accent/10 px-4 text-xs font-semibold text-accent-ink transition hover:bg-accent/20 active:scale-[0.99]"
          >
            <span className="inline-flex items-center gap-2">
              <Shield size={16} aria-hidden="true" />
              <span>Kelola Gerakan (Admin)</span>
            </span>
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  )
}
