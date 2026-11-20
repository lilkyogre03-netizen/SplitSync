import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ChevronRight,
  Dumbbell,
  RotateCw,
  Search,
  X,
} from 'lucide-react'
import { Spinner } from '../../components/ui/Spinner'
import { getExerciseErrorMessage } from './api/exercisesApi'
import { useExercises } from './hooks/useExercises'
import { getMuscleGroupLabel, MUSCLE_GROUPS } from './muscleGroups'

const EXERCISES_BACK_ROUTE = '/workout/start?tab=gerakan'

export function ExerciseCatalog() {
  const {
    data: exercises = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useExercises()

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedMuscle, setSelectedMuscle] = useState('all')

  const filteredExercises = useMemo(() => {
    return exercises.filter((exercise) => {
      const matchesSearch = exercise.name
        .toLowerCase()
        .includes(searchQuery.trim().toLowerCase())

      const matchesMuscle =
        selectedMuscle === 'all' || exercise.muscle_group === selectedMuscle

      return matchesSearch && matchesMuscle
    })
  }, [exercises, searchQuery, selectedMuscle])

  const handleResetFilters = () => {
    setSearchQuery('')
    setSelectedMuscle('all')
  }

  return (
    <div>
      {/* Search Input */}
      <div className="relative mb-3">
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
          aria-label="Cari gerakan"
          className="h-12 w-full rounded-sm border border-border bg-surface-2 pl-10 pr-10 text-sm text-text placeholder:text-muted focus:border-accent focus:outline-none"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Hapus pencarian"
            className="absolute right-2 top-1/2 flex h-12 w-10 -translate-y-1/2 items-center justify-center text-muted hover:text-text"
          >
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Horizontal Scrollable Muscle Group Filter Chips */}
      <div className="-mx-4 mb-4 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex min-w-max gap-2 pb-1">
          {MUSCLE_GROUPS.map((group) => {
            const isSelected = selectedMuscle === group.value
            return (
              <button
                key={group.value}
                type="button"
                onClick={() => setSelectedMuscle(group.value)}
                className={`min-h-[48px] whitespace-nowrap rounded-sm border px-3.5 py-1.5 text-xs font-medium transition-colors active:scale-95 ${
                  isSelected
                    ? 'border-accent bg-accent font-semibold text-on-accent'
                    : 'border-border bg-surface text-muted hover:border-text/40 hover:text-text'
                }`}
              >
                {group.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Content Area */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted">
          <Spinner size="lg" />
          <p className="mt-3 text-sm">Memuat katalog gerakan...</p>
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
            Gagal Memuat Gerakan
          </h2>
          <p className="mt-1 text-xs text-muted">
            {getExerciseErrorMessage(error, 'fetch')}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="mt-4 inline-flex h-12 items-center justify-center gap-1.5 rounded-sm border border-border bg-surface px-4 text-xs font-semibold text-text transition hover:border-accent active:scale-95"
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
        <div className="rounded-md border border-border bg-surface p-8 text-center">
          <Dumbbell
            size={32}
            className="mx-auto mb-2 text-muted"
            aria-hidden="true"
          />
          <h2 className="text-sm font-semibold text-text">
            {exercises.length === 0
              ? 'Belum ada gerakan di katalog'
              : 'Tidak ada gerakan yang cocok'}
          </h2>
          <p className="mt-1 text-xs text-muted">
            {exercises.length === 0
              ? 'Daftar gerakan akan tampil di sini setelah ditambahkan.'
              : 'Coba ubah kata kunci pencarian atau ganti filter otot.'}
          </p>
          {(searchQuery || selectedMuscle !== 'all') && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-4 inline-flex h-12 items-center justify-center rounded-sm border border-border bg-surface-2 px-4 text-xs font-semibold text-text transition hover:border-accent active:scale-95"
            >
              Reset Filter
            </button>
          )}
        </div>
      ) : (
        <div>
          {/* Results Counter */}
          <div className="mb-2 flex items-center justify-between text-xs text-muted">
            <span>
              Menampilkan{' '}
              <span className="font-medium text-text tabular-nums">
                {filteredExercises.length}
              </span>{' '}
              gerakan
            </span>
            {selectedMuscle !== 'all' && (
              <span className="rounded-sm border border-border bg-surface-2 px-2 py-0.5 text-accent-ink">
                {getMuscleGroupLabel(selectedMuscle)}
              </span>
            )}
          </div>

          {/* Exercise Cards List (padded below so FAB does not cover last item) */}
          <ul className="space-y-2 pb-24">
            {filteredExercises.map((exercise) => (
              <li key={exercise.id}>
                <Link
                  to={`/exercises/${exercise.id}`}
                  state={{ from: EXERCISES_BACK_ROUTE }}
                  className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-md border border-border bg-surface p-3.5 transition-colors hover:border-accent active:scale-[0.99]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="break-words text-sm font-bold leading-snug text-text">
                        {exercise.name}
                      </h2>
                      <span className="shrink-0 rounded-sm border border-border bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-accent-ink">
                        {getMuscleGroupLabel(exercise.muscle_group)}
                      </span>
                    </div>
                    {exercise.description && (
                      <p className="mt-1.5 text-xs leading-relaxed text-muted">
                        {exercise.description}
                      </p>
                    )}
                  </div>

                  <ChevronRight
                    size={18}
                    className="shrink-0 text-muted"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
