const LOWER_BODY_MUSCLE_GROUPS = new Set([
  'quads',
  'hamstrings',
  'glutes',
  'calves',
])

const LOWER_BODY_INCREMENT_KG = 5
const UPPER_BODY_INCREMENT_KG = 2.5

function roundWeight(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) {
    return 0
  }

  const rounded = Math.round(num * 100) / 100
  return Object.is(rounded, -0) ? 0 : rounded
}

function formatWeightId(value) {
  return String(roundWeight(value)).replace('.', ',')
}

export function getWeightIncrementKg(muscleGroup) {
  const normalized = String(muscleGroup ?? '')
    .trim()
    .toLowerCase()

  return LOWER_BODY_MUSCLE_GROUPS.has(normalized)
    ? LOWER_BODY_INCREMENT_KG
    : UPPER_BODY_INCREMENT_KG
}

/**
 * Computes a double-progression workout target suggestion from the user's last performance.
 *
 * Rules:
 * 1. Empty history (`lastSets` has no valid sets):
 *    Returns `type: 'first'`, `weightKg: null`, `repsTarget: repsMin`.
 *
 * 2. Working weight & `increase_weight`:
 *    - `workingWeight` is the highest `weight_kg` recorded in `lastSets`
 *      (lighter warm-up or ramp-up sets are ignored when evaluating working sets).
 *    - `workingSets` are all sets performed at `workingWeight`.
 *    - If `workingWeight > 0`, `workingSets.length >= targetSets`, AND every set in
 *      `workingSets` achieved `reps >= repsMax`, returns `type: 'increase_weight'` with:
 *      - `weightKg = workingWeight + increment` (+5 kg for `quads`, `hamstrings`,
 *        `glutes`, `calves`; +2.5 kg for all other muscle groups)
 *      - `repsTarget = repsMin`
 *
 * 3. Otherwise -> `add_reps`:
 *    - Keeps `weightKg = workingWeight`.
 *    - Formula for `repsTarget`:
 *        `minWorkingReps = Math.min(...workingSets.map(s => s.reps))`
 *        `repsTarget = Math.min(Math.max(repsMin, minWorkingReps + 1), repsMax)`
 *      Explanation:
 *      `minWorkingReps` represents the highest rep floor achieved across ALL working sets
 *      (e.g., for sets of [8, 8, 7], all working sets achieved at least 7 reps).
 *      Adding +1 aims to bring every working set up to the next rep milestone (8 reps).
 *      `Math.max(repsMin, ...)` ensures that if the lifter previously fell below `repsMin`
 *      (e.g., [4, 4, 4] when `repsMin` is 6), the target first aims for `repsMin` (6)
 *      instead of skipping ahead. Finally, `Math.min(..., repsMax)` caps the target at
 *      `repsMax` (useful when sets exceeded `repsMax` or hit `repsMax` on fewer sets than
 *      `targetSets`).
 *
 * 4. Bodyweight / zero-load rule (`workingWeight === 0`):
 *    - Never returns `increase_weight`; always returns `add_reps` with `weightKg: 0`.
 *
 * @param {Object} params
 * @param {Array<{weight_kg: number|string, reps: number|string}>} params.lastSets
 * @param {number} params.targetSets
 * @param {number} params.repsMin
 * @param {number} params.repsMax
 * @param {string} [params.muscleGroup]
 * @returns {{
 *   type: 'first' | 'increase_weight' | 'add_reps',
 *   weightKg: number | null,
 *   repsTarget: number,
 *   message: string
 * }}
 */
export function getProgressionSuggestion({
  lastSets = [],
  targetSets = 3,
  repsMin = 6,
  repsMax = 10,
  muscleGroup = '',
} = {}) {
  const safeTargetSets = Math.max(1, Math.floor(Number(targetSets) || 1))
  const rawMin = Math.max(1, Math.floor(Number(repsMin) || 1))
  const rawMax = Math.max(1, Math.floor(Number(repsMax) || rawMin))
  const safeRepsMin = Math.min(rawMin, rawMax)
  const safeRepsMax = Math.max(rawMin, rawMax)

  const validSets = Array.isArray(lastSets)
    ? lastSets
        .map((item) => ({
          weight: roundWeight(item?.weight_kg),
          reps: Math.floor(Number(item?.reps)),
        }))
        .filter(
          (item) =>
            Number.isFinite(item.weight) &&
            item.weight >= 0 &&
            Number.isFinite(item.reps) &&
            item.reps > 0
        )
    : []

  // Rule 1: No prior history
  if (validSets.length === 0) {
    const rangeLabel =
      safeRepsMin === safeRepsMax
        ? `${safeRepsMin} reps`
        : `${safeRepsMin}-${safeRepsMax} reps`

    return {
      type: 'first',
      weightKg: null,
      repsTarget: safeRepsMin,
      message: `Sesi pertama — pilih beban awal untuk ${safeTargetSets} × ${rangeLabel}`,
    }
  }

  const workingWeight = Math.max(...validSets.map((item) => item.weight))
  const workingSets = validSets.filter((item) => item.weight === workingWeight)

  const hasEnoughSets = workingSets.length >= safeTargetSets
  const allSetsHitTopRange = workingSets.every(
    (item) => item.reps >= safeRepsMax
  )

  // Rule 2 & Rule 4: Increase weight only when workingWeight > 0 and all working sets meet targetSets & repsMax
  if (workingWeight > 0 && hasEnoughSets && allSetsHitTopRange) {
    const increment = getWeightIncrementKg(muscleGroup)
    const nextWeight = roundWeight(workingWeight + increment)
    const formattedNextWeight = formatWeightId(nextWeight)

    return {
      type: 'increase_weight',
      weightKg: nextWeight,
      repsTarget: safeRepsMin,
      message: `Naikkan ke ${formattedNextWeight} kg, mulai dari ${safeRepsMin} reps`,
    }
  }

  // Rule 3 (& Rule 4 fallback for 0 kg): Keep working weight and progress reps
  const minWorkingReps = Math.min(...workingSets.map((item) => item.reps))
  const repsTarget = Math.min(
    Math.max(safeRepsMin, minWorkingReps + 1),
    safeRepsMax
  )

  if (workingWeight === 0) {
    return {
      type: 'add_reps',
      weightKg: 0,
      repsTarget,
      message: `Tanpa beban tambahan, target ${safeTargetSets} × ${repsTarget} reps`,
    }
  }

  const formattedWorkingWeight = formatWeightId(workingWeight)

  if (!hasEnoughSets && allSetsHitTopRange) {
    return {
      type: 'add_reps',
      weightKg: workingWeight,
      repsTarget,
      message: `Pertahankan ${formattedWorkingWeight} kg, lengkapi ${safeTargetSets} set × ${repsTarget} reps`,
    }
  }

  return {
    type: 'add_reps',
    weightKg: workingWeight,
    repsTarget,
    message: `Pertahankan ${formattedWorkingWeight} kg, target ${repsTarget} reps`,
  }
}

