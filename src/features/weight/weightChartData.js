import {
  expectedWeightOn,
  movingAverage,
  trackStatus,
  weeklyRate,
} from '../../lib/weight-trend'
import { formatWeightId } from '../progress'

const MS_PER_DAY = 86_400_000

const SHORT_UTC_DATE_FORMATTER = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
})

const FULL_UTC_DATE_FORMATTER = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

function roundToTwoDecimals(value) {
  const rounded = Math.round(value * 100) / 100
  return Object.is(rounded, -0) ? 0 : rounded
}

function toPositiveNumberOrNull(value) {
  if (value === null || value === undefined || value === '') {
    return null
  }
  const num = Number(value)
  return Number.isFinite(num) && num > 0 ? roundToTwoDecimals(num) : null
}

export function dateToUtcTimestamp(dateString) {
  if (
    typeof dateString !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(dateString)
  ) {
    return NaN
  }

  const [year, month, day] = dateString.split('-').map(Number)
  return Date.UTC(year, month - 1, day)
}

export function formatUtcTimestampShortId(timestamp) {
  const num = Number(timestamp)
  if (!Number.isFinite(num)) {
    return ''
  }

  return SHORT_UTC_DATE_FORMATTER.format(new Date(num))
}

export function formatUtcTimestampFullId(timestamp) {
  const num = Number(timestamp)
  if (!Number.isFinite(num)) {
    return ''
  }

  return FULL_UTC_DATE_FORMATTER.format(new Date(num))
}

export function getTrackStatusPresentation(statusCode) {
  if (statusCode === 'ahead') {
    return {
      code: 'ahead',
      label: 'Lebih cepat',
      tone: 'success',
    }
  }

  if (statusCode === 'on_track') {
    return {
      code: 'on_track',
      label: 'Sesuai target',
      tone: 'success',
    }
  }

  if (statusCode === 'behind') {
    return {
      code: 'behind',
      label: 'Tertinggal',
      tone: 'danger',
    }
  }

  return {
    code: null,
    label: '—',
    tone: 'muted',
  }
}

function formatSignedKg(value, suffix = 'kg') {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—'
  }

  const prefix = value > 0 ? '+' : ''
  return `${prefix}${formatWeightId(value)} ${suffix}`
}

export function buildWeightTrendView({
  logs = [],
  profile = null,
  range = '30d',
} = {}) {
  const rawEntries = Array.isArray(logs)
    ? logs.map((item) => ({
        date: item?.logged_on ?? item?.date,
        weightKg: item?.weight_kg ?? item?.weightKg,
      }))
    : []

  const smoothed = movingAverage(rawEntries, 7)

  const profileStartKg = toPositiveNumberOrNull(profile?.start_weight_kg)
  const targetKg = toPositiveNumberOrNull(profile?.target_weight_kg)
  const targetDate =
    typeof profile?.target_date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(profile.target_date)
      ? profile.target_date
      : null

  const hasTargetKg = targetKg !== null
  const hasCompleteTarget = hasTargetKg && Boolean(targetDate)

  const firstEntry = smoothed.length > 0 ? smoothed[0] : null
  const startDate = firstEntry ? firstEntry.date : null
  const startKg = firstEntry ? firstEntry.weightKg : profileStartKg

  const allPoints = smoothed.map((item) => {
    const timestamp = dateToUtcTimestamp(item.date)
    const expectedKg =
      hasCompleteTarget && startDate && startKg !== null
        ? expectedWeightOn(item.date, {
            startDate,
            startKg,
            targetDate,
            targetKg,
          })
        : null

    return {
      date: item.date,
      timestamp,
      axisLabel: formatUtcTimestampShortId(timestamp),
      fullDateLabel: formatUtcTimestampFullId(timestamp),
      weightKg: item.weightKg,
      avgKg: item.avgKg,
      expectedKg,
    }
  })

  let chartPoints = allPoints
  if (allPoints.length > 0 && (range === '30d' || range === '90d')) {
    const windowDays = range === '30d' ? 30 : 90
    const latestTimestamp = allPoints[allPoints.length - 1].timestamp
    const cutoffTimestamp = latestTimestamp - (windowDays - 1) * MS_PER_DAY
    chartPoints = allPoints.filter((point) => point.timestamp >= cutoffTimestamp)
  }

  const latestPoint =
    allPoints.length > 0 ? allPoints[allPoints.length - 1] : null

  const isUsingFallbackStart =
    allPoints.length === 0 && profileStartKg !== null
  const latestWeightKg = latestPoint ? latestPoint.weightKg : profileStartKg
  const latestAvgKg = latestPoint ? latestPoint.avgKg : null
  const ratePerWeek = weeklyRate(smoothed)

  const baseForRemaining =
    latestAvgKg !== null ? latestAvgKg : profileStartKg
  const remainingToTargetKg =
    baseForRemaining !== null && targetKg !== null
      ? roundToTwoDecimals(baseForRemaining - targetKg)
      : null

  const rawStatus =
    latestPoint &&
    latestPoint.expectedKg !== null &&
    startKg !== null &&
    targetKg !== null
      ? trackStatus(
          latestPoint.avgKg,
          latestPoint.expectedKg,
          targetKg - startKg
        )
      : null

  const statusInfo = getTrackStatusPresentation(rawStatus)

  return {
    chartPoints,
    totalEntriesCount: allPoints.length,
    hasCompleteTarget,
    hasTargetKg,
    isUsingFallbackStart,
    summary: {
      latestWeightKg,
      latestWeightLabel:
        latestWeightKg !== null ? `${formatWeightId(latestWeightKg)} kg` : '—',
      latestAvgKg,
      latestAvgLabel:
        latestAvgKg !== null ? `${formatWeightId(latestAvgKg)} kg` : '—',
      ratePerWeek,
      ratePerWeekLabel:
        ratePerWeek !== null ? formatSignedKg(ratePerWeek, 'kg/mgg') : '—',
      remainingToTargetKg,
      remainingToTargetLabel:
        remainingToTargetKg !== null
          ? formatSignedKg(remainingToTargetKg, 'kg')
          : '—',
      status: statusInfo,
    },
  }
}
