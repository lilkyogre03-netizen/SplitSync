import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { deleteRoutine, fetchUserRoutines } from '../api/routinesApi'

export function useRoutines(userId) {
  return useQuery({
    queryKey: ['routines', userId],
    queryFn: fetchUserRoutines,
    enabled: Boolean(userId),
  })
}

export function useDeleteRoutine() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (routineId) => deleteRoutine(routineId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['routines'] })
    },
  })
}

