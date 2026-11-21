import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  ImagePlus,
  RotateCw,
  Sparkles,
} from 'lucide-react'
import { Spinner } from '../../../components/ui/Spinner'
import { compressImage } from '../../../lib/image'
import { useAuth } from '../../auth'
import {
  analyzeMealPhoto,
  getAnalyzeMealErrorMessage,
} from '../api/nutritionApi'
import { setCachedRemainingScans } from '../hooks/useMeals'
import { MealReviewForm } from './MealReviewForm'

const MAX_RAW_FILE_BYTES = 15 * 1024 * 1024 // 15 MB
const MAX_HINT_LENGTH = 400
const IMAGE_EXTENSION_REGEX = /\.(jpe?g|png|webp|heic|heif|bmp|gif)$/i

function isImageFile(file) {
  if (!file) return false
  if (typeof file.type === 'string' && file.type.length > 0) {
    return file.type.startsWith('image/')
  }
  return IMAGE_EXTENSION_REGEX.test(file.name || '')
}

function formatFileSize(bytes) {
  const num = Number(bytes)
  if (!Number.isFinite(num) || num <= 0) return ''
  if (num < 1024 * 1024) {
    return `${Math.max(1, Math.round(num / 1024))} KB`
  }
  const mb = (num / (1024 * 1024)).toFixed(1).replace('.', ',')
  return `${mb} MB`
}

export function MealScanPage() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const fileInputRef = useRef(null)
  const isSubmittingRef = useRef(false)

  const [selectedFile, setSelectedFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [compressedBlob, setCompressedBlob] = useState(null)
  const [hint, setHint] = useState('')
  const [errorMessage, setErrorMessage] = useState(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysisResult, setAnalysisResult] = useState(null)

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  const handleOpenFilePicker = () => {
    if (isAnalyzing) return
    fileInputRef.current?.click()
  }

  const handleFileChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) {
      return
    }

    setErrorMessage(null)
    setAnalysisResult(null)
    setCompressedBlob(null)

    if (!isImageFile(file)) {
      setSelectedFile(null)
      setPreviewUrl(null)
      setCompressedBlob(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
      setErrorMessage(
        'File yang dipilih bukan gambar. Pilih foto makanan berformat JPEG, PNG, atau WebP.'
      )
      return
    }

    if (file.size > MAX_RAW_FILE_BYTES) {
      setSelectedFile(null)
      setPreviewUrl(null)
      setCompressedBlob(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
      setErrorMessage(
        'Ukuran foto melebihi 15 MB. Pilih foto lain dengan ukuran lebih kecil.'
      )
      return
    }

    setSelectedFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const handleHintChange = (event) => {
    setHint(event.target.value)
    if (errorMessage) {
      setErrorMessage(null)
    }
  }

  const handleTryAgain = () => {
    setAnalysisResult(null)
    setCompressedBlob(null)
    setErrorMessage(null)
  }

  const handleAnalyzeSubmit = async (event) => {
    event.preventDefault()

    if (!selectedFile || isAnalyzing || isSubmittingRef.current) {
      return
    }

    const trimmedHint = hint.trim()
    if (trimmedHint.length > MAX_HINT_LENGTH) {
      setErrorMessage('Catatan tambahan maksimal 400 karakter.')
      return
    }

    isSubmittingRef.current = true
    setIsAnalyzing(true)
    setErrorMessage(null)
    setAnalysisResult(null)
    setCompressedBlob(null)

    try {
      let compressed
      try {
        compressed = await compressImage(selectedFile, {
          maxSide: 1024,
          quality: 0.8,
        })
      } catch {
        const badFileErr = new Error('IMAGE_COMPRESS_FAILED')
        badFileErr.code = 'bad_request'
        throw badFileErr
      }

      const result = await analyzeMealPhoto({
        imageBase64: compressed.base64,
        mimeType: compressed.mimeType,
        hint: trimmedHint,
      })

      if (typeof result?.remaining_scans === 'number') {
        setCachedRemainingScans(queryClient, user?.id, result.remaining_scans)
      }

      setCompressedBlob(compressed.blob)
      setAnalysisResult(result)
    } catch (err) {
      if (err?.code === 'daily_limit') {
        setCachedRemainingScans(queryClient, user?.id, 0)
      }
      setErrorMessage(getAnalyzeMealErrorMessage(err))
    } finally {
      isSubmittingRef.current = false
      setIsAnalyzing(false)
    }
  }

  const isNotFood =
    analysisResult !== null && analysisResult.is_food === false
  const isFoodSuccess =
    analysisResult !== null && analysisResult.is_food === true

  return (
    <div className="min-h-screen bg-bg px-4 pb-8 pt-6 text-text">
      {/* Header */}
      <header className="mb-5 flex items-center gap-3">
        <Link
          to="/nutrition"
          aria-label="Kembali ke halaman Makanan"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm border border-border bg-surface text-text transition hover:border-accent active:scale-95"
        >
          <ArrowLeft size={18} aria-hidden="true" />
        </Link>
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold tracking-tight text-text">
            {isFoodSuccess ? 'Review Makanan' : 'Scan Makanan'}
          </h1>
          <p className="mt-0.5 text-xs text-muted">
            {isFoodSuccess
              ? 'Periksa atau ubah item sebelum menyimpan'
              : 'Ambil foto makanan untuk estimasi kalori dan protein'}
          </p>
        </div>
      </header>

      {isFoodSuccess ? (
        <MealReviewForm
          aiResult={analysisResult}
          photoBlob={compressedBlob}
          photoPreviewUrl={previewUrl}
          onRetake={handleTryAgain}
        />
      ) : (
        <form onSubmit={handleAnalyzeSubmit} className="space-y-4" noValidate>
        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          id="meal-photo-input"
          type="file"
          accept="image/*"
          capture="environment"
          disabled={isAnalyzing}
          onChange={handleFileChange}
          className="sr-only"
        />

        {/* Photo Picker / Preview Card */}
        <section
          aria-label="Foto makanan"
          className="rounded-md border border-border bg-surface p-4"
        >
          {previewUrl && selectedFile ? (
            <div className="space-y-3">
              <div className="overflow-hidden rounded-sm border border-border bg-surface-2">
                <img
                  src={previewUrl}
                  alt="Pratinjau foto makanan"
                  className="max-h-72 w-full object-contain"
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-text">
                    {selectedFile.name}
                  </p>
                  <p className="text-[11px] text-muted tabular-nums">
                    Ukuran asli: {formatFileSize(selectedFile.size)}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={handleOpenFilePicker}
                  className="inline-flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-sm border border-border bg-surface-2 px-3.5 text-xs font-semibold text-text transition hover:border-accent active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ImagePlus size={15} aria-hidden="true" />
                  <span>Ganti foto</span>
                </button>
              </div>
            </div>
          ) : (
            <label
              htmlFor="meal-photo-input"
              className="flex min-h-[168px] cursor-pointer flex-col items-center justify-center rounded-sm border border-dashed border-border bg-surface-2 p-6 text-center transition hover:border-accent"
            >
              <Camera
                size={32}
                className="mb-2.5 text-accent-ink"
                aria-hidden="true"
              />
              <span className="text-sm font-semibold text-text">
                Ambil atau pilih foto makanan
              </span>
              <span className="mt-1 text-xs text-muted">
                Format JPEG, PNG, atau WebP (maks. 15 MB)
              </span>
            </label>
          )}
        </section>

        {/* Optional Hint Input */}
        <section
          aria-label="Catatan tambahan makanan"
          className="rounded-md border border-border bg-surface p-4"
        >
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="meal-hint-input"
              className="text-xs font-medium text-muted"
            >
              Catatan tambahan untuk AI (opsional)
            </label>
            <span className="text-[11px] text-muted tabular-nums">
              {hint.length}/{MAX_HINT_LENGTH}
            </span>
          </div>

          <textarea
            id="meal-hint-input"
            rows={3}
            value={hint}
            maxLength={MAX_HINT_LENGTH}
            disabled={isAnalyzing}
            onChange={handleHintChange}
            aria-describedby="meal-hint-help"
            placeholder="Misal: dada ayam 150g panggang tanpa minyak, nasi 100g, pakai 1 sdm kecap manis"
            className="min-h-[88px] w-full resize-none rounded-sm border border-border bg-surface-2 px-3 py-2.5 text-sm leading-relaxed text-text placeholder:text-muted focus:border-accent focus:outline-none disabled:opacity-50"
          />

          <p
            id="meal-hint-help"
            className="mt-1.5 text-[11px] leading-relaxed text-muted"
          >
            Tulis gramasi, cara masak, atau bahan tersembunyi (minyak, saus,
            gula) agar estimasi AI lebih akurat.
          </p>
        </section>

        {/* Error Alert */}
        {errorMessage && (
          <div
            role="alert"
            className="space-y-2 rounded-md border border-danger/40 bg-surface-2 p-3.5 text-xs text-danger"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle
                size={18}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <span className="leading-relaxed">{errorMessage}</span>
            </div>
            <Link
              to="/nutrition/new"
              className="flex h-12 w-full items-center justify-center rounded-sm border border-border bg-surface text-xs font-semibold text-text transition hover:border-accent active:scale-[0.98]"
            >
              Catat manual
            </Link>
          </div>
        )}

        {/* Not Food Result Card */}
        {isNotFood && (
          <section
            role="alert"
            aria-label="Bukan makanan"
            className="space-y-3 rounded-md border border-border bg-surface p-4"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle
                size={20}
                className="mt-0.5 shrink-0 text-accent-ink"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-text">
                  Foto ini tidak terdeteksi sebagai makanan
                </h2>
                {analysisResult.description && (
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {analysisResult.description}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  handleTryAgain()
                  handleOpenFilePicker()
                }}
                className="flex h-12 items-center justify-center gap-1.5 rounded-sm bg-accent px-3 text-xs font-semibold text-on-accent transition active:scale-[0.98]"
              >
                <RotateCw size={14} aria-hidden="true" />
                <span>Coba lagi</span>
              </button>

              <Link
                to="/nutrition/new"
                className="flex h-12 items-center justify-center rounded-sm border border-border bg-surface-2 px-3 text-xs font-semibold text-text transition hover:border-accent active:scale-[0.98]"
              >
                Catat manual
              </Link>
            </div>
          </section>
        )}

        {/* Primary Analyze Button */}
        <button
          type="submit"
          disabled={!selectedFile || isAnalyzing}
          className="flex h-[52px] w-full items-center justify-center gap-2 rounded-sm bg-accent text-sm font-semibold text-on-accent transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isAnalyzing ? (
            <>
              <Spinner size="sm" />
              <span>Menganalisis...</span>
            </>
          ) : (
            <>
              <Sparkles size={16} aria-hidden="true" />
              <span>Analisis</span>
            </>
          )}
        </button>
      </form>
      )}
    </div>
  )
}
