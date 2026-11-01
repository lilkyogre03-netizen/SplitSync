import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  deleteRoutine,
  fetchRoutineById,
  fetchUserRoutines,
  saveRoutine,
} from '../api/routinesApi'

export function useRoutines(userId) {
  return useQuery({
    queryKey: ['routines', userId],
    queryFn: fetchUserRoutines,
    enabled: Boolean(userId),
  })
}

export function useRoutine(routineId) {
  return useQuery({
    queryKey: ['routine', routineId],
    queryFn: () => fetchRoutineById(routineId),
    enabled: Boolean(routineId),
    refetchOnWindowFocus: false,
  })
}

export function useSaveRoutine() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload) => saveRoutine(payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['routines'] })
      if (variables?.routineId) {
        queryClient.removeQueries({
          queryKey: ['routine', variables.routineId],
        })
      }
    },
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
