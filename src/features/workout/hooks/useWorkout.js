import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createWorkoutSession } from '../api/workoutApi'

export function useCreateWorkoutSession() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload) => createWorkoutSession(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workout-sessions'] })
    },
  })
}

