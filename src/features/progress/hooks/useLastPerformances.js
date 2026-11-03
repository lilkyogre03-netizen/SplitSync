import { useQueries } from '@tanstack/react-query'
import { fetchLastPerformance } from '../api/progressApi'

export function useLastPerformances(exercises = [], sessionId) {
  const uniqueExerciseIds = Array.from(
    new Set((exercises ?? []).map((item) => item?.exercise_id).filter(Boolean))
  )

  const queryResults = useQueries({
    queries: uniqueExerciseIds.map((exerciseId) => ({
      queryKey: ['last-performance', exerciseId, sessionId],
      queryFn: () =>
        fetchLastPerformance({
          exerciseId,
          excludeSessionId: sessionId,
        }),
      enabled: Boolean(exerciseId && sessionId),
    })),
  })

  const byExerciseId = {}
  uniqueExerciseIds.forEach((exerciseId, idx) => {
    byExerciseId[exerciseId] = queryResults[idx]
  })

  return byExerciseId
}

