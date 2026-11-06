const MS_PER_DAY = 86_400_000

function toUtcDayNumber(dateString) {
  if (
    typeof dateString !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(dateString)
  ) {
    return NaN
  }

  const [year, month, day] = dateString.split('-').map(Number)
  return Math.floor(Date.UTC(year, month - 1, day) / MS_PER_DAY)
}

function roundToTwoDecimals(value) {
  const rounded = Math.round(value * 100) / 100
  return Object.is(rounded, -0) ? 0 : rounded
}

function cleanFloat(value) {
  const rounded = Math.round(value * 1_000_000) / 1_000_000
  return Object.is(rounded, -0) ? 0 : rounded
}

/**
 * Computes a calendar-window moving average over daily weight entries.
 *
 * Rules:
 * - Accepts `entries` (`[{ date, weightKg }]`) in any order.
 * - Day differences are calculated using `Date.UTC` (`YYYY-MM-DD`) so local timezones
 *   and Daylight Saving Time (DST) transitions never skew the window.
 * - For each entry on `date`, averages `weightKg` across all entries falling within
 *   the calendar window `[date - (windowDays - 1) .. date]` (for `windowDays = 7`, `[date - 6 .. date]`).
 * - Returns `[{ date, weightKg, avgKg }]` sorted ascending by `date`, with `avgKg`
 *   rounded to 2 decimal places.
 */
export function movingAverage(entries = [], windowDays = 7) {
  if (!Array.isArray(entries) || entries.length === 0) {
    return []
  }

  const safeWindow = Math.max(1, Math.floor(Number(windowDays) || 7))
  const maxDayLag = safeWindow - 1

  const normalized = entries
    .map((item) => ({
      date: item?.date,
      dayNum: toUtcDayNumber(item?.date),
      weightKg: roundToTwoDecimals(Number(item?.weightKg)),
    }))
    .filter(
      (item) =>
        Number.isFinite(item.dayNum) &&
        Number.isFinite(item.weightKg) &&
        item.weightKg > 0
    )
    .sort((a, b) => a.dayNum - b.dayNum)

  return normalized.map((current, index) => {
    const windowStartDay = current.dayNum - maxDayLag
    let sum = 0
    let count = 0

    for (let j = 0; j <= index; j += 1) {
      const candidate = normalized[j]
      if (
        candidate.dayNum >= windowStartDay &&
        candidate.dayNum <= current.dayNum
      ) {
        sum += candidate.weightKg
        count += 1
      }
    }

    const avgKg = count > 0 ? roundToTwoDecimals(sum / count) : current.weightKg

    return {
      date: current.date,
      weightKg: current.weightKg,
      avgKg,
    }
  })
}

/**
 * Calculates the weekly rate of change (kg/week) from smoothed moving-average entries.
 *
 * Rules:
 * - Takes `smoothed` entries (`[{ date, avgKg }]`) and sorts ascending by `date`.
 * - Finds the last entry (`lastEntry`) and searches for the latest entry whose `date`
 *   is `<= (lastEntry.date - 7 days)` using UTC calendar days.
 * - If no entry exists at or before `lastEntry.date - 7 days` (i.e. data spans fewer
 *   than 7 calendar days), returns `null`.
 * - Otherwise returns `lastEntry.avgKg - anchorEntry.avgKg` rounded to 2 decimal places.
 */
export function weeklyRate(smoothed = []) {
  if (!Array.isArray(smoothed) || smoothed.length < 2) {
    return null
  }

  const sorted = smoothed
    .map((item) => ({
      date: item?.date,
      dayNum: toUtcDayNumber(item?.date),
      avgKg: Number(item?.avgKg),
    }))
    .filter((item) => Number.isFinite(item.dayNum) && Number.isFinite(item.avgKg))
    .sort((a, b) => a.dayNum - b.dayNum)

  if (sorted.length < 2) {
    return null
  }

  const lastEntry = sorted[sorted.length - 1]
  const cutoffDay = lastEntry.dayNum - 7

  let anchorEntry = null
  for (let i = sorted.length - 2; i >= 0; i -= 1) {
    if (sorted[i].dayNum <= cutoffDay) {
      anchorEntry = sorted[i]
      break
    }
  }

  if (!anchorEntry) {
    return null
  }

  return roundToTwoDecimals(lastEntry.avgKg - anchorEntry.avgKg)
}

/**
 * Computes the expected weight on a given `date` via linear interpolation between
 * `(startDate, startKg)` and `(targetDate, targetKg)`.
 *
 * Rules:
 * - Uses `Date.UTC` day numbers for exact calendar-day interpolation.
 * - If `startDate == targetDate`, returns `targetKg`.
 * - If `date <= startDate`, clamps to `startKg`.
 * - If `date >= targetDate`, clamps to `targetKg`.
 * - Otherwise interpolates linearly: `startKg + (targetKg - startKg) * ((date - startDate) / (targetDate - startDate))`,
 *   rounded to 2 decimal places.
 */
export function expectedWeightOn(
  date,
  { startDate, startKg, targetDate, targetKg } = {}
) {
  const day = toUtcDayNumber(date)
  const startDay = toUtcDayNumber(startDate)
  const targetDay = toUtcDayNumber(targetDate)
  const startWeight = Number(startKg)
  const targetWeight = Number(targetKg)

  if (
    !Number.isFinite(day) ||
    !Number.isFinite(startDay) ||
    !Number.isFinite(targetDay) ||
    !Number.isFinite(startWeight) ||
    !Number.isFinite(targetWeight)
  ) {
    return null
  }

  if (startDay === targetDay) {
    return roundToTwoDecimals(targetWeight)
  }

  if (day <= startDay) {
    return roundToTwoDecimals(startWeight)
  }

  if (day >= targetDay) {
    return roundToTwoDecimals(targetWeight)
  }

  const progress = (day - startDay) / (targetDay - startDay)
  const interpolated = startWeight + (targetWeight - startWeight) * progress

  return roundToTwoDecimals(interpolated)
}

/**
 * Evaluates whether the user's smoothed weight (`avgKg`) is ahead of, on track with,
 * or behind their expected weight (`expectedKg`).
 *
 * Rules:
 * - `direction` is the sign of `(targetKg - startKg)`: `< 0` for cutting, `> 0` for bulking, `0` for maintenance.
 * - When `direction == 0`: returns `'on_track'` if `|avgKg - expectedKg| <= toleranceKg`, otherwise `'behind'`.
 * - When `direction != 0`: computes `lag = (avgKg - expectedKg) * -sign(direction)`:
 *   - `lag > toleranceKg` -> `'behind'`
 *   - `lag < -toleranceKg` -> `'ahead'`
 *   - Otherwise (`|lag| <= toleranceKg`) -> `'on_track'`.
 */
export function trackStatus(
  avgKg,
  expectedKg,
  direction,
  toleranceKg = 0.3
) {
  const avg = Number(avgKg)
  const expected = Number(expectedKg)
  const rawDir = Number(direction)
  const tolerance = cleanFloat(Math.abs(Number(toleranceKg) || 0))

  const dir = Math.sign(rawDir)

  if (dir === 0) {
    const absDiff = cleanFloat(Math.abs(avg - expected))
    return absDiff <= tolerance ? 'on_track' : 'behind'
  }

  const lag = cleanFloat((avg - expected) * -dir)

  if (lag > tolerance) {
    return 'behind'
  }

  if (lag < -tolerance) {
    return 'ahead'
  }

  return 'on_track'
}
