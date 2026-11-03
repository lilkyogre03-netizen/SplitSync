import { useQuery } from '@tanstack/react-query'
import { fetchExerciseProgress } from '../api/progressApi'

export function useExerciseProgress(exerciseId) {
  return useQuery({
    queryKey: ['exercise-progress', exerciseId],
    queryFn: () => fetchExerciseProgress(exerciseId),
    enabled: Boolean(exerciseId),
  })
}

