const MAX_PR_REPS = 12

function roundToOneDecimal(value) {
  const rounded = Math.round(value * 10) / 10
  return Object.is(rounded, -0) ? 0 : rounded
}

/**
 * Computes estimated 1RM using the Epley formula: `weight * (1 + reps / 30)`.
 * Only valid for `weightKg > 0` and `1 <= reps <= 12` (rounded to 1 decimal place
 * to match SQL `round(..., 1)` in `get_exercise_progress`).
 */
export function calculateE1rm(weightKg, reps) {
  const weight = Number(weightKg)
  const repCount = Number(reps)

  if (
    !Number.isFinite(weight) ||
    weight <= 0 ||
    !Number.isFinite(repCount) ||
    !Number.isInteger(repCount) ||
    repCount < 1 ||
    repCount > MAX_PR_REPS
  ) {
    return null
  }

  return roundToOneDecimal(weight * (1 + repCount / 30))
}

/**
 * Extracts the highest `best_e1rm` across prior sessions from `get_exercise_progress` rows,
 * excluding `excludeSessionId` (the active workout session).
 */
export function getPreviousBestE1rm(progressRows = [], excludeSessionId = null) {
  if (!Array.isArray(progressRows) || progressRows.length === 0) {
    return null
  }

  let best = null

  for (const row of progressRows) {
    if (excludeSessionId && row?.session_id === excludeSessionId) {
      continue
    }

    if (
      row?.best_e1rm === null ||
      row?.best_e1rm === undefined ||
      row?.best_e1rm === ''
    ) {
      continue
    }

    const parsed = Number(row.best_e1rm)
    if (!Number.isFinite(parsed) || parsed <= 0) {
      continue
    }

    const rounded = roundToOneDecimal(parsed)
    if (best === null || rounded > best) {
      best = rounded
    }
  }

  return best
}

/**
 * Determines whether a logged set qualifies as a new Personal Record (PR).
 *
 * Rules:
 * - `e1RM = weight * (1 + reps / 30)` only for `1 <= reps <= 12` (above 12 reps: never PR).
 * - Without a valid positive `previousBestE1rm` (first session for this exercise): never PR.
 * - PR only when the new `e1RM` is strictly greater than `previousBestE1rm`.
 */
export function isPersonalRecord({ weightKg, reps, previousBestE1rm } = {}) {
  if (
    previousBestE1rm === null ||
    previousBestE1rm === undefined ||
    previousBestE1rm === ''
  ) {
    return false
  }

  const prevBestNum = Number(previousBestE1rm)
  if (!Number.isFinite(prevBestNum) || prevBestNum <= 0) {
    return false
  }

  const currentE1rm = calculateE1rm(weightKg, reps)
  if (currentE1rm === null) {
    return false
  }

  const prevBestRounded = roundToOneDecimal(prevBestNum)
  return currentE1rm > prevBestRounded
}

