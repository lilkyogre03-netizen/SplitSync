import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, Check, ChevronRight, Pencil, Trophy } from 'lucide-react'
import { getPreviousBestE1rm, isPersonalRecord } from '../../../lib/pr'
import { getProgressionSuggestion } from '../../../lib/progression'
import { workoutSetSchema } from '../../../schemas/workoutSet'
import { getMuscleGroupLabel } from '../../exercises'
import { formatWeightId, LastPerformance } from '../../progress'
import { getWorkoutErrorMessage } from '../api/workoutApi'
import { useAddWorkoutSet } from '../hooks/useWorkout'
import { calculateRestSeconds } from '../restTime'
import { EditSetSheet } from './EditSetSheet'

const FEEDBACK_DURATION_MS = 2800

function formatTarget(targetSets, min, max) {
  if (!targetSets || !min || !max) return null
  if (min === max) return `${targetSets} x ${min}`
  return `${targetSets} x ${min}-${max}`
}

export function ExerciseSetCard({
  index,
  sessionId,
  userId,
  exercise,
  logs,
  lastPerformanceQuery,
  exerciseProgressQuery,
  previousSetSavedAt,
  restEndedAt = null,
  onSetSaved,
}) {
  const addSetMutation = useAddWorkoutSet(sessionId)
  const [saveError, setSaveError] = useState(null)
  const [editingLog, setEditingLog] = useState(null)
  const [savedFeedback, setSavedFeedback] = useState(null)
  const feedbackTimeoutRef = useRef(null)

  useEffect(() => {
    return () => {
      if (feedbackTimeoutRef.current) {
        clearTimeout(feedbackTimeoutRef.current)
      }
    }
  }, [])

  const isLastPerfLoading = Boolean(lastPerformanceQuery?.isLoading)
  const isLastPerfError = Boolean(lastPerformanceQuery?.isError)
  const lastPerfRows = lastPerformanceQuery?.data
  const progressRows = exerciseProgressQuery?.data

  const previousBestE1rm = useMemo(
    () => getPreviousBestE1rm(progressRows ?? [], sessionId),
    [progressRows, sessionId]
  )

  const suggestion = useMemo(() => {
    if (isLastPerfLoading || isLastPerfError) {
      return null
    }

    return getProgressionSuggestion({
      lastSets: lastPerfRows ?? [],
      targetSets: exercise.target_sets ?? 3,
      repsMin: exercise.target_reps_min ?? 6,
      repsMax: exercise.target_reps_max ?? 10,
      muscleGroup: exercise.muscle_group ?? '',
    })
  }, [
    isLastPerfLoading,
    isLastPerfError,
    lastPerfRows,
    exercise.target_sets,
    exercise.target_reps_min,
    exercise.target_reps_max,
    exercise.muscle_group,
  ])

  const latestLog = logs.length > 0 ? logs[logs.length - 1] : null
  const latestLogWeight = latestLog ? latestLog.weight_kg : null
  const suggestedWeight = suggestion?.weightKg ?? null

  const autoFillWeight = useMemo(() => {
    if (latestLogWeight !== null && latestLogWeight !== undefined) {
      return formatWeightId(latestLogWeight)
    }

    if (suggestedWeight !== null && suggestedWeight !== undefined) {
      return formatWeightId(suggestedWeight)
    }

    return ''
  }, [latestLogWeight, suggestedWeight])

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    getValues,
    formState: { errors, isSubmitting, dirtyFields },
  } = useForm({
    resolver: zodResolver(workoutSetSchema),
    defaultValues: {
      weight_kg: autoFillWeight,
      reps: '',
    },
  })

  const lastAppliedAutoFillRef = useRef(autoFillWeight)
  const isWeightDirty = Boolean(dirtyFields.weight_kg)

  useEffect(() => {
    if (lastAppliedAutoFillRef.current === autoFillWeight) {
      return
    }

    lastAppliedAutoFillRef.current = autoFillWeight

    if (!isWeightDirty) {
      reset(
        {
          weight_kg: autoFillWeight,
          reps: getValues('reps'),
        },
        { keepErrors: true }
      )
    }
  }, [autoFillWeight, isWeightDirty, reset, getValues])

  const targetLabel = formatTarget(
    exercise.target_sets,
    exercise.target_reps_min,
    exercise.target_reps_max
  )
  const hasTodayTarget =
    suggestion?.weightKg !== null && suggestion?.weightKg !== undefined

  const isBusy = isSubmitting || addSetMutation.isPending
  const nextSetNumber = logs.length + 1
  const weightInputId = `set-${exercise.exercise_id}-weight`
  const repsInputId = `set-${exercise.exercise_id}-reps`
  const weightErrorId = `${weightInputId}-error`
  const repsErrorId = `${repsInputId}-error`

  const showSaveFeedback = (isPrSet, setNumber) => {
    if (feedbackTimeoutRef.current) {
      clearTimeout(feedbackTimeoutRef.current)
    }

    setSavedFeedback({
      isPr: isPrSet,
      setNumber,
    })

    feedbackTimeoutRef.current = setTimeout(() => {
      setSavedFeedback(null)
      feedbackTimeoutRef.current = null
    }, FEEDBACK_DURATION_MS)
  }

  const onSubmit = async (values) => {
    if (!userId || addSetMutation.isPending) {
      return
    }

    setSaveError(null)

    const nextWeightDefault = formatWeightId(values.weight_kg)
    const submittedReps = String(values.reps)
    const setNumberToSave = logs.length + 1
    const submitTimestampMs = Date.now()
    const restSeconds = calculateRestSeconds(
      previousSetSavedAt,
      submitTimestampMs,
      restEndedAt
    )
    const isPrSet = isPersonalRecord({
      weightKg: values.weight_kg,
      reps: values.reps,
      previousBestE1rm,
    })

    lastAppliedAutoFillRef.current = nextWeightDefault
    reset({ weight_kg: nextWeightDefault, reps: '' })

    try {
      await addSetMutation.mutateAsync({
        sessionId,
        userId,
        exerciseId: exercise.exercise_id,
        setNumber: setNumberToSave,
        weightKg: values.weight_kg,
        reps: values.reps,
        restSeconds,
      })
      showSaveFeedback(isPrSet, setNumberToSave)
      onSetSaved?.(Date.now())
    } catch (err) {
      setValue('weight_kg', nextWeightDefault, { shouldDirty: true })
      setValue('reps', submittedReps, { shouldDirty: true })
      setSaveError(getWorkoutErrorMessage(err, 'save_set'))
    }
  }

  return (
    <>
      <section className="space-y-4 rounded-md border border-border bg-surface p-4">
        {/* Exercise Header & Target */}
        <div className="flex items-start justify-between gap-3">
          <Link
            to={`/exercises/${exercise.exercise_id}`}
            state={{ from: `/workout/${sessionId}` }}
            className="-my-1 flex min-h-[48px] min-w-0 flex-1 items-center gap-2.5 rounded-sm py-1 transition hover:text-accent-ink active:opacity-80"
          >
            <span className="self-start pt-0.5 text-sm font-bold text-muted tabular-nums">
              {index + 1}.
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="inline-flex max-w-full items-center gap-1 break-words text-base font-bold leading-snug text-text">
                <span className="min-w-0 break-words">
                  {exercise.exercise_name}
                </span>
                <ChevronRight
                  size={15}
                  className="shrink-0 text-muted"
                  aria-hidden="true"
                />
              </h2>
              {exercise.muscle_group && (
                <span className="mt-0.5 block text-xs text-accent-ink">
                  {getMuscleGroupLabel(exercise.muscle_group)}
                </span>
              )}
            </div>
          </Link>

          {hasTodayTarget ? (
            <div className="shrink-0 rounded-sm border border-border bg-surface-2 px-2.5 py-1 text-right">
              <span className="block text-[10px] font-medium leading-tight text-muted">
                Target hari ini
              </span>
              <span className="block text-xs font-bold leading-tight text-accent-ink tabular-nums">
                {formatWeightId(suggestion.weightKg)} kg ×{' '}
                {suggestion.repsTarget}
              </span>
            </div>
          ) : targetLabel ? (
            <span className="shrink-0 rounded-sm border border-border bg-surface-2 px-2.5 py-1 text-xs font-semibold text-text tabular-nums">
              Target: {targetLabel}
            </span>
          ) : null}
        </div>

        {/* Recorded Sets List (Tap to Edit / Delete) */}
        <div className="border-t border-border pt-3">
          {logs.length === 0 ? (
            <p className="text-xs text-muted">Belum ada set tercatat</p>
          ) : (
            <ol className="divide-y divide-border overflow-hidden rounded-sm border border-border bg-surface-2">
              {logs.map((log) => {
                const isPr = isPersonalRecord({
                  weightKg: log.weight_kg,
                  reps: log.reps,
                  previousBestE1rm,
                })

                return (
                  <li key={log.id}>
                    <button
                      type="button"
                      disabled={Boolean(log.isOptimistic)}
                      onClick={() => setEditingLog(log)}
                      aria-label={`Ubah atau hapus Set ${log.set_number} ${exercise.exercise_name}`}
                      className={`flex min-h-[48px] w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm transition hover:bg-surface active:scale-[0.99] disabled:cursor-not-allowed ${
                        log.isOptimistic ? 'opacity-70' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold uppercase tracking-wider text-muted tabular-nums">
                            Set {log.set_number}
                          </span>
                          {isPr && (
                            <span className="rounded-sm bg-accent px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-on-accent">
                              PR
                            </span>
                          )}
                        </div>
                        {log.rest_seconds !== null &&
                          log.rest_seconds !== undefined && (
                            <span className="block text-[11px] text-muted tabular-nums">
                              Istirahat {log.rest_seconds} dtk
                            </span>
                          )}
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-2.5 font-bold text-text tabular-nums">
                        <span>
                          {log.weight_kg} kg × {log.reps} reps
                        </span>
                        <Pencil
                          size={14}
                          className="shrink-0 text-muted"
                          aria-hidden="true"
                        />
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
          )}
        </div>

        {/* Add Set Form */}
        <form
          onSubmit={(event) => {
            void handleSubmit(onSubmit)(event)
          }}
          className="space-y-3 border-t border-border pt-3"
          noValidate
        >
          {saveError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-sm border border-danger/40 bg-surface-2 p-2.5 text-xs text-danger"
            >
              <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
              <span>{saveError}</span>
            </div>
          )}

          {savedFeedback && (
            <div
              role="status"
              aria-live="polite"
              className={`flex items-center gap-2 rounded-sm px-3 py-2 text-xs font-semibold ${
                savedFeedback.isPr
                  ? 'bg-accent text-on-accent'
                  : 'border border-border bg-surface-2 text-text'
              }`}
            >
              {savedFeedback.isPr ? (
                <>
                  <Trophy size={14} className="shrink-0" aria-hidden="true" />
                  <span>Set {savedFeedback.setNumber} tersimpan — Rekor baru (PR)!</span>
                </>
              ) : (
                <>
                  <Check
                    size={14}
                    className="shrink-0 text-success"
                    aria-hidden="true"
                  />
                  <span>Set {savedFeedback.setNumber} tersimpan</span>
                </>
              )}
            </div>
          )}

          <div className="space-y-1">
            <span className="block text-xs font-semibold text-text tabular-nums">
              Tambah Set {nextSetNumber}
            </span>
            <LastPerformance
              isLoading={isLastPerfLoading}
              isError={isLastPerfError}
              rows={lastPerfRows ?? []}
            />
            {suggestion && (
              <p className="pt-0.5 text-[11px] leading-snug text-muted">
                {suggestion.message}
              </p>
            )}
          </div>

          {/* Two Large Columns: kg (56px) | reps (56px) */}
          <div className="grid grid-cols-2 items-start gap-2.5">
            <div className="space-y-1">
              <label
                htmlFor={weightInputId}
                className="block text-xs font-medium text-muted"
              >
                Beban (kg)
              </label>
              <input
                id={weightInputId}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0"
                aria-invalid={Boolean(errors.weight_kg)}
                aria-describedby={errors.weight_kg ? weightErrorId : undefined}
                {...register('weight_kg')}
                className={`h-14 w-full rounded-sm border bg-surface-2 px-3 text-center text-lg font-bold text-text placeholder:text-muted tabular-nums focus:outline-none ${
                  errors.weight_kg
                    ? 'border-danger focus:border-danger'
                    : 'border-border focus:border-accent'
                }`}
              />
              {errors.weight_kg && (
                <p
                  id={weightErrorId}
                  className="text-[11px] leading-snug text-danger"
                >
                  {errors.weight_kg.message}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label
                htmlFor={repsInputId}
                className="block text-xs font-medium text-muted"
              >
                Reps
              </label>
              <input
                id={repsInputId}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder="0"
                aria-invalid={Boolean(errors.reps)}
                aria-describedby={errors.reps ? repsErrorId : undefined}
                {...register('reps')}
                className={`h-14 w-full rounded-sm border bg-surface-2 px-3 text-center text-lg font-bold text-text placeholder:text-muted tabular-nums focus:outline-none ${
                  errors.reps
                    ? 'border-danger focus:border-danger'
                    : 'border-border focus:border-accent'
                }`}
              />
              {errors.reps && (
                <p
                  id={repsErrorId}
                  className="text-[11px] leading-snug text-danger"
                >
                  {errors.reps.message}
                </p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={isBusy}
            className="flex h-[52px] w-full items-center justify-center rounded-sm bg-accent text-sm font-semibold text-on-accent transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Simpan set
          </button>
        </form>
      </section>

      <EditSetSheet
        isOpen={Boolean(editingLog)}
        onClose={() => setEditingLog(null)}
        sessionId={sessionId}
        exerciseName={exercise.exercise_name}
        log={editingLog}
      />
    </>
  )
}
