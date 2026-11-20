import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  Camera,
  ChevronLeft,
  ChevronRight,
  ImageOff,
  Plus,
  RotateCw,
  Target,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react'
import { Spinner } from '../../../components/ui/Spinner'
import { todayJakarta } from '../../../lib/date'
import { remaining, sumMeals } from '../../../lib/nutrition'
import { useAuth } from '../../auth'
import { getMealListErrorMessage } from '../api/nutritionApi'
import {
  useDeleteMealLog,
  useMealsByDate,
  useRemainingScansCache,
} from '../hooks/useMeals'

const JAKARTA_TIME_FORMATTER = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

function shiftIsoDate(dateString, deltaDays) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return todayJakarta()
  }

  const [year, month, day] = dateString.split('-').map(Number)
  const utcDate = new Date(Date.UTC(year, month - 1, day + deltaDays))

  const nextYear = utcDate.getUTCFullYear()
  const nextMonth = String(utcDate.getUTCMonth() + 1).padStart(2, '0')
  const nextDay = String(utcDate.getUTCDate()).padStart(2, '0')

  return `${nextYear}-${nextMonth}-${nextDay}`
}

function formatLoggedTimeJakarta(isoTimestamp) {
  if (!isoTimestamp) return ''
  const parsed = new Date(isoTimestamp)
  if (Number.isNaN(parsed.getTime())) return ''
  return JAKARTA_TIME_FORMATTER.format(parsed)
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

function MacroProgressBar({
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
          <div className="h-2.5 w-full overflow-hidden rounded-sm bg-accent-dim">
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

function MealThumbnail({ photoUrl, hasPhotoPath, description }) {
  const [imgFailed, setImgFailed] = useState(false)

  return (
    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-sm border border-border bg-surface-2 text-muted">
      {photoUrl && !imgFailed ? (
        <img
          src={photoUrl}
          alt={description || 'Foto makanan'}
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : hasPhotoPath ? (
        <ImageOff size={20} aria-hidden="true" />
      ) : (
        <UtensilsCrossed size={20} aria-hidden="true" />
      )}
    </div>
  )
}

export function NutritionPage() {
  const { user, profile } = useAuth()
  const todayStr = todayJakarta()

  const [selectedDate, setSelectedDate] = useState(todayStr)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [deleteError, setDeleteError] = useState(null)

  const {
    data: meals = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useMealsByDate(user?.id, selectedDate)

  const { data: remainingScans } = useRemainingScansCache(user?.id)
  const deleteMutation = useDeleteMealLog()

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

  const isNextDisabled = selectedDate >= todayStr

  const handleShiftDate = (deltaDays) => {
    const nextDate = shiftIsoDate(selectedDate, deltaDays)
    const clamped = nextDate > todayStr ? todayStr : nextDate
    setSelectedDate(clamped)
    setConfirmDeleteId(null)
    setDeleteError(null)
  }

  const handleDateInputChange = (event) => {
    const nextValue = event.target.value
    if (!nextValue) return
    setSelectedDate(nextValue > todayStr ? todayStr : nextValue)
    setConfirmDeleteId(null)
    setDeleteError(null)
  }

  const handleConfirmDelete = async (meal) => {
    if (deleteMutation.isPending) return
    setDeleteError(null)

    try {
      await deleteMutation.mutateAsync({
        id: meal.id,
        photoPath: meal.photo_path,
      })
      setConfirmDeleteId(null)
    } catch (err) {
      setDeleteError(getMealListErrorMessage(err, 'delete'))
    }
  }

  return (
    <div className="min-h-screen bg-bg px-4 pb-8 pt-6 text-text">
      {/* Header */}
      <header className="mb-4">
        <h1 className="text-xl font-bold tracking-tight text-text">Makanan</h1>
      </header>

      {/* Date Picker */}
      <section
        aria-label="Pilih tanggal makanan"
        className="mb-4 flex items-center gap-2 rounded-md border border-border bg-surface p-2"
      >
        <button
          type="button"
          onClick={() => handleShiftDate(-1)}
          aria-label="Hari sebelumnya"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm border border-border bg-surface-2 text-text transition hover:border-accent active:scale-95"
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </button>

        <input
          type="date"
          aria-label="Tanggal catatan makanan"
          max={todayStr}
          value={selectedDate}
          onChange={handleDateInputChange}
          className="h-12 min-w-0 flex-1 rounded-sm border border-border bg-surface-2 px-3 text-center text-sm font-semibold text-text tabular-nums focus:border-accent focus:outline-none"
        />

        <button
          type="button"
          disabled={isNextDisabled}
          onClick={() => handleShiftDate(1)}
          aria-label="Hari berikutnya"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm border border-border bg-surface-2 text-text transition hover:border-accent active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </section>

      {/* Primary Action Buttons */}
      <div className="mb-3 grid grid-cols-2 gap-2.5">
        <Link
          to="/nutrition/scan"
          className="flex h-[52px] items-center justify-center gap-2 rounded-sm bg-accent px-3 text-xs font-semibold text-on-accent transition active:scale-[0.98]"
        >
          <Camera size={16} aria-hidden="true" />
          <span>Scan foto</span>
        </Link>

        <Link
          to="/nutrition/new"
          className="flex h-[52px] items-center justify-center gap-2 rounded-sm border border-border bg-surface px-3 text-xs font-semibold text-text transition hover:border-accent active:scale-[0.98]"
        >
          <Plus size={16} aria-hidden="true" />
          <span>Catat manual</span>
        </Link>
      </div>

      {/* Cached Remaining Scans (shown only if available from recent analysis) */}
      {typeof remainingScans === 'number' && (
        <p
          className={`mb-4 text-xs font-medium tabular-nums ${
            remainingScans <= 0 ? 'text-danger' : 'text-muted'
          }`}
        >
          Sisa scan AI hari ini: {remainingScans}
        </p>
      )}

      {/* Daily Progress Summary Card */}
      <section
        aria-label="Ringkasan kalori dan protein harian"
        className="mb-5 space-y-4 rounded-md border border-border bg-surface p-4"
      >
        <MacroProgressBar
          label="Kalori"
          unit="kkal"
          consumed={totals.calories}
          target={calorieTarget}
          barColorClass={isCalorieOver ? 'bg-danger' : 'bg-accent'}
          statusTextClass={isCalorieOver ? 'text-danger' : 'text-muted'}
          statusLabel={calorieStatusLabel}
        />

        <MacroProgressBar
          label="Protein"
          unit="g"
          consumed={totals.protein_g}
          target={proteinTarget}
          barColorClass={isProteinReached ? 'bg-success' : 'bg-accent'}
          statusTextClass={isProteinReached ? 'text-success' : 'text-muted'}
          statusLabel={proteinStatusLabel}
        />

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border pt-3 text-xs text-muted tabular-nums">
          <span>Karbo {formatNumberId(totals.carbs_g)} g</span>
          <span>Lemak {formatNumberId(totals.fat_g)} g</span>
        </div>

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
      </section>

      {/* Delete Error Alert */}
      {deleteError && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-2 rounded-sm border border-danger/40 bg-surface-2 p-3 text-xs text-danger"
        >
          <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
          <span>{deleteError}</span>
        </div>
      )}

      {/* Meals List Section */}
      <section aria-label="Daftar makanan">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-text">Catatan Makanan</h2>
          {!isLoading && !isError && meals.length > 0 && (
            <span className="text-xs text-muted tabular-nums">
              {meals.length} entri
            </span>
          )}
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted">
            <Spinner size="lg" />
            <p className="mt-3 text-sm">Memuat catatan makanan...</p>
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
            <h3 className="text-sm font-semibold text-danger">
              Gagal Memuat Catatan Makanan
            </h3>
            <p className="mt-1 text-xs text-muted">
              {getMealListErrorMessage(error, 'fetch')}
            </p>
            <button
              type="button"
              onClick={() => void refetch()}
              disabled={isFetching}
              className="mt-4 inline-flex h-12 items-center justify-center gap-2 rounded-sm border border-border bg-surface px-4 text-xs font-semibold text-text transition hover:border-accent active:scale-95 disabled:opacity-50"
            >
              <RotateCw
                size={15}
                className={isFetching ? 'animate-spin' : ''}
                aria-hidden="true"
              />
              <span>Coba lagi</span>
            </button>
          </div>
        ) : meals.length === 0 ? (
          <div className="rounded-md border border-border bg-surface p-6 text-center">
            <UtensilsCrossed
              size={28}
              className="mx-auto mb-2.5 text-muted"
              aria-hidden="true"
            />
            <h3 className="text-sm font-semibold text-text">
              Belum ada catatan makanan
            </h3>
            <p className="mt-1 text-xs text-muted">
              Scan foto makanan atau catat manual untuk tanggal ini.
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {meals.map((meal) => {
              const isConfirming = confirmDeleteId === meal.id
              const isDeletingThis =
                deleteMutation.isPending &&
                deleteMutation.variables?.id === meal.id
              const timeLabel = formatLoggedTimeJakarta(meal.logged_at)

              return (
                <li
                  key={meal.id}
                  className="rounded-md border border-border bg-surface p-3.5"
                >
                  <div className="flex items-start gap-3">
                    <MealThumbnail
                      key={meal.photo_url || 'none'}
                      photoUrl={meal.photo_url}
                      hasPhotoPath={Boolean(meal.photo_path)}
                      description={meal.description}
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {timeLabel && (
                          <span className="text-[11px] font-medium text-muted tabular-nums">
                            {timeLabel} WIB
                          </span>
                        )}
                        {meal.edited_by_user && (
                          <span className="rounded-sm border border-accent/60 bg-accent/15 px-1.5 py-0.5 text-[10px] font-semibold text-accent-ink">
                            Diedit
                          </span>
                        )}
                      </div>

                      <p className="mt-0.5 break-words text-sm font-semibold leading-snug text-text">
                        {meal.description || 'Catatan makanan'}
                      </p>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums">
                        <span className="font-bold text-text">
                          {formatNumberId(meal.est_calories ?? 0)} kkal
                        </span>
                        <span className="text-muted">
                          Protein {formatNumberId(meal.est_protein_g ?? 0)} g
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={deleteMutation.isPending}
                      onClick={() => {
                        setDeleteError(null)
                        setConfirmDeleteId(isConfirming ? null : meal.id)
                      }}
                      aria-label={`Hapus catatan ${meal.description || 'makanan'}`}
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm border border-border bg-surface-2 text-muted transition hover:border-danger hover:text-danger active:scale-95 disabled:opacity-50"
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>

                  {isConfirming && (
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3">
                      <span className="text-xs font-medium text-danger">
                        Hapus catatan ini?
                      </span>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          disabled={isDeletingThis}
                          onClick={() => setConfirmDeleteId(null)}
                          className="h-12 rounded-sm border border-border bg-surface-2 px-3.5 text-xs font-semibold text-text transition hover:border-accent disabled:opacity-50"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          disabled={isDeletingThis}
                          onClick={() => handleConfirmDelete(meal)}
                          className="inline-flex h-12 items-center justify-center gap-1.5 rounded-sm border border-danger bg-danger/15 px-3.5 text-xs font-semibold text-danger transition hover:bg-danger/25 disabled:opacity-50"
                        >
                          {isDeletingThis && <Spinner size="sm" />}
                          <span>Hapus</span>
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
