import { useQueries, useQuery } from '@tanstack/react-query'
import { fetchExerciseProgress } from '../api/progressApi'

export function useExerciseProgress(exerciseId) {
  return useQuery({
    queryKey: ['exercise-progress', exerciseId],
    queryFn: () => fetchExerciseProgress(exerciseId),
    enabled: Boolean(exerciseId),
  })
}

export function useExercisesProgress(exercises = []) {
  const uniqueExerciseIds = Array.from(
    new Set((exercises ?? []).map((item) => item?.exercise_id).filter(Boolean))
  )

  const queryResults = useQueries({
    queries: uniqueExerciseIds.map((exerciseId) => ({
      queryKey: ['exercise-progress', exerciseId],
      queryFn: () => fetchExerciseProgress(exerciseId),
      enabled: Boolean(exerciseId),
    })),
  })

  const byExerciseId = {}
  uniqueExerciseIds.forEach((exerciseId, idx) => {
    byExerciseId[exerciseId] = queryResults[idx]
  })

  return byExerciseId
}
