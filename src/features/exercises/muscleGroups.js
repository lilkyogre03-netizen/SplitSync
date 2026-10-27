export const MUSCLE_GROUPS = [
  { value: 'all', label: 'Semua' },
  { value: 'chest', label: 'Dada' },
  { value: 'back', label: 'Punggung' },
  { value: 'shoulders', label: 'Bahu' },
  { value: 'biceps', label: 'Bisep' },
  { value: 'triceps', label: 'Trisep' },
  { value: 'forearms', label: 'Lengan Bawah' },
  { value: 'quads', label: 'Paha Depan' },
  { value: 'hamstrings', label: 'Paha Belakang' },
  { value: 'glutes', label: 'Bokong' },
  { value: 'calves', label: 'Betis' },
  { value: 'core', label: 'Inti' },
]

export const MUSCLE_GROUP_OPTIONS = MUSCLE_GROUPS.filter(
  (group) => group.value !== 'all'
)

export const MUSCLE_GROUP_LABELS = Object.fromEntries(
  MUSCLE_GROUP_OPTIONS.map((g) => [g.value, g.label])
)

export function getMuscleGroupLabel(group) {
  return MUSCLE_GROUP_LABELS[group] || group
}

