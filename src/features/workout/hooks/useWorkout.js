import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createWorkoutSession,
  fetchWorkoutSessionDetail,
  insertWorkoutSet,
} from '../api/workoutApi'

export function useCreateWorkoutSession() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload) => createWorkoutSession(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workout-sessions'] })
    },
  })
}

export function useWorkoutSession(sessionId) {
  return useQuery({
    queryKey: ['workout-session', sessionId],
    queryFn: () => fetchWorkoutSessionDetail(sessionId),
    enabled: Boolean(sessionId),
  })
}

export function useAddWorkoutSet(sessionId) {
  const queryClient = useQueryClient()
  const sessionQueryKey = ['workout-session', sessionId]

  return useMutation({
    mutationFn: (payload) => insertWorkoutSet(payload),
    onMutate: async (newSet) => {
      await queryClient.cancelQueries({ queryKey: sessionQueryKey })

      const previousSession = queryClient.getQueryData(sessionQueryKey)

      if (previousSession) {
        const optimisticLog = {
          id: `optimistic-${newSet.exerciseId}-${newSet.setNumber}-${Date.now()}`,
          session_id: newSet.sessionId,
          user_id: newSet.userId,
          exercise_id: newSet.exerciseId,
          set_number: Number(newSet.setNumber),
          weight_kg: Number(newSet.weightKg),
          reps: Number(newSet.reps),
          created_at: new Date().toISOString(),
          isOptimistic: true,
        }

        queryClient.setQueryData(sessionQueryKey, {
          ...previousSession,
          workout_logs: [...(previousSession.workout_logs ?? []), optimisticLog].sort(
            (a, b) => a.set_number - b.set_number
          ),
        })
      }

      return { previousSession }
    },
    onError: (_err, _newSet, context) => {
      if (context?.previousSession) {
        queryClient.setQueryData(sessionQueryKey, context.previousSession)
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: sessionQueryKey })
    },
  })
}

