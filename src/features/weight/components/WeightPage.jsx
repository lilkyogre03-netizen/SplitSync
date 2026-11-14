import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  AlertCircle,
  ChevronRight,
  Pencil,
  RotateCw,
  Scale,
  Target,
  Trash2,
  X,
} from 'lucide-react'
import { Pagination } from '../../../components/ui/Pagination'
import { Spinner } from '../../../components/ui/Spinner'
import { todayJakarta } from '../../../lib/date'
import { DEFAULT_PAGE_SIZE, paginateItems } from '../../../lib/pagination'
import { weightLogSchema } from '../../../schemas/weight'
import { useAuth } from '../../auth'
import { formatWeightId } from '../../progress'
import { getWeightErrorMessage } from '../api/weightApi'
import {
  useDeleteWeightLog,
  useUpsertWeightLog,
  useWeightLogs,
} from '../hooks/useWeightLogs'
import { buildWeightTrendView } from '../weightChartData'
import { WeightTrendChart } from './WeightTrendChart'

const RANGE_OPTIONS = [
  { value: '30d', label: '30 hari' },
  { value: '90d', label: '90 hari' },
  { value: 'all', label: 'Semua' },
]

function formatLoggedDateId(dateString) {
  if (!dateString) return ''
  const parsed = new Date(`${dateString}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return String(dateString)

  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parsed)
}

function getStatusColorClasses(tone) {
  if (tone === 'success') {
    return 'border-success/40 bg-surface-2 text-success'
  }
  if (tone === 'danger') {
    return 'border-danger/40 bg-surface-2 text-danger'
  }
  return 'border-border bg-surface-2 text-muted'
}

export function WeightPage() {
  const { user, profile } = useAuth()
  const todayStr = todayJakarta()

  const {
    data: logs = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useWeightLogs(user?.id)

  const upsertMutation = useUpsertWeightLog()
  const deleteMutation = useDeleteWeightLog()

  const [selectedRange, setSelectedRange] = useState('30d')
  const [currentPage, setCurrentPage] = useState(1)
  const [editingEntry, setEditingEntry] = useState(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [formError, setFormError] = useState(null)
  const [deleteError, setDeleteError] = useState(null)

  const trendView = useMemo(
    () =>
      buildWeightTrendView({
        logs,
        profile,
        range: selectedRange,
      }),
    [logs, profile, selectedRange]
  )

  const { items: paginatedLogs, meta: paginationMeta } = useMemo(
    () => paginateItems(logs, currentPage, DEFAULT_PAGE_SIZE),
    [logs, currentPage]
  )

  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(weightLogSchema),
    defaultValues: {
      weight_kg: '',
      logged_on: todayStr,
    },
  })

  const isFormBusy = isSubmitting || upsertMutation.isPending
  const isDeleteBusy = deleteMutation.isPending

  const handleSelectEntryToEdit = (entry) => {
    setFormError(null)
    setDeleteError(null)
    setConfirmDeleteId(null)
    setEditingEntry(entry)

    reset({
      weight_kg: formatWeightId(entry.weight_kg),
      logged_on: entry.logged_on,
    })

    setTimeout(() => {
      setFocus('weight_kg')
    }, 0)
  }

  const handleCancelEdit = () => {
    setFormError(null)
    setEditingEntry(null)
    reset({
      weight_kg: '',
      logged_on: todayJakarta(),
    })
  }

  const onSubmit = async (values) => {
    if (!user?.id || isFormBusy) {
      return
    }

    setFormError(null)
    setDeleteError(null)

    try {
      await upsertMutation.mutateAsync({
        userId: user.id,
        weightKg: values.weight_kg,
        loggedOn: values.logged_on,
      })

      const wasEditing = Boolean(editingEntry)
      setEditingEntry(null)
      if (!wasEditing) {
        setCurrentPage(1)
      }
      reset({
        weight_kg: '',
        logged_on: todayJakarta(),
      })
    } catch (err) {
      setFormError(getWeightErrorMessage(err, 'save'))
    }
  }

  const handleConfirmDelete = async (entry) => {
    if (isDeleteBusy) return
    setDeleteError(null)

    try {
      await deleteMutation.mutateAsync(entry.id)
      setConfirmDeleteId(null)

      if (editingEntry?.id === entry.id) {
        handleCancelEdit()
      }
    } catch (err) {
      setDeleteError(getWeightErrorMessage(err, 'delete'))
    }
  }

  const handlePageChange = (nextPage) => {
    setConfirmDeleteId(null)
    setCurrentPage(nextPage)
  }

  const { summary } = trendView

  return (
    <div className="min-h-screen bg-bg px-4 pb-8 pt-6 text-text">
      {/* Header */}
      <header className="mb-5">
        <h1 className="text-xl font-bold tracking-tight text-text">
          Berat Badan
        </h1>
        <p className="mt-0.5 text-xs text-muted">
          Catat berat harian dan pantau tren rata-rata 7 hari
        </p>
      </header>

      {/* Weight Form Card */}
      <section
        aria-label="Form catat berat badan"
        className="mb-5 rounded-md border border-border bg-surface p-4"
      >
        {editingEntry && (
          <div className="mb-3 flex items-center justify-between gap-2 rounded-sm border border-accent/60 bg-surface-2 px-3 py-2 text-xs">
            <span className="truncate font-semibold text-accent-ink">
              Mengubah catatan {formatLoggedDateId(editingEntry.logged_on)}
            </span>
            <button
              type="button"
              onClick={handleCancelEdit}
              aria-label="Batal mengubah"
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-sm border border-border bg-surface px-2.5 text-xs font-semibold text-text transition hover:border-accent"
            >
              <X size={13} aria-hidden="true" />
              <span>Batal</span>
            </button>
          </div>
        )}

        {formError && (
          <div
            role="alert"
            className="mb-3 flex items-center gap-2 rounded-sm border border-danger/40 bg-surface-2 p-2.5 text-xs text-danger"
          >
            <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <form
          onSubmit={(event) => {
            void handleSubmit(onSubmit)(event)
          }}
          className="space-y-3"
          noValidate
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Weight Input */}
            <div className="space-y-1">
              <label
                htmlFor="weight-kg-input"
                className="block text-xs font-medium text-muted"
              >
                Berat (kg)
              </label>
              <input
                id="weight-kg-input"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="65,5"
                aria-invalid={Boolean(errors.weight_kg)}
                aria-describedby={
                  errors.weight_kg ? 'weight-kg-error' : undefined
                }
                {...register('weight_kg')}
                className={`h-14 w-full rounded-sm border bg-surface-2 px-3 text-lg font-bold text-text placeholder:text-muted tabular-nums focus:outline-none ${
                  errors.weight_kg
                    ? 'border-danger focus:border-danger'
                    : 'border-border focus:border-accent'
                }`}
              />
              {errors.weight_kg && (
                <p
                  id="weight-kg-error"
                  className="text-[11px] leading-snug text-danger"
                >
                  {errors.weight_kg.message}
                </p>
              )}
            </div>

            {/* Date Input */}
            <div className="space-y-1">
              <label
                htmlFor="weight-date-input"
                className="block text-xs font-medium text-muted"
              >
                Tanggal
              </label>
              <input
                id="weight-date-input"
                type="date"
                max={todayStr}
                aria-invalid={Boolean(errors.logged_on)}
                aria-describedby={
                  errors.logged_on ? 'weight-date-error' : undefined
                }
                {...register('logged_on')}
                className={`h-14 w-full rounded-sm border bg-surface-2 px-3 text-sm font-semibold text-text tabular-nums focus:outline-none ${
                  errors.logged_on
                    ? 'border-danger focus:border-danger'
                    : 'border-border focus:border-accent'
                }`}
              />
              {errors.logged_on && (
                <p
                  id="weight-date-error"
                  className="text-[11px] leading-snug text-danger"
                >
                  {errors.logged_on.message}
                </p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={isFormBusy}
            className="flex h-[52px] w-full items-center justify-center rounded-sm bg-accent text-sm font-semibold text-on-accent transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isFormBusy
              ? 'Menyimpan...'
              : editingEntry
                ? 'Simpan perubahan'
                : 'Simpan berat'}
          </button>
        </form>
      </section>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-12 text-muted">
          <Spinner size="lg" />
          <p className="mt-3 text-sm">Memuat tren & catatan berat badan...</p>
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
            Gagal Memuat Catatan Berat
          </h2>
          <p className="mt-1 text-xs text-muted">
            {getWeightErrorMessage(error, 'fetch')}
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
      ) : (
        <div className="space-y-5">
          {/* Prompt to set target in /profile when target is incomplete */}
          {!trendView.hasCompleteTarget && (
            <Link
              to="/profile"
              className="flex min-h-[52px] w-full items-center justify-between gap-3 rounded-md border border-border bg-surface px-4 py-3 transition hover:border-accent active:scale-[0.99]"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <Target
                  size={18}
                  className="shrink-0 text-accent-ink"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-text">
                    Target berat belum lengkap
                  </p>
                  <p className="truncate text-[11px] text-muted">
                    Isi berat target & tanggal target di Profil untuk garis
                    target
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

          {/* Summary Card */}
          <section
            aria-label="Ringkasan berat badan"
            className="space-y-3 rounded-md border border-border bg-surface p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-text">Ringkasan</h2>
              <span
                className={`rounded-sm border px-2 py-0.5 text-[11px] font-semibold ${getStatusColorClasses(
                  summary.status.tone
                )}`}
              >
                Status: {summary.status.label}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-sm border border-border bg-surface-2 p-2.5">
                <p className="text-[11px] font-medium text-muted">
                  {trendView.isUsingFallbackStart
                    ? 'Berat Awal (Profil)'
                    : 'Berat Terakhir'}
                </p>
                <p className="mt-1 text-base font-bold text-text tabular-nums">
                  {summary.latestWeightLabel}
                </p>
              </div>

              <div className="rounded-sm border border-border bg-surface-2 p-2.5">
                <p className="text-[11px] font-medium text-muted">
                  Rata-rata 7 Hari
                </p>
                <p className="mt-1 text-base font-bold text-accent-ink tabular-nums">
                  {summary.latestAvgLabel}
                </p>
              </div>

              <div className="rounded-sm border border-border bg-surface-2 p-2.5">
                <p className="text-[11px] font-medium text-muted">
                  Perubahan / Minggu
                </p>
                <p className="mt-1 text-sm font-bold text-text tabular-nums">
                  {summary.ratePerWeekLabel}
                </p>
              </div>

              <div className="rounded-sm border border-border bg-surface-2 p-2.5">
                <p className="text-[11px] font-medium text-muted">
                  Sisa ke Target
                </p>
                <p className="mt-1 text-sm font-bold text-text tabular-nums">
                  {summary.remainingToTargetLabel}
                </p>
              </div>
            </div>
          </section>

          {/* Chart Card */}
          <section
            aria-label="Grafik tren berat badan"
            className="space-y-3 rounded-md border border-border bg-surface p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-text">Grafik Tren</h2>

              <div
                role="group"
                aria-label="Rentang waktu grafik"
                className="inline-flex rounded-sm border border-border bg-surface-2 p-0.5"
              >
                {RANGE_OPTIONS.map((option) => {
                  const isActive = selectedRange === option.value
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setSelectedRange(option.value)}
                      className={`min-h-[36px] rounded-sm px-2.5 py-1 text-xs font-semibold transition ${
                        isActive
                          ? 'bg-accent text-on-accent'
                          : 'text-muted hover:text-text'
                      }`}
                    >
                      {option.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {trendView.totalEntriesCount === 0 ? (
              <div className="rounded-sm border border-border bg-surface-2 px-4 py-8 text-center">
                <Scale
                  size={28}
                  className="mx-auto mb-2 text-muted"
                  aria-hidden="true"
                />
                <p className="text-xs font-semibold text-text">
                  Belum ada data grafik berat badan
                </p>
                <p className="mt-1 text-[11px] text-muted">
                  Catat berat harian di atas untuk melihat grafik rata-rata 7
                  hari dan garis target.
                </p>
              </div>
            ) : (
              <>
                <WeightTrendChart
                  data={trendView.chartPoints}
                  showTargetLine={trendView.hasCompleteTarget}
                />
                {trendView.totalEntriesCount === 1 && (
                  <p className="text-[11px] text-muted">
                    1 entri tercatat — tambah catatan di hari berikutnya untuk
                    melihat garis tren.
                  </p>
                )}
              </>
            )}
          </section>

          {/* Paginated Entries List (10 per page) */}
          <section aria-label="Daftar riwayat berat badan">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-text">Riwayat Berat</h2>
              {logs.length > 0 && (
                <span className="text-xs text-muted">Ketuk untuk mengubah</span>
              )}
            </div>

            {deleteError && (
              <div
                role="alert"
                className="mb-3 flex items-center gap-2 rounded-sm border border-danger/40 bg-surface-2 p-2.5 text-xs text-danger"
              >
                <AlertCircle
                  size={15}
                  className="shrink-0"
                  aria-hidden="true"
                />
                <span>{deleteError}</span>
              </div>
            )}

            {logs.length === 0 ? (
              <div className="rounded-md border border-border bg-surface p-6 text-center">
                <Scale
                  size={32}
                  className="mx-auto mb-3 text-muted"
                  aria-hidden="true"
                />
                <h3 className="text-base font-semibold text-text">
                  Belum ada catatan berat badan
                </h3>
                <p className="mt-1 text-xs text-muted">
                  Catat berat badan pertamamu melalui form di atas.
                </p>
              </div>
            ) : (
              <div>
                <ul className="space-y-2">
                  {paginatedLogs.map((entry) => {
                  const isSelected = editingEntry?.id === entry.id
                  const isConfirming = confirmDeleteId === entry.id
                  const dateLabel = formatLoggedDateId(entry.logged_on)
                  const weightLabel = formatWeightId(entry.weight_kg)

                  return (
                    <li
                      key={entry.id}
                      className={`rounded-md border bg-surface transition ${
                        isSelected ? 'border-accent' : 'border-border'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 px-3.5 py-2">
                        <button
                          type="button"
                          onClick={() => handleSelectEntryToEdit(entry)}
                          aria-label={`Ubah berat tanggal ${dateLabel}`}
                          className="flex min-h-[48px] min-w-0 flex-1 items-center justify-between gap-3 text-left transition active:opacity-80"
                        >
                          <div className="min-w-0">
                            <span className="block truncate text-xs font-medium text-muted">
                              {dateLabel}
                            </span>
                            <span className="mt-0.5 inline-flex items-center gap-1.5 text-base font-bold text-text tabular-nums">
                              <span>{weightLabel} kg</span>
                              <Pencil
                                size={13}
                                className="shrink-0 text-muted"
                                aria-hidden="true"
                              />
                            </span>
                          </div>
                        </button>

                        <button
                          type="button"
                          disabled={isDeleteBusy}
                          onClick={() => {
                            setDeleteError(null)
                            setConfirmDeleteId(isConfirming ? null : entry.id)
                          }}
                          aria-label={`Hapus catatan tanggal ${dateLabel}`}
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm border border-border bg-surface-2 text-muted transition hover:border-danger hover:text-danger active:scale-95 disabled:opacity-50"
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </div>

                      {isConfirming && (
                        <div className="space-y-2.5 border-t border-border bg-surface-2 px-3.5 py-3">
                          <p className="text-xs text-text">
                            Hapus catatan berat{' '}
                            <strong className="tabular-nums">
                              {weightLabel} kg
                            </strong>{' '}
                            pada <strong>{dateLabel}</strong>?
                          </p>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={isDeleteBusy}
                              onClick={() => setConfirmDeleteId(null)}
                              className="flex h-12 flex-1 items-center justify-center rounded-sm border border-border bg-surface text-xs font-semibold text-text transition active:scale-95 disabled:opacity-50"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              disabled={isDeleteBusy}
                              onClick={() => {
                                void handleConfirmDelete(entry)
                              }}
                              className="flex h-12 flex-1 items-center justify-center rounded-sm border border-danger bg-danger/10 text-xs font-semibold text-danger transition hover:bg-danger/20 active:scale-95 disabled:opacity-50"
                            >
                              {isDeleteBusy ? 'Menghapus...' : 'Ya, Hapus'}
                            </button>
                          </div>
                        </div>
                      )}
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
                  ariaLabel="Navigasi halaman riwayat berat"
                />
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
