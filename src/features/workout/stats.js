export function calculateSessionDurationSeconds(startedAt, finishedAt) {
  if (!startedAt || !finishedAt) {
    return null
  }

  const startMs =
    typeof startedAt === 'number' ? startedAt : Date.parse(startedAt)
  const endMs =
    typeof finishedAt === 'number' ? finishedAt : Date.parse(finishedAt)

  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) {
    return null
  }

  return Math.max(0, Math.floor((endMs - startMs) / 1000))
}

export function formatSessionDuration(durationSeconds) {
  if (
    durationSeconds === null ||
    durationSeconds === undefined ||
    !Number.isFinite(Number(durationSeconds))
  ) {
    return null
  }

  const totalSec = Math.max(0, Math.floor(Number(durationSeconds)))

  if (totalSec < 60) {
    return `${totalSec} dtk`
  }

  const totalMinutes = Math.floor(totalSec / 60)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60

  if (hours === 0) {
    return `${minutes} mnt`
  }

  if (minutes === 0) {
    return `${hours} jam`
  }

  return `${hours} jam ${minutes} mnt`
}

export function calculateTotalVolume(logs = []) {
  if (!Array.isArray(logs) || logs.length === 0) {
    return 0
  }

  let total = 0

  for (const log of logs) {
    const weight = Number(log?.weight_kg)
    const reps = Number(log?.reps)

    if (
      Number.isFinite(weight) &&
      Number.isFinite(reps) &&
      weight >= 0 &&
      reps > 0
    ) {
      total += weight * reps
    }
  }

  return Math.round(total * 100) / 100
}

export function groupLogsByExercise(logs = [], exercises = []) {
  if (!Array.isArray(logs) || logs.length === 0) {
    return []
  }

  const exerciseMetaMap = new Map()
  if (Array.isArray(exercises)) {
    exercises.forEach((ex, idx) => {
      if (ex?.exercise_id) {
        exerciseMetaMap.set(ex.exercise_id, {
          exercise_name: ex.exercise_name || 'Gerakan',
          muscle_group: ex.muscle_group || '',
          order: typeof ex.position === 'number' ? ex.position : idx,
        })
      }
    })
  }

  const groupsMap = new Map()
  let fallbackOrder = 10_000

  for (const log of logs) {
    if (!log?.exercise_id) continue

    if (!groupsMap.has(log.exercise_id)) {
      const meta = exerciseMetaMap.get(log.exercise_id)
      groupsMap.set(log.exercise_id, {
        exercise_id: log.exercise_id,
        exercise_name:
          meta?.exercise_name || log.master_exercises?.name || 'Gerakan',
        muscle_group:
          meta?.muscle_group || log.master_exercises?.muscle_group || '',
        order: meta ? meta.order : fallbackOrder++,
        sets: [],
      })
    }

    groupsMap.get(log.exercise_id).sets.push(log)
  }

  return Array.from(groupsMap.values())
    .sort((a, b) => a.order - b.order)
    .map((group) => {
      const sortedSets = [...group.sets].sort(
        (a, b) => Number(a.set_number) - Number(b.set_number)
      )
      return {
        exercise_id: group.exercise_id,
        exercise_name: group.exercise_name,
        muscle_group: group.muscle_group,
        sets: sortedSets,
        total_volume: calculateTotalVolume(sortedSets),
      }
    })
}

