import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, Trash2, X } from 'lucide-react'
import { workoutSetSchema } from '../../../schemas/workoutSet'
import { getWorkoutErrorMessage } from '../api/workoutApi'
import { useDeleteWorkoutSet, useUpdateWorkoutSet } from '../hooks/useWorkout'

function EditSetSheetForm({ sessionId, exerciseName, log, onClose }) {
  const updateMutation = useUpdateWorkoutSet(sessionId)
  const deleteMutation = useDeleteWorkoutSet(sessionId)

  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false)
  const [actionError, setActionError] = useState(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(workoutSetSchema),
    defaultValues: {
      weight_kg: String(log.weight_kg ?? ''),
      reps: String(log.reps ?? ''),
    },
  })

  const isBusy =
    isSubmitting || updateMutation.isPending || deleteMutation.isPending

  const weightInputId = `edit-set-${log.id}-weight`
  const repsInputId = `edit-set-${log.id}-reps`
  const weightErrorId = `${weightInputId}-error`
  const repsErrorId = `${repsInputId}-error`

  const handleSafeClose = () => {
    if (isBusy) return
    onClose()
  }

  const onUpdateSubmit = async (values) => {
    if (isBusy) return
    setActionError(null)

    try {
      await updateMutation.mutateAsync({
        logId: log.id,
        weightKg: values.weight_kg,
        reps: values.reps,
      })
      onClose()
    } catch (err) {
      setActionError(getWorkoutErrorMessage(err, 'update_set'))
    }
  }

  const handleConfirmDelete = async () => {
    if (isBusy) return
    setActionError(null)

    try {
      await deleteMutation.mutateAsync({ logId: log.id })
      onClose()
    } catch (err) {
      setActionError(getWorkoutErrorMessage(err, 'delete_set'))
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-set-sheet-title"
      className="fixed inset-0 z-[60] flex flex-col justify-end bg-bg/80"
    >
      {/* Backdrop click target */}
      <button
        type="button"
        aria-label="Tutup panel ubah set"
        disabled={isBusy}
        onClick={handleSafeClose}
        className="w-full flex-1 cursor-default focus:outline-none"
      />

      {/* Bottom Sheet Panel */}
      <div className="mx-auto w-full max-w-lg rounded-t-md border-t border-border bg-surface pb-[env(safe-area-inset-bottom,0px)] text-text shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div className="min-w-0 flex-1">
            <h2
              id="edit-set-sheet-title"
              className="text-base font-bold text-text tabular-nums"
            >
              Ubah Set {log.set_number}
            </h2>
            <p className="truncate text-xs text-muted">{exerciseName}</p>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={handleSafeClose}
            aria-label="Tutup"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm border border-border bg-surface-2 text-muted transition hover:border-accent hover:text-text active:scale-95 disabled:opacity-50"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 p-4">
          {actionError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-sm border border-danger/40 bg-surface-2 p-3 text-xs text-danger"
            >
              <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
              <span>{actionError}</span>
            </div>
          )}

          <form
            onSubmit={handleSubmit(onUpdateSubmit)}
            className="space-y-4"
            noValidate
          >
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
                  aria-describedby={
                    errors.weight_kg ? weightErrorId : undefined
                  }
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
              {updateMutation.isPending ? 'Menyimpan...' : 'Simpan perubahan'}
            </button>
          </form>

          {/* Delete Set Section with Confirmation */}
          <div className="border-t border-border pt-3">
            {!isConfirmingDelete ? (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => {
                  setActionError(null)
                  setIsConfirmingDelete(true)
                }}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-sm border border-border bg-surface-2 px-4 text-xs font-semibold text-danger transition hover:border-danger active:scale-[0.98] disabled:opacity-50"
              >
                <Trash2 size={15} aria-hidden="true" />
                <span>Hapus set</span>
              </button>
            ) : (
              <div className="space-y-3 rounded-sm border border-danger/40 bg-surface-2 p-3">
                <p className="text-xs leading-relaxed text-text">
                  Hapus{' '}
                  <strong className="tabular-nums">
                    Set {log.set_number}
                  </strong>
                  ? Nomor set setelahnya akan disesuaikan berurutan.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setIsConfirmingDelete(false)}
                    className="flex h-12 flex-1 items-center justify-center rounded-sm border border-border bg-surface text-xs font-semibold text-text transition active:scale-95 disabled:opacity-50"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={handleConfirmDelete}
                    className="flex h-12 flex-1 items-center justify-center rounded-sm border border-danger bg-danger/10 text-xs font-semibold text-danger transition hover:bg-danger/20 active:scale-95 disabled:opacity-50"
                  >
                    {deleteMutation.isPending ? 'Menghapus...' : 'Ya, Hapus'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export function EditSetSheet({ isOpen, onClose, sessionId, exerciseName, log }) {
  if (!isOpen || !log) return null

  return (
    <EditSetSheetForm
      key={log.id}
      sessionId={sessionId}
      exerciseName={exerciseName}
      log={log}
      onClose={onClose}
    />
  )
}

