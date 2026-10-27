import { useQuery } from '@tanstack/react-query'
import { fetchMasterExercises } from '../api/exercisesApi'

export function useExercises() {
  return useQuery({
    queryKey: ['master_exercises'],
    queryFn: fetchMasterExercises,
  })
}

