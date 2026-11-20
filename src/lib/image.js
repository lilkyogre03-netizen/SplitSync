const DEFAULT_MAX_SIDE = 1024
const DEFAULT_JPEG_QUALITY = 0.8
const OUTPUT_MIME_TYPE = 'image/jpeg'

/**
 * Computes scaled dimensions that fit within `maxSide` while preserving aspect ratio.
 * Never enlarges images whose width and height are already `<= maxSide`.
 *
 * @param {number} width
 * @param {number} height
 * @param {number} [maxSide=1024]
 * @returns {{ width: number, height: number }}
 */
export function fitWithin(width, height, maxSide = DEFAULT_MAX_SIDE) {
  const numWidth = Number(width)
  const numHeight = Number(height)
  const numMaxSide = Number(maxSide)

  if (
    !Number.isFinite(numWidth) ||
    !Number.isFinite(numHeight) ||
    !Number.isFinite(numMaxSide) ||
    numWidth <= 0 ||
    numHeight <= 0 ||
    numMaxSide <= 0
  ) {
    throw new RangeError('width, height, and maxSide must be positive numbers')
  }

  const safeWidth = Math.max(1, Math.round(numWidth))
  const safeHeight = Math.max(1, Math.round(numHeight))
  const safeMaxSide = Math.max(1, Math.round(numMaxSide))

  const longestSide = Math.max(safeWidth, safeHeight)
  if (longestSide <= safeMaxSide) {
    return {
      width: safeWidth,
      height: safeHeight,
    }
  }

  const scale = safeMaxSide / longestSide

  return {
    width: Math.max(1, Math.round(safeWidth * scale)),
    height: Math.max(1, Math.round(safeHeight * scale)),
  }
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onloadend = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Gagal membaca data gambar'))
        return
      }

      const base64Index = reader.result.indexOf(',')
      const cleanBase64 =
        base64Index >= 0 ? reader.result.slice(base64Index + 1) : reader.result

      resolve(cleanBase64)
    }

    reader.onerror = () => {
      reject(new Error('Gagal membaca data gambar'))
    }

    reader.readAsDataURL(blob)
  })
}

function canvasToJpegBlob(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Gagal mengompres gambar'))
          return
        }
        resolve(blob)
      },
      OUTPUT_MIME_TYPE,
      quality
    )
  })
}

/**
 * Decodes an image file respecting EXIF orientation (`imageOrientation: 'from-image'`),
 * resizes it to fit within `maxSide`, and encodes it as JPEG.
 *
 * @param {Blob|File} file
 * @param {{ maxSide?: number, quality?: number }} [options]
 * @returns {Promise<{ blob: Blob, base64: string, mimeType: 'image/jpeg' }>}
 */
export async function compressImage(
  file,
  { maxSide = DEFAULT_MAX_SIDE, quality = DEFAULT_JPEG_QUALITY } = {}
) {
  if (!file) {
    throw new Error('File gambar tidak ditemukan')
  }

  const bitmap = await createImageBitmap(file, {
    imageOrientation: 'from-image',
  })

  try {
    const { width, height } = fitWithin(bitmap.width, bitmap.height, maxSide)

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height

    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Canvas 2D context tidak tersedia')
    }

    ctx.drawImage(bitmap, 0, 0, width, height)

    const blob = await canvasToJpegBlob(canvas, quality)
    const base64 = await blobToBase64(blob)

    return {
      blob,
      base64,
      mimeType: OUTPUT_MIME_TYPE,
    }
  } finally {
    if (typeof bitmap.close === 'function') {
      bitmap.close()
    }
  }
}
