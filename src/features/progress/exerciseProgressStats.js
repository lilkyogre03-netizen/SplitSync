import { formatPerformanceDate, formatWeightId } from './formatLastPerformance'

function toNullableRoundedNumber(value) {
  if (value === null || value === undefined || value === '') {
    return null
  }

  const num = Number(value)
  if (!Number.isFinite(num)) {
    return null
  }

  const rounded = Math.round(num * 100) / 100
  return Object.is(rounded, -0) ? 0 : rounded
}

function formatFullSessionDateId(dateString) {
  if (!dateString) {
    return ''
  }

  const parsed = new Date(`${dateString}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) {
    return String(dateString)
  }

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parsed)
}

export function buildExerciseProgressChartData(
  rows = [],
  referenceDate = new Date()
) {
  if (!Array.isArray(rows) || rows.length === 0) {
    return []
  }

  return rows.map((row, index) => {
    const topWeightKg = toNullableRoundedNumber(row?.top_weight_kg)
    const bestE1rm = toNullableRoundedNumber(row?.best_e1rm)
    const totalVolume = toNullableRoundedNumber(row?.total_volume)
    const axisLabel = formatPerformanceDate(row?.session_date, referenceDate)
    const fullDateLabel = formatFullSessionDateId(row?.session_date)

    return {
      pointIndex: index,
      session_id: row?.session_id ?? `point-${index}`,
      session_date: row?.session_date ?? '',
      axisLabel,
      fullDateLabel,
      top_weight_kg: topWeightKg,
      best_e1rm: bestE1rm,
      total_volume: totalVolume,
    }
  })
}

export function summarizeExerciseProgress(rows = []) {
  if (!Array.isArray(rows) || rows.length === 0) {
    return {
      sessionCount: 0,
      maxWeightKg: null,
      maxE1rm: null,
      maxWeightLabel: '—',
      maxE1rmLabel: '—',
    }
  }

  let maxWeightKg = null
  let maxE1rm = null

  for (const row of rows) {
    const weight = toNullableRoundedNumber(row?.top_weight_kg)
    if (weight !== null && (maxWeightKg === null || weight > maxWeightKg)) {
      maxWeightKg = weight
    }

    const e1rm = toNullableRoundedNumber(row?.best_e1rm)
    if (e1rm !== null && (maxE1rm === null || e1rm > maxE1rm)) {
      maxE1rm = e1rm
    }
  }

  return {
    sessionCount: rows.length,
    maxWeightKg,
    maxE1rm,
    maxWeightLabel:
      maxWeightKg !== null ? `${formatWeightId(maxWeightKg)} kg` : '—',
    maxE1rmLabel: maxE1rm !== null ? `${formatWeightId(maxE1rm)} kg` : '—',
  }
}

