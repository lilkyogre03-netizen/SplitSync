export function formatWeightId(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) {
    return '0'
  }

  const rounded = Math.round(num * 100) / 100
  const normalized = Object.is(rounded, -0) ? 0 : rounded

  return String(normalized).replace('.', ',')
}

export function formatPerformanceDate(dateString, referenceDate = new Date()) {
  if (!dateString) {
    return ''
  }

  const parsed = new Date(`${dateString}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) {
    return String(dateString)
  }

  const isSameYear =
    referenceDate instanceof Date &&
    !Number.isNaN(referenceDate.getTime()) &&
    parsed.getFullYear() === referenceDate.getFullYear()

  const options = isSameYear
    ? { day: 'numeric', month: 'short' }
    : { day: 'numeric', month: 'short', year: 'numeric' }

  return new Intl.DateTimeFormat('id-ID', options).format(parsed)
}

export function formatPerformanceSets(rows = []) {
  if (!Array.isArray(rows) || rows.length === 0) {
    return ''
  }

  const sortedRows = [...rows].sort(
    (a, b) => Number(a.set_number) - Number(b.set_number)
  )

  const weightGroups = []

  for (const row of sortedRows) {
    const rawWeight = Number(row?.weight_kg)
    const normalizedWeight = Number.isFinite(rawWeight)
      ? Math.round(rawWeight * 100) / 100
      : 0
    const reps = Number(row?.reps)
    if (!Number.isFinite(reps) || reps <= 0) {
      continue
    }

    const lastGroup = weightGroups[weightGroups.length - 1]
    if (lastGroup && lastGroup.weight === normalizedWeight) {
      lastGroup.repsList.push(reps)
    } else {
      weightGroups.push({
        weight: normalizedWeight,
        repsList: [reps],
      })
    }
  }

  return weightGroups
    .map((group) => `${formatWeightId(group.weight)} kg × ${group.repsList.join(', ')}`)
    .join(' · ')
}

export function formatLastPerformanceLine(rows = [], referenceDate = new Date()) {
  if (!Array.isArray(rows) || rows.length === 0) {
    return 'Sesi pertama'
  }

  const setsText = formatPerformanceSets(rows)
  if (!setsText) {
    return 'Sesi pertama'
  }

  const dateText = formatPerformanceDate(rows[0]?.session_date, referenceDate)
  if (!dateText) {
    return `Terakhir: ${setsText}`
  }

  return `Terakhir (${dateText}): ${setsText}`
}

