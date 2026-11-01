import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useFieldArray, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Dumbbell,
  Plus,
  RotateCw,
  Trash2,
} from 'lucide-react'
import { routineSchema } from '../../../schemas/routine'
import { Spinner } from '../../../components/ui/Spinner'
import { getMuscleGroupLabel } from '../../exercises'
import { getRoutineErrorMessage } from '../api/routinesApi'
import { useRoutine, useSaveRoutine } from '../hooks/useRoutines'
import { ExercisePickerSheet } from './ExercisePickerSheet'

function RoutineForm({ routineId, initialValues }) {
  const navigate = useNavigate()
  const saveMutation = useSaveRoutine()
  const isEditMode = Boolean(routineId)

  const [isPickerOpen, setIsPickerOpen] = useState(false)
  const [submitError, setSubmitError] = useState(null)

  const {
    register,
    control,
    handleSubmit,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(routineSchema),
    defaultValues: initialValues,
  })

  const { fields, append, remove, move } = useFieldArray({
    control,
    name: 'exercises',
  })

  const selectedExerciseIds = fields.map((field) => field.exercise_id)
  const exercisesArrayError =
    errors.exercises?.root?.message || errors.exercises?.message

  const handleSelectExercise = (exercise) => {
    const alreadyExists = fields.some(
      (item) => item.exercise_id === exercise.id
    )
    if (alreadyExists) return

    append({
      exercise_id: exercise.id,
      exercise_name: exercise.name,
      muscle_group: exercise.muscle_group,
      target_sets: 3,
      target_reps_min: 6,
      target_reps_max: 10,
    })
    clearErrors('exercises')
    setIsPickerOpen(false)
  }

  const onSubmit = async (values) => {
    setSubmitError(null)

    try {
      await saveMutation.mutateAsync({
        routineId: routineId ?? null,
        name: values.name,
        exercises: values.exercises,
      })
      navigate('/routines')
    } catch (err) {
      setSubmitError(getRoutineErrorMessage(err, 'save'))
    }
  }

  const isBusy = isSubmitting || saveMutation.isPending

  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        {submitError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-sm border border-danger/40 bg-surface-2 p-3 text-xs text-danger"
          >
            <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        )}

        {/* Routine Name */}
        <div className="space-y-2 rounded-md border border-border bg-surface p-4">
          <label
            htmlFor="routine-name"
            className="block text-xs font-semibold uppercase tracking-widest text-muted"
          >
            Nama Rutinitas
          </label>
          <input
            id="routine-name"
            type="text"
            autoComplete="off"
            aria-invalid={Boolean(errors.name)}
            placeholder="mis. Push Day, Upper Body, Legs"
            {...register('name')}
            className={`h-12 w-full rounded-sm border bg-surface-2 px-3 text-sm text-text placeholder:text-muted focus:outline-none ${
              errors.name
                ? 'border-danger focus:border-danger'
                : 'border-border focus:border-accent'
            }`}
          />
          {errors.name && (
            <p className="text-xs text-danger">{errors.name.message}</p>
          )}
        </div>

        {/* Selected Exercises List */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-muted">
              Daftar Gerakan ({fields.length})
            </h2>
          </div>

          {exercisesArrayError && (
            <div
              role="alert"
              className="rounded-sm border border-danger/40 bg-surface-2 p-3 text-xs text-danger"
            >
              {exercisesArrayError}
            </div>
          )}

          {fields.length === 0 ? (
            <div className="rounded-md border border-border bg-surface p-6 text-center">
              <Dumbbell
                size={28}
                className="mx-auto mb-2 text-muted"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-text">
                Belum ada gerakan dipilih
              </p>
              <p className="mt-1 text-xs text-muted">
                Tambahkan minimal satu gerakan dari katalog.
              </p>
            </div>
          ) : (
            <ol className="space-y-3">
              {fields.map((field, index) => {
                const itemErrors = errors.exercises?.[index]
                const setsError = itemErrors?.target_sets
                const repsMinError = itemErrors?.target_reps_min
                const repsMaxError = itemErrors?.target_reps_max

                const setsErrorId = `ex-${field.id}-sets-error`
                const repsMinErrorId = `ex-${field.id}-reps-min-error`
                const repsMaxErrorId = `ex-${field.id}-reps-max-error`

                return (
                  <li
                    key={field.id}
                    className="space-y-3 rounded-md border border-border bg-surface p-4"
                  >
                    <input
                      type="hidden"
                      {...register(`exercises.${index}.exercise_id`)}
                    />
                    <input
                      type="hidden"
                      {...register(`exercises.${index}.exercise_name`)}
                    />
                    <input
                      type="hidden"
                      {...register(`exercises.${index}.muscle_group`)}
                    />

                    {/* Exercise Name & Muscle Group */}
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 text-sm font-bold text-muted tabular-nums">
                        {index + 1}.
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="break-words text-sm font-bold leading-snug text-text">
                          {field.exercise_name}
                        </h3>
                        {field.muscle_group && (
                          <span className="mt-0.5 inline-block text-xs text-accent-ink">
                            {getMuscleGroupLabel(field.muscle_group)}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Target Sets & Reps Inputs */}
                    <div className="grid grid-cols-3 items-start gap-2">
                      <div className="space-y-1">
                        <label
                          htmlFor={`ex-${field.id}-sets`}
                          className="block text-[11px] font-medium text-muted"
                        >
                          Set
                        </label>
                        <input
                          id={`ex-${field.id}-sets`}
                          type="text"
                          inputMode="numeric"
                          aria-invalid={Boolean(setsError)}
                          aria-describedby={setsError ? setsErrorId : undefined}
                          {...register(`exercises.${index}.target_sets`)}
                          className={`h-12 w-full rounded-sm border bg-surface-2 px-2 text-center text-sm font-semibold text-text tabular-nums focus:outline-none ${
                            setsError
                              ? 'border-danger focus:border-danger'
                              : 'border-border focus:border-accent'
                          }`}
                        />
                        {setsError && (
                          <p
                            id={setsErrorId}
                            className="text-[11px] leading-snug text-danger"
                          >
                            {setsError.message}
                          </p>
                        )}
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor={`ex-${field.id}-reps-min`}
                          className="block text-[11px] font-medium text-muted"
                        >
                          Reps Min
                        </label>
                        <input
                          id={`ex-${field.id}-reps-min`}
                          type="text"
                          inputMode="numeric"
                          aria-invalid={Boolean(repsMinError)}
                          aria-describedby={
                            repsMinError ? repsMinErrorId : undefined
                          }
                          {...register(`exercises.${index}.target_reps_min`)}
                          className={`h-12 w-full rounded-sm border bg-surface-2 px-2 text-center text-sm font-semibold text-text tabular-nums focus:outline-none ${
                            repsMinError
                              ? 'border-danger focus:border-danger'
                              : 'border-border focus:border-accent'
                          }`}
                        />
                        {repsMinError && (
                          <p
                            id={repsMinErrorId}
                            className="text-[11px] leading-snug text-danger"
                          >
                            {repsMinError.message}
                          </p>
                        )}
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor={`ex-${field.id}-reps-max`}
                          className="block text-[11px] font-medium text-muted"
                        >
                          Reps Maks
                        </label>
                        <input
                          id={`ex-${field.id}-reps-max`}
                          type="text"
                          inputMode="numeric"
                          aria-invalid={Boolean(repsMaxError)}
                          aria-describedby={
                            repsMaxError ? repsMaxErrorId : undefined
                          }
                          {...register(`exercises.${index}.target_reps_max`)}
                          className={`h-12 w-full rounded-sm border bg-surface-2 px-2 text-center text-sm font-semibold text-text tabular-nums focus:outline-none ${
                            repsMaxError
                              ? 'border-danger focus:border-danger'
                              : 'border-border focus:border-accent'
                          }`}
                        />
                        {repsMaxError && (
                          <p
                            id={repsMaxErrorId}
                            className="text-[11px] leading-snug text-danger"
                          >
                            {repsMaxError.message}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* One-Handed Controls: Delete on Left, Move Up/Down on Right */}
                    <div className="flex items-center justify-between gap-2 border-t border-border pt-2.5">
                      <button
                        type="button"
                        onClick={() => remove(index)}
                        aria-label={`Hapus ${field.exercise_name} dari rutinitas`}
                        className="inline-flex h-12 min-w-[48px] items-center justify-center gap-1.5 rounded-sm border border-border bg-surface-2 px-3 text-xs font-medium text-muted transition hover:border-danger hover:text-danger active:scale-95"
                      >
                        <Trash2 size={15} aria-hidden="true" />
                        <span>Hapus</span>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => move(index, index - 1)}
                          disabled={index === 0}
                          aria-label={`Naikkan urutan ${field.exercise_name}`}
                          className="flex h-12 w-12 items-center justify-center rounded-sm border border-border bg-surface-2 text-muted transition hover:border-accent hover:text-text active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <ArrowUp size={16} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => move(index, index + 1)}
                          disabled={index === fields.length - 1}
                          aria-label={`Turunkan urutan ${field.exercise_name}`}
                          className="flex h-12 w-12 items-center justify-center rounded-sm border border-border bg-surface-2 text-muted transition hover:border-accent hover:text-text active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <ArrowDown size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ol>
          )}

          {/* Open Exercise Picker Bottom Sheet */}
          <button
            type="button"
            onClick={() => setIsPickerOpen(true)}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-sm border border-border bg-surface-2 px-4 py-3 text-sm font-semibold text-text transition hover:border-accent active:scale-[0.98]"
          >
            <Plus size={18} className="text-accent-ink" aria-hidden="true" />
            Tambah Gerakan
          </button>
        </div>

        {/* Primary Submit Button (Thumb Zone, 52px) */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={isBusy}
            className="flex h-[52px] w-full items-center justify-center rounded-sm bg-accent font-semibold text-on-accent transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isBusy
              ? 'Menyimpan...'
              : isEditMode
                ? 'Simpan Perubahan'
                : 'Simpan Rutinitas'}
          </button>
        </div>
      </form>

      <ExercisePickerSheet
        isOpen={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        selectedExerciseIds={selectedExerciseIds}
        onSelectExercise={handleSelectExercise}
      />
    </>
  )
}

export function RoutineFormPage() {
  const { id: routineId } = useParams()
  const isEditMode = Boolean(routineId)

  const {
    data: routine,
    dataUpdatedAt,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useRoutine(routineId)

  return (
    <div className="min-h-screen bg-bg px-4 pb-8 pt-6 text-text">
      {/* Header */}
      <header className="mb-6 flex items-center gap-3">
        <Link
          to="/routines"
          aria-label="Kembali ke daftar rutinitas"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm border border-border bg-surface text-muted transition hover:border-accent hover:text-text active:scale-95"
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-text">
            {isEditMode ? 'Ubah Rutinitas' : 'Buat Rutinitas'}
          </h1>
          <p className="mt-0.5 truncate text-xs text-muted">
            {isEditMode
              ? 'Perbarui nama, gerakan, dan target latihan'
              : 'Susun template split dan target set/reps'}
          </p>
        </div>
      </header>

      {isEditMode && isLoading ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted">
          <Spinner size="lg" />
          <p className="mt-3 text-sm">Memuat data rutinitas...</p>
        </div>
      ) : isEditMode && (isError || !routine) ? (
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
            {getRoutineErrorMessage(error, 'fetch')}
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
              to="/routines"
              className="flex h-12 w-full items-center justify-center rounded-sm bg-accent text-xs font-semibold text-on-accent transition active:scale-[0.98]"
            >
              Kembali ke Rutinitas
            </Link>
          </div>
        </div>
      ) : (
        <RoutineForm
          key={isEditMode ? `${routine.id}-${dataUpdatedAt}` : 'new'}
          routineId={routineId ?? null}
          initialValues={
            isEditMode && routine
              ? {
                  name: routine.name ?? '',
                  exercises: (routine.routine_exercises ?? []).map((item) => ({
                    exercise_id: item.exercise_id,
                    exercise_name: item.master_exercises?.name || 'Gerakan',
                    muscle_group: item.master_exercises?.muscle_group || '',
                    target_sets: item.target_sets,
                    target_reps_min: item.target_reps_min,
                    target_reps_max: item.target_reps_max,
                  })),
                }
              : {
                  name: '',
                  exercises: [],
                }
          }
        />
      )}
    </div>
  )
}
