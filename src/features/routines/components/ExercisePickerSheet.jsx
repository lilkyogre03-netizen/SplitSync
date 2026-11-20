import { useState } from 'react'
import { AlertCircle, Check, Dumbbell, Plus, RotateCw, Search, X } from 'lucide-react'
import { Spinner } from '../../../components/ui/Spinner'
import {
  getMuscleGroupLabel,
  MUSCLE_GROUPS,
  useExercises,
} from '../../exercises'

export function ExercisePickerSheet({
  isOpen,
  onClose,
  selectedExerciseIds = [],
  onSelectExercise,
}) {
  const {
    data: exercises = [],
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useExercises()

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedMuscle, setSelectedMuscle] = useState('all')

  if (!isOpen) return null

  const normalizedQuery = searchQuery.trim().toLowerCase()
  const selectedSet = new Set(selectedExerciseIds)

  const filteredExercises = exercises.filter((exercise) => {
    const matchesSearch = exercise.name.toLowerCase().includes(normalizedQuery)
    const matchesMuscle =
      selectedMuscle === 'all' || exercise.muscle_group === selectedMuscle
    return matchesSearch && matchesMuscle
  })

  const handleResetFilters = () => {
    setSearchQuery('')
    setSelectedMuscle('all')
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="exercise-picker-title"
      className="fixed inset-0 z-[60] flex flex-col justify-end bg-bg/80"
    >
      {/* Backdrop click target */}
      <button
        type="button"
        aria-label="Tutup pemilih gerakan"
        onClick={onClose}
        className="flex-1 w-full cursor-default focus:outline-none"
      />

      {/* Bottom Sheet Panel */}
      <div className="mx-auto flex max-h-[85vh] w-full max-w-lg flex-col rounded-t-md border-t border-border bg-surface text-text shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div>
            <h2 id="exercise-picker-title" className="text-base font-bold text-text">
              Pilih Gerakan
            </h2>
            <p className="text-xs text-muted">
              Ketuk gerakan untuk menambahkannya ke rutinitas
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm border border-border bg-surface-2 text-muted transition hover:border-accent hover:text-text active:scale-95"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Search & Muscle Filter */}
        <div className="border-b border-border px-4 pt-3 pb-2">
          <div className="relative mb-2.5">
            <Search
              size={18}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama gerakan..."
              aria-label="Cari nama gerakan"
              className="h-12 w-full rounded-sm border border-border bg-surface-2 pl-10 pr-12 text-sm text-text placeholder:text-muted focus:border-accent focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian"
                className="absolute right-0 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center text-muted hover:text-text"
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="flex min-w-max gap-2 pb-1">
              {MUSCLE_GROUPS.map((group) => {
                const isSelected = selectedMuscle === group.value
                return (
                  <button
                    key={group.value}
                    type="button"
                    onClick={() => setSelectedMuscle(group.value)}
                    className={`min-h-[48px] whitespace-nowrap rounded-sm border px-3.5 py-2 text-xs font-medium transition-colors active:scale-95 ${
                      isSelected
                        ? 'border-accent bg-accent font-semibold text-on-accent'
                        : 'border-border bg-surface-2 text-muted hover:border-text/40 hover:text-text'
                    }`}
                  >
                    {group.label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Scrollable Exercise List */}
        <div className="flex-1 overflow-y-auto p-4">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted">
              <Spinner size="md" />
              <p className="mt-3 text-xs">Memuat katalog gerakan...</p>
            </div>
          ) : isError ? (
            <div
              role="alert"
              className="rounded-md border border-danger/40 bg-surface-2 p-4 text-center"
            >
              <AlertCircle
                size={24}
                className="mx-auto mb-2 text-danger"
                aria-hidden="true"
              />
              <p className="text-xs font-semibold text-danger">
                Gagal memuat katalog gerakan
              </p>
              <button
                type="button"
                onClick={() => refetch()}
                disabled={isFetching}
                className="mt-3 inline-flex h-12 items-center justify-center gap-1.5 rounded-sm border border-border bg-surface px-4 text-xs font-semibold text-text transition hover:border-accent active:scale-95"
              >
                <RotateCw
                  size={14}
                  className={isFetching ? 'animate-spin' : ''}
                  aria-hidden="true"
                />
                Coba Lagi
              </button>
            </div>
          ) : filteredExercises.length === 0 ? (
            <div className="rounded-md border border-border bg-surface-2 p-6 text-center">
              <Dumbbell
                size={28}
                className="mx-auto mb-2 text-muted"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold text-text">
                {exercises.length === 0
                  ? 'Belum ada gerakan di katalog'
                  : 'Tidak ada gerakan yang cocok'}
              </p>
              <p className="mt-1 text-xs text-muted">
                {exercises.length === 0
                  ? 'Daftar gerakan akan tampil di sini setelah ditambahkan.'
                  : 'Coba ubah kata kunci pencarian atau filter otot.'}
              </p>
              {(searchQuery || selectedMuscle !== 'all') && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-4 inline-flex h-12 items-center justify-center rounded-sm border border-border bg-surface px-4 text-xs font-semibold text-text transition hover:border-accent active:scale-95"
                >
                  Reset Filter
                </button>
              )}
            </div>
          ) : (
            <ul className="space-y-2">
              {filteredExercises.map((exercise) => {
                const isAlreadySelected = selectedSet.has(exercise.id)

                return (
                  <li key={exercise.id}>
                    <button
                      type="button"
                      disabled={isAlreadySelected}
                      onClick={() => onSelectExercise(exercise)}
                      className={`flex min-h-[56px] w-full items-center justify-between gap-3 rounded-sm border p-3 text-left transition ${
                        isAlreadySelected
                          ? 'cursor-not-allowed border-border bg-surface-2 opacity-60'
                          : 'border-border bg-surface hover:border-accent active:scale-[0.99]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-text">
                          {exercise.name}
                        </p>
                        <span className="mt-0.5 inline-block text-xs text-accent-ink">
                          {getMuscleGroupLabel(exercise.muscle_group)}
                        </span>
                      </div>

                      {isAlreadySelected ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-sm border border-border bg-surface px-2.5 py-1 text-xs font-medium text-muted">
                          <Check size={14} aria-hidden="true" />
                          Terpilih
                        </span>
                      ) : (
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-accent text-on-accent">
                          <Plus size={18} aria-hidden="true" />
                        </span>
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

