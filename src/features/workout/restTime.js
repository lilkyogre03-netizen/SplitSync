export const DEFAULT_REST_SECONDS = 90
export const EXTRA_REST_SECONDS = 30
export const MAX_REST_SECONDS = 3600

export function calculateRestSeconds(previousSavedAt, nowMs = Date.now()) {
  if (previousSavedAt === null || previousSavedAt === undefined) {
    return null
  }

  const prevMs =
    typeof previousSavedAt === 'number'
      ? previousSavedAt
      : Date.parse(previousSavedAt)

  if (!Number.isFinite(prevMs) || !Number.isFinite(nowMs)) {
    return null
  }

  const diffSeconds = Math.floor((nowMs - prevMs) / 1000)

  if (diffSeconds < 0) {
    return 0
  }

  if (diffSeconds > MAX_REST_SECONDS) {
    return MAX_REST_SECONDS
  }

  return diffSeconds
}

export function getLatestSavedTimestamp(logs = [], lastSavedAtMs = null) {
  if (!Array.isArray(logs) || logs.length === 0) {
    return null
  }

  if (typeof lastSavedAtMs === 'number' && Number.isFinite(lastSavedAtMs)) {
    return lastSavedAtMs
  }

  let latestMs = null

  for (const log of logs) {
    if (!log?.created_at) continue
    const parsed = Date.parse(log.created_at)
    if (Number.isFinite(parsed) && (latestMs === null || parsed > latestMs)) {
      latestMs = parsed
    }
  }

  return latestMs
}

export function getRemainingSeconds(endAtMs, nowMs = Date.now()) {
  if (!Number.isFinite(endAtMs) || !Number.isFinite(nowMs)) {
    return 0
  }

  const remainingMs = endAtMs - nowMs
  if (remainingMs <= 0) {
    return 0
  }

  return Math.ceil(remainingMs / 1000)
}

export function formatRestCountdown(totalSeconds) {
  const safeSeconds = Math.max(0, Math.floor(Number(totalSeconds) || 0))
  const minutes = Math.floor(safeSeconds / 60)
  const seconds = safeSeconds % 60

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

