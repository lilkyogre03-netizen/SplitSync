import { todayJakarta } from './date'

const MS_PER_DAY = 86_400_000
const MS_PER_24_HOURS = 24 * 60 * 60 * 1000

function parseIsoDateToUtcMs(dateString) {
  if (
    typeof dateString !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(dateString)
  ) {
    return NaN
  }

  const [year, month, day] = dateString.split('-').map(Number)
  const utcMs = Date.UTC(year, month - 1, day)
  const check = new Date(utcMs)

  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return NaN
  }

  return utcMs
}

/**
 * Formats a `YYYY-MM-DD` date string relative to `todayString` (defaults to `todayJakarta()`).
 * Uses `Date.UTC` so day math is immune to timezone/DST shifts and never calls `toISOString()`.
 *
 * @param {string|null|undefined} dateString
 * @param {string} [todayString]
 * @returns {string|null}
 */
export function relativeDayLabel(dateString, todayString = todayJakarta()) {
  const dateMs = parseIsoDateToUtcMs(dateString)
  const todayMs = parseIsoDateToUtcMs(todayString)

  if (!Number.isFinite(dateMs) || !Number.isFinite(todayMs)) {
    return null
  }

  const diffDays = Math.round((todayMs - dateMs) / MS_PER_DAY)

  if (diffDays === 0) {
    return 'Hari ini'
  }

  if (diffDays === 1) {
    return 'Kemarin'
  }

  if (diffDays > 1) {
    return `${diffDays} hari lalu`
  }

  return dateString
}

/**
 * Reduces a list of workout sessions into a map of `{ [routine_id]: latest_session_date }`.
 * Intended to run client-side over the most recent 100 sessions.
 *
 * @param {Array<{ routine_id?: string|null, session_date?: string|null }>} [sessions=[]]
 * @returns {Record<string, string>}
 */
export function lastDoneByRoutine(sessions = []) {
  if (!Array.isArray(sessions) || sessions.length === 0) {
    return {}
  }

  return sessions.reduce((acc, session) => {
    const routineId = session?.routine_id
    const dateStr = session?.session_date

    if (!routineId || !Number.isFinite(parseIsoDateToUtcMs(dateStr))) {
      return acc
    }

    if (!acc[routineId] || dateStr > acc[routineId]) {
      acc[routineId] = dateStr
    }

    return acc
  }, {})
}

/**
 * Finds the most recent unfinished session whose `started_at` falls within the last 24 hours.
 *
 * @param {Array<Object>} [sessions=[]]
 * @param {number} [nowMs=Date.now()]
 * @param {number} [maxAgeMs=86400000]
 * @returns {Object|null}
 */
export function findLatestActiveSession(
  sessions = [],
  nowMs = Date.now(),
  maxAgeMs = MS_PER_24_HOURS
) {
  if (!Array.isArray(sessions) || sessions.length === 0) {
    return null
  }

  let latestSession = null
  let latestStartMs = -Infinity

  for (const session of sessions) {
    if (!session || session.finished_at || !session.started_at) {
      continue
    }

    const startMs =
      typeof session.started_at === 'number'
        ? session.started_at
        : Date.parse(session.started_at)

    if (!Number.isFinite(startMs)) {
      continue
    }

    const ageMs = nowMs - startMs
    if (ageMs > maxAgeMs || startMs > nowMs + 60_000) {
      continue
    }

    if (startMs > latestStartMs) {
      latestStartMs = startMs
      latestSession = session
    }
  }

  return latestSession
}

/**
 * Formats an ISO timestamp as a concise Indonesian relative start time (e.g. "15 mnt lalu").
 *
 * @param {string|number|null|undefined} startedAt
 * @param {number} [nowMs=Date.now()]
 * @returns {string}
 */
export function formatRelativeStartedAt(startedAt, nowMs = Date.now()) {
  if (!startedAt) return ''

  const startMs =
    typeof startedAt === 'number' ? startedAt : Date.parse(startedAt)

  if (!Number.isFinite(startMs)) {
    return ''
  }

  const diffMinutes = Math.max(0, Math.floor((nowMs - startMs) / 60_000))

  if (diffMinutes < 1) {
    return 'Baru saja'
  }

  if (diffMinutes < 60) {
    return `${diffMinutes} mnt lalu`
  }

  const hours = Math.floor(diffMinutes / 60)
  return `${hours} jam lalu`
}

/**
 * Builds a concise summary with at most 3 exercise names plus "+N lainnya".
 *
 * @param {Array<Object>} [routineExercises=[]]
 * @param {number} [maxVisible=3]
 * @returns {string}
 */
export function formatRoutineExerciseSummary(
  routineExercises = [],
  maxVisible = 3
) {
  if (!Array.isArray(routineExercises) || routineExercises.length === 0) {
    return 'Belum ada gerakan di rutinitas ini'
  }

  const names = routineExercises
    .map((item) => item?.master_exercises?.name || item?.name)
    .filter(Boolean)

  if (names.length === 0) {
    return 'Belum ada gerakan di rutinitas ini'
  }

  if (names.length <= maxVisible) {
    return names.join(' · ')
  }

  const remaining = names.length - maxVisible
  return `${names.slice(0, maxVisible).join(' · ')} +${remaining} lainnya`
}
