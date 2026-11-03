import { useQuery } from '@tanstack/react-query'
import {
  fetchMasterExerciseById,
  fetchMasterExercises,
} from '../api/exercisesApi'

export function useExercises() {
  return useQuery({
    queryKey: ['master_exercises'],
    queryFn: fetchMasterExercises,
  })
}

export function useExercise(id) {
  return useQuery({
    queryKey: ['master_exercise', id],
    queryFn: () => fetchMasterExerciseById(id),
    enabled: Boolean(id),
  })
}
