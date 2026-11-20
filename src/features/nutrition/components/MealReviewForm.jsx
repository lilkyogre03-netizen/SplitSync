import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  AlertCircle,
  Camera,
  Check,
  Plus,
  RotateCw,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { Spinner } from '../../../components/ui/Spinner'
import { todayJakarta } from '../../../lib/date'
import {
  buildMealDescription,
  computeMealItemsTotal,
  hasNumericEditsFromAi,
  mealFormSchema,
} from '../../../schemas/meal'
import { useAuth } from '../../auth'
import { getMealSaveErrorMessage } from '../api/nutritionApi'
import { useCreateMealLog } from '../hooks/useMeals'

const CONFIDENCE_PRESENTATION = {
  high: {
    label: 'Keyakinan tinggi',
    className: 'border-success/40 bg-surface-2 text-success',
  },
  medium: {
    label: 'Keyakinan sedang',
    className: 'border-accent/60 bg-surface-2 text-accent-ink',
  },
  low: {
    label: 'Keyakinan rendah',
    className: 'border-danger/40 bg-surface-2 text-danger',
  },
}

const EMPTY_MEAL_ITEM = {
  name: '',
  portion: '',
  calories: '',
  protein_g: '',
  carbs_g: '',
  fat_g: '',
}

const MACRO_INPUT_FIELDS = [
  {
    name: 'calories',
    label: 'Kalori (kkal)',
    inputMode: 'numeric',
    placeholder: '250',
  },
  {
    name: 'protein_g',
    label: 'Protein (g)',
    inputMode: 'decimal',
    placeholder: '12',
  },
  {
    name: 'carbs_g',
    label: 'Karbo (g)',
    inputMode: 'decimal',
    placeholder: '30',
  },
  {
    name: 'fat_g',
    label: 'Lemak (g)',
    inputMode: 'decimal',
    placeholder: '8',
  },
]

function formatNumberId(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return '0'
  return String(num).replace('.', ',')
}

function mapAiItemToFormItem(item) {
  return {
    name: item?.name ?? '',
    portion: item?.portion ?? '',
    calories: item?.calories !== undefined ? String(item.calories) : '0',
    protein_g: item?.protein_g !== undefined ? String(item.protein_g) : '0',
    carbs_g: item?.carbs_g !== undefined ? String(item.carbs_g) : '0',
    fat_g: item?.fat_g !== undefined ? String(item.fat_g) : '0',
  }
}

export function MealReviewForm({
  aiResult = null,
  photoBlob = null,
  photoPreviewUrl = null,
  onRetake = null,
}) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const createMealMutation = useCreateMealLog()

  const isSubmittingRef = useRef(false)
  const [savePhoto, setSavePhoto] = useState(true)
  const [submitError, setSubmitError] = useState(null)

  const isAiReview = Boolean(aiResult)
  const todayStr = todayJakarta()
  const hasPhoto = Boolean(photoBlob && photoPreviewUrl)

  const defaultItems =
    isAiReview && Array.isArray(aiResult.items) && aiResult.items.length > 0
      ? aiResult.items.map(mapAiItemToFormItem)
      : [{ ...EMPTY_MEAL_ITEM }]

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(mealFormSchema),
    defaultValues: {
      logged_on: todayStr,
      description: aiResult?.description ?? '',
      items: defaultItems,
    },
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
  })

  const watchedItems = useWatch({
    control,
    name: 'items',
  })

  // Computed strictly from watched item values during render (never mirrored into state)
  const totals = computeMealItemsTotal(watchedItems)

  const confidenceInfo = aiResult?.confidence
    ? CONFIDENCE_PRESENTATION[aiResult.confidence]
    : null

  const itemsArrayError =
    errors.items?.root?.message || errors.items?.message || null

  const isBusy = isSubmitting || createMealMutation.isPending

  const onSubmit = async (values) => {
    if (!user?.id || isBusy || isSubmittingRef.current) {
      return
    }

    isSubmittingRef.current = true
    setSubmitError(null)

    const computedTotals = computeMealItemsTotal(values.items)
    const editedByUser = isAiReview
      ? hasNumericEditsFromAi(values.items, aiResult.items)
      : false
    const aiConfidence = isAiReview ? (aiResult.confidence ?? null) : null
    const finalDescription = buildMealDescription(
      values.description,
      values.items
    )

    try {
      await createMealMutation.mutateAsync({
        userId: user.id,
        loggedOn: values.logged_on,
        description: finalDescription,
        totals: computedTotals,
        aiConfidence,
        editedByUser,
        photoBlob,
        savePhoto: hasPhoto && savePhoto,
      })

      navigate('/nutrition')
    } catch (err) {
      setSubmitError(getMealSaveErrorMessage(err))
      isSubmittingRef.current = false
    }
  }

  return (
    <form
      onSubmit={(event) => {
        void handleSubmit(onSubmit)(event)
      }}
      className="space-y-4"
      noValidate
    >
      {/* AI Estimate Disclaimer & Confidence */}
      {isAiReview && (
        <section
          aria-label="Informasi estimasi AI"
          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface p-3.5"
        >
          <div className="flex items-center gap-2 text-xs text-muted">
            <Sparkles
              size={16}
              className="shrink-0 text-accent-ink"
              aria-hidden="true"
            />
            <span className="font-medium text-text">
              Estimasi AI, mungkin meleset
            </span>
          </div>

          {confidenceInfo && (
            <span
              className={`rounded-sm border px-2 py-0.5 text-[11px] font-semibold ${confidenceInfo.className}`}
            >
              {confidenceInfo.label}
            </span>
          )}
        </section>
      )}

      {/* Photo Preview & Save Photo Switch */}
      {hasPhoto && (
        <section
          aria-label="Foto makanan yang dianalisis"
          className="space-y-3 rounded-md border border-border bg-surface p-4"
        >
          <div className="overflow-hidden rounded-sm border border-border bg-surface-2">
            <img
              src={photoPreviewUrl}
              alt="Foto makanan"
              className="max-h-56 w-full object-contain"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              role="switch"
              aria-checked={savePhoto}
              disabled={isBusy}
              onClick={() => setSavePhoto((prev) => !prev)}
              className="flex min-h-[48px] flex-1 items-center justify-between gap-3 rounded-sm border border-border bg-surface-2 px-3.5 text-left transition hover:border-accent disabled:opacity-50"
            >
              <span className="flex items-center gap-2 text-xs font-semibold text-text">
                <Camera
                  size={16}
                  className="shrink-0 text-muted"
                  aria-hidden="true"
                />
                <span>Simpan foto</span>
              </span>

              <span
                aria-hidden="true"
                className={`flex h-6 w-11 shrink-0 items-center rounded-sm border p-0.5 transition-colors ${
                  savePhoto
                    ? 'justify-end border-accent bg-accent'
                    : 'justify-start border-border bg-surface'
                }`}
              >
                <span
                  className={`flex h-4 w-4 items-center justify-center rounded-sm ${
                    savePhoto ? 'bg-bg text-accent-ink' : 'bg-muted/40'
                  }`}
                >
                  {savePhoto && <Check size={10} strokeWidth={3} />}
                </span>
              </span>
            </button>

            {onRetake && (
              <button
                type="button"
                disabled={isBusy}
                onClick={onRetake}
                className="inline-flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-sm border border-border bg-surface-2 px-3.5 text-xs font-semibold text-text transition hover:border-accent active:scale-95 disabled:opacity-50"
              >
                <RotateCw size={14} aria-hidden="true" />
                <span>Foto ulang</span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* Live Computed Totals Summary */}
      <section
        aria-label="Total nutrisi makanan"
        className="space-y-2.5 rounded-md border border-border bg-surface p-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-text">Total Estimasi</h2>
          <span className="text-[11px] text-muted">
            Dihitung otomatis dari item
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-sm border border-border bg-surface-2 p-2.5">
            <p className="text-[11px] font-medium text-muted">Kalori</p>
            <p className="mt-0.5 text-base font-bold text-accent-ink tabular-nums">
              {totals.calories} kkal
            </p>
          </div>
          <div className="rounded-sm border border-border bg-surface-2 p-2.5">
            <p className="text-[11px] font-medium text-muted">Protein</p>
            <p className="mt-0.5 text-base font-bold text-text tabular-nums">
              {formatNumberId(totals.protein_g)} g
            </p>
          </div>
          <div className="rounded-sm border border-border bg-surface-2 p-2.5">
            <p className="text-[11px] font-medium text-muted">Karbohidrat</p>
            <p className="mt-0.5 text-sm font-bold text-text tabular-nums">
              {formatNumberId(totals.carbs_g)} g
            </p>
          </div>
          <div className="rounded-sm border border-border bg-surface-2 p-2.5">
            <p className="text-[11px] font-medium text-muted">Lemak</p>
            <p className="mt-0.5 text-sm font-bold text-text tabular-nums">
              {formatNumberId(totals.fat_g)} g
            </p>
          </div>
        </div>
      </section>

      {/* Date & Description */}
      <section
        aria-label="Detail waktu dan catatan"
        className="space-y-3 rounded-md border border-border bg-surface p-4"
      >
        <div className="space-y-1">
          <label
            htmlFor="meal-logged-on"
            className="block text-xs font-medium text-muted"
          >
            Tanggal
          </label>
          <input
            id="meal-logged-on"
            type="date"
            max={todayStr}
            disabled={isBusy}
            aria-invalid={Boolean(errors.logged_on)}
            {...register('logged_on')}
            className={`h-12 w-full rounded-sm border bg-surface-2 px-3 text-sm font-semibold text-text tabular-nums focus:outline-none disabled:opacity-50 ${
              errors.logged_on
                ? 'border-danger focus:border-danger'
                : 'border-border focus:border-accent'
            }`}
          />
          {errors.logged_on && (
            <p className="text-[11px] text-danger">
              {errors.logged_on.message}
            </p>
          )}
        </div>

        <div className="space-y-1">
          <label
            htmlFor="meal-description"
            className="block text-xs font-medium text-muted"
          >
            Ringkasan / Catatan (opsional)
          </label>
          <input
            id="meal-description"
            type="text"
            disabled={isBusy}
            placeholder="Misal: Makan siang ayam bakar dan nasi"
            aria-invalid={Boolean(errors.description)}
            {...register('description')}
            className={`h-12 w-full rounded-sm border bg-surface-2 px-3 text-sm text-text placeholder:text-muted focus:outline-none disabled:opacity-50 ${
              errors.description
                ? 'border-danger focus:border-danger'
                : 'border-border focus:border-accent'
            }`}
          />
          {errors.description && (
            <p className="text-[11px] text-danger">
              {errors.description.message}
            </p>
          )}
        </div>
      </section>

      {/* Editable Items List */}
      <section aria-label="Daftar item makanan" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-text">
            Daftar Makanan ({fields.length})
          </h2>
        </div>

        {itemsArrayError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-sm border border-danger/40 bg-surface-2 p-3 text-xs text-danger"
          >
            <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
            <span>{itemsArrayError}</span>
          </div>
        )}

        <ul className="space-y-3">
          {fields.map((field, index) => {
            const itemErrors = errors.items?.[index]

            return (
              <li
                key={field.id}
                className="space-y-3 rounded-md border border-border bg-surface p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-muted">
                    Item {index + 1}
                  </span>

                  <button
                    type="button"
                    disabled={isBusy || fields.length <= 1}
                    onClick={() => remove(index)}
                    aria-label={`Hapus item ${index + 1}`}
                    className="flex h-12 w-12 items-center justify-center rounded-sm border border-border bg-surface-2 text-muted transition hover:border-danger hover:text-danger active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </div>

                {/* Item Name */}
                <div className="space-y-1">
                  <label
                    htmlFor={`meal-item-name-${index}`}
                    className="block text-xs font-medium text-muted"
                  >
                    Nama makanan
                  </label>
                  <input
                    id={`meal-item-name-${index}`}
                    type="text"
                    disabled={isBusy}
                    placeholder="Contoh: Nasi Putih"
                    aria-invalid={Boolean(itemErrors?.name)}
                    {...register(`items.${index}.name`)}
                    className={`h-12 w-full rounded-sm border bg-surface-2 px-3 text-sm text-text placeholder:text-muted focus:outline-none disabled:opacity-50 ${
                      itemErrors?.name
                        ? 'border-danger focus:border-danger'
                        : 'border-border focus:border-accent'
                    }`}
                  />
                  {itemErrors?.name && (
                    <p className="text-[11px] text-danger">
                      {itemErrors.name.message}
                    </p>
                  )}
                </div>

                {/* Portion */}
                <div className="space-y-1">
                  <label
                    htmlFor={`meal-item-portion-${index}`}
                    className="block text-xs font-medium text-muted"
                  >
                    Porsi (opsional)
                  </label>
                  <input
                    id={`meal-item-portion-${index}`}
                    type="text"
                    disabled={isBusy}
                    placeholder="Contoh: 1 piring (150g)"
                    aria-invalid={Boolean(itemErrors?.portion)}
                    {...register(`items.${index}.portion`)}
                    className={`h-12 w-full rounded-sm border bg-surface-2 px-3 text-sm text-text placeholder:text-muted focus:outline-none disabled:opacity-50 ${
                      itemErrors?.portion
                        ? 'border-danger focus:border-danger'
                        : 'border-border focus:border-accent'
                    }`}
                  />
                  {itemErrors?.portion && (
                    <p className="text-[11px] text-danger">
                      {itemErrors.portion.message}
                    </p>
                  )}
                </div>

                {/* Calories & Macros 2x2 Grid */}
                <div className="grid grid-cols-2 gap-2.5">
                  {MACRO_INPUT_FIELDS.map((macroField) => {
                    const fieldError = itemErrors?.[macroField.name]
                    const inputId = `meal-item-${macroField.name}-${index}`

                    return (
                      <div key={macroField.name} className="min-w-0 space-y-1">
                        <label
                          htmlFor={inputId}
                          className="block truncate text-xs font-medium text-muted"
                        >
                          {macroField.label}
                        </label>
                        <input
                          id={inputId}
                          type="text"
                          inputMode={macroField.inputMode}
                          autoComplete="off"
                          disabled={isBusy}
                          placeholder={macroField.placeholder}
                          aria-invalid={Boolean(fieldError)}
                          {...register(`items.${index}.${macroField.name}`)}
                          className={`h-12 w-full rounded-sm border bg-surface-2 px-3 text-sm font-bold text-text placeholder:text-muted tabular-nums focus:outline-none disabled:opacity-50 ${
                            fieldError
                              ? 'border-danger focus:border-danger'
                              : 'border-border focus:border-accent'
                          }`}
                        />
                        {fieldError && (
                          <p className="text-[11px] leading-snug text-danger">
                            {fieldError.message}
                          </p>
                        )}
                      </div>
                    )
                  })}
                </div>
              </li>
            )
          })}
        </ul>

        <button
          type="button"
          disabled={isBusy || fields.length >= 20}
          onClick={() => append({ ...EMPTY_MEAL_ITEM })}
          className="flex h-12 w-full items-center justify-center gap-1.5 rounded-sm border border-border bg-surface text-xs font-semibold text-text transition hover:border-accent active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={16} aria-hidden="true" />
          <span>Tambah item</span>
        </button>
      </section>

      {/* Submit Error */}
      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-danger/40 bg-surface-2 p-3.5 text-xs text-danger"
        >
          <AlertCircle
            size={16}
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          />
          <span className="leading-relaxed">{submitError}</span>
        </div>
      )}

      {/* Save Submit Button */}
      <button
        type="submit"
        disabled={isBusy}
        className="flex h-[52px] w-full items-center justify-center gap-2 rounded-sm bg-accent text-sm font-semibold text-on-accent transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isBusy ? (
          <>
            <Spinner size="sm" />
            <span>Menyimpan...</span>
          </>
        ) : (
          <span>Simpan makanan</span>
        )}
      </button>
    </form>
  )
}
