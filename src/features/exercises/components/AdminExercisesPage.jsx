import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  CheckCircle2,
  Dumbbell,
  Pencil,
  Plus,
  RotateCw,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { exerciseSchema } from '../../../schemas/exercise'
import { Spinner } from '../../../components/ui/Spinner'
import { useExercises } from '../hooks/useExercises'
import {
  createMasterExercise,
  deleteMasterExercise,
  getExerciseErrorMessage,
  updateMasterExercise,
} from '../api/exercisesApi'
import {
  getMuscleGroupLabel,
  MUSCLE_GROUP_OPTIONS,
} from '../muscleGroups'

export function AdminExercisesPage() {
  const queryClient = useQueryClient()
  const {
    data: exercises = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useExercises()

  const [searchQuery, setSearchQuery] = useState('')
  const [formMode, setFormMode] = useState(null) // null | 'create' | 'edit'
  const [selectedExercise, setSelectedExercise] = useState(null)
  const [exerciseToDelete, setExerciseToDelete] = useState(null)

  const [formError, setFormError] = useState(null)
  const [actionSuccess, setActionSuccess] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(exerciseSchema),
    defaultValues: {
      name: '',
      muscle_group: 'chest',
      description: '',
    },
  })

  // Filter exercises by search query
  const filteredExercises = useMemo(() => {
    return exercises.filter((ex) =>
      ex.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
    )
  }, [exercises, searchQuery])

  // Open form for creating
  const handleOpenCreate = () => {
    setFormError(null)
    setActionSuccess(null)
    setSelectedExercise(null)
    reset({
      name: '',
      muscle_group: 'chest',
      description: '',
    })
    setFormMode('create')
  }

  // Open form for editing
  const handleOpenEdit = (exercise) => {
    setFormError(null)
    setActionSuccess(null)
    setSelectedExercise(exercise)
    reset({
      name: exercise.name,
      muscle_group: exercise.muscle_group,
      description: exercise.description || '',
    })
    setFormMode('edit')
  }

  // Close form
  const handleCloseForm = () => {
    setFormMode(null)
    setSelectedExercise(null)
    setFormError(null)
  }

  // Submit form (create or edit)
  const onSubmit = async (values) => {
    setFormError(null)
    setActionSuccess(null)

    try {
      if (formMode === 'create') {
        await createMasterExercise(values)
        setActionSuccess('Gerakan berhasil ditambahkan.')
      } else if (formMode === 'edit' && selectedExercise) {
        await updateMasterExercise(selectedExercise.id, values)
        setActionSuccess('Gerakan berhasil diperbarui.')
      }

      await queryClient.invalidateQueries({ queryKey: ['master_exercises'] })
      handleCloseForm()
    } catch (err) {
      setFormError(getExerciseErrorMessage(err, 'save'))
    }
  }

  // Confirm delete
  const handleConfirmDelete = async () => {
    if (!exerciseToDelete) return
    setIsDeleting(true)
    setDeleteError(null)

    try {
      await deleteMasterExercise(exerciseToDelete.id)
      await queryClient.invalidateQueries({ queryKey: ['master_exercises'] })
      setExerciseToDelete(null)
      setActionSuccess('Gerakan berhasil dihapus.')
    } catch (err) {
      setDeleteError(getExerciseErrorMessage(err, 'delete'))
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="min-h-screen bg-bg px-4 pb-12 pt-6 text-text">
      {/* Header */}
      <header className="mb-4 flex items-center justify-between gap-2">
        <div>
          <div className="inline-block rounded-sm bg-accent/20 px-2 py-0.5 text-xs font-semibold text-accent-ink">
            Admin Panel
          </div>
          <h1 className="mt-1 text-xl font-bold tracking-tight text-text">
            Kelola Gerakan
          </h1>
        </div>

        {formMode === null && (
          <button
            type="button"
            onClick={handleOpenCreate}
            className="flex h-10 items-center justify-center gap-1.5 rounded-sm bg-accent px-3.5 text-xs font-semibold text-on-accent transition active:scale-95"
          >
            <Plus size={16} aria-hidden="true" />
            Tambah
          </button>
        )}
      </header>

      {/* Global Success Banner */}
      {actionSuccess && (
        <div
          role="status"
          className="mb-4 flex items-center justify-between rounded-sm border border-success/40 bg-surface-2 p-3 text-xs text-success"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="shrink-0" aria-hidden="true" />
            <span>{actionSuccess}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionSuccess(null)}
            className="text-muted hover:text-text"
            aria-label="Tutup pesan"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Form Modal / Overlay when adding or editing */}
      {formMode && (
        <div className="mb-6 rounded-md border border-border bg-surface p-4 shadow-lg">
          <div className="mb-3 flex items-center justify-between border-b border-border pb-2.5">
            <h2 className="text-base font-bold text-text">
              {formMode === 'create' ? 'Tambah Gerakan Baru' : 'Ubah Gerakan'}
            </h2>
            <button
              type="button"
              onClick={handleCloseForm}
              className="text-muted hover:text-text"
              aria-label="Tutup form"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          {formError && (
            <div
              role="alert"
              className="mb-4 flex items-center gap-2 rounded-sm border border-danger/40 bg-surface-2 p-3 text-xs text-danger"
            >
              <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {/* Field Nama */}
            <div className="space-y-1.5 text-left">
              <label htmlFor="exercise-name" className="block text-xs font-medium text-muted">
                Nama Gerakan
              </label>
              <input
                id="exercise-name"
                type="text"
                placeholder="mis. Incline Dumbbell Press"
                {...register('name')}
                className="h-12 w-full rounded-sm border border-border bg-surface-2 px-3 text-sm text-text placeholder:text-muted focus:border-accent focus:outline-none"
              />
              {errors.name && (
                <p className="text-xs text-danger">{errors.name.message}</p>
              )}
            </div>

            {/* Field Muscle Group */}
            <div className="space-y-1.5 text-left">
              <label htmlFor="exercise-muscle" className="block text-xs font-medium text-muted">
                Grup Otot
              </label>
              <select
                id="exercise-muscle"
                {...register('muscle_group')}
                className="h-12 w-full rounded-sm border border-border bg-surface-2 px-3 text-sm text-text focus:border-accent focus:outline-none"
              >
                {MUSCLE_GROUP_OPTIONS.map((g) => (
                  <option key={g.value} value={g.value} className="bg-surface text-text">
                    {g.label} ({g.value})
                  </option>
                ))}
              </select>
              {errors.muscle_group && (
                <p className="text-xs text-danger">{errors.muscle_group.message}</p>
              )}
            </div>

            {/* Field Description */}
            <div className="space-y-1.5 text-left">
              <label htmlFor="exercise-desc" className="block text-xs font-medium text-muted">
                Deskripsi (Opsional)
              </label>
              <textarea
                id="exercise-desc"
                rows={3}
                placeholder="Penjelasan singkat instruksi atau fokus gerakan..."
                {...register('description')}
                className="w-full rounded-sm border border-border bg-surface-2 p-3 text-sm text-text placeholder:text-muted focus:border-accent focus:outline-none"
              />
              {errors.description && (
                <p className="text-xs text-danger">{errors.description.message}</p>
              )}
            </div>

            {/* Buttons */}
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={handleCloseForm}
                className="flex h-[52px] flex-1 items-center justify-center rounded-sm border border-border bg-surface-2 font-medium text-text transition hover:border-text/40 active:scale-95"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex h-[52px] flex-1 items-center justify-center rounded-sm bg-accent font-semibold text-on-accent transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting
                  ? 'Menyimpan...'
                  : formMode === 'create'
                    ? 'Tambah Gerakan'
                    : 'Simpan Perubahan'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {exerciseToDelete && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="w-full max-w-sm rounded-md border border-border bg-surface p-5 shadow-2xl">
            <h3 className="text-base font-bold text-text">Konfirmasi Hapus</h3>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Apakah Anda yakin ingin menghapus gerakan{' '}
              <strong className="text-text">"{exerciseToDelete.name}"</strong>?
              Tindakan ini tidak dapat dibatalkan.
            </p>

            {deleteError && (
              <div
                role="alert"
                className="mt-3 rounded-sm border border-danger/40 bg-surface-2 p-2.5 text-xs text-danger"
              >
                {deleteError}
              </div>
            )}

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setExerciseToDelete(null)
                  setDeleteError(null)
                }}
                disabled={isDeleting}
                className="flex h-11 flex-1 items-center justify-center rounded-sm border border-border bg-surface-2 text-xs font-semibold text-text transition active:scale-95"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="flex h-11 flex-1 items-center justify-center rounded-sm border border-danger bg-danger/10 text-xs font-semibold text-danger transition hover:bg-danger/20 active:scale-95 disabled:opacity-50"
              >
                {isDeleting ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Search Bar */}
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
          placeholder="Cari gerakan yang dikelola..."
          aria-label="Cari gerakan"
          className="h-12 w-full rounded-sm border border-border bg-surface-2 pl-10 pr-10 text-sm text-text placeholder:text-muted focus:border-accent focus:outline-none"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Hapus pencarian"
            className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center text-muted hover:text-text"
          >
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Exercise List Content */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted">
          <Spinner size="lg" />
          <p className="mt-3 text-sm">Memuat daftar gerakan...</p>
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
          <h2 className="text-sm font-semibold text-danger">Gagal Memuat Gerakan</h2>
          <p className="mt-1 text-xs text-muted">
            {error?.message || 'Terjadi gangguan saat mengambil data dari database.'}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="mt-4 inline-flex h-10 items-center justify-center gap-1.5 rounded-sm border border-border bg-surface px-4 text-xs font-semibold text-text transition hover:border-accent active:scale-95"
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
          <Dumbbell size={32} className="mx-auto mb-2 text-muted" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-text">
            {searchQuery ? 'Tidak ada gerakan yang cocok' : 'Belum ada gerakan'}
          </h2>
          <p className="mt-1 text-xs text-muted">
            {searchQuery
              ? 'Coba gunakan kata kunci pencarian yang lain.'
              : 'Silakan gunakan tombol "Tambah" di atas untuk menambah gerakan pertama.'}
          </p>
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="mt-4 inline-flex h-10 items-center justify-center rounded-sm border border-border bg-surface-2 px-4 text-xs font-semibold text-text transition hover:border-accent active:scale-95"
            >
              Reset Pencarian
            </button>
          )}
        </div>
      ) : (
        <div>
          <div className="mb-2 text-xs text-muted">
            Total: <span className="font-medium text-text">{filteredExercises.length}</span>{' '}
            gerakan
          </div>

          <ul className="space-y-2">
            {filteredExercises.map((exercise) => (
              <li
                key={exercise.id}
                className="flex items-start justify-between gap-3 rounded-md border border-border bg-surface p-3.5 transition-colors hover:border-text/30"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold leading-tight text-text">
                      {exercise.name}
                    </h3>
                    <span className="rounded-sm border border-border bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-accent-ink">
                      {getMuscleGroupLabel(exercise.muscle_group)}
                    </span>
                  </div>
                  {exercise.description && (
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
                      {exercise.description}
                    </p>
                  )}
                </div>

                {/* Action buttons (Edit & Delete) */}
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(exercise)}
                    aria-label={`Ubah gerakan ${exercise.name}`}
                    className="flex h-10 w-10 items-center justify-center rounded-sm border border-border bg-surface-2 text-muted transition hover:border-accent hover:text-text active:scale-95"
                  >
                    <Pencil size={15} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteError(null)
                      setExerciseToDelete(exercise)
                    }}
                    aria-label={`Hapus gerakan ${exercise.name}`}
                    className="flex h-10 w-10 items-center justify-center rounded-sm border border-border bg-surface-2 text-muted transition hover:border-danger hover:text-danger active:scale-95"
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

