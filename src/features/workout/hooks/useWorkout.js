import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { DEFAULT_PAGE_SIZE, parsePositivePage } from '../../../lib/pagination'
import {
  createWorkoutSession,
  deleteWorkoutSession,
  deleteWorkoutSet,
  fetchRecentWorkoutSessionsSummary,
  fetchWorkoutHistory,
  fetchWorkoutHistoryPage,
  fetchWorkoutSessionDetail,
  finishWorkoutSession,
  insertWorkoutSet,
  updateWorkoutSet,
} from '../api/workoutApi'

function invalidateOtherSessionsLastPerformance(queryClient, activeSessionId) {
  queryClient.invalidateQueries({
    predicate: (query) =>
      query.queryKey[0] === 'last-performance' &&
      query.queryKey[2] !== activeSessionId,
  })
}

export function useWorkoutHistory(userId) {
  return useQuery({
    queryKey: ['workout-sessions', userId],
    queryFn: fetchWorkoutHistory,
    enabled: Boolean(userId),
  })
}

export function useWorkoutHistoryPage(
  userId,
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE
) {
  const safePage = parsePositivePage(page, 1)

  return useQuery({
    queryKey: ['workout-sessions', userId, 'page', safePage, pageSize],
    queryFn: () => fetchWorkoutHistoryPage({ page: safePage, pageSize }),
    enabled: Boolean(userId),
    placeholderData: keepPreviousData,
  })
}

export function useRecentWorkoutSessions(userId, limit = 100) {
  return useQuery({
    queryKey: ['workout-sessions', userId, 'recent', limit],
    queryFn: () => fetchRecentWorkoutSessionsSummary(limit),
    enabled: Boolean(userId),
  })
}

export function useCreateWorkoutSession() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload) => createWorkoutSession(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workout-sessions'] })
    },
  })
}

export function useFinishWorkoutSession() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (sessionId) => finishWorkoutSession(sessionId),
    onSuccess: (_data, sessionId) => {
      queryClient.invalidateQueries({ queryKey: ['workout-sessions'] })
      queryClient.invalidateQueries({
        queryKey: ['workout-session', sessionId],
      })
      queryClient.invalidateQueries({ queryKey: ['last-performance'] })
      queryClient.invalidateQueries({ queryKey: ['exercise-progress'] })
    },
  })
}

export function useDeleteWorkoutSession() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (sessionId) => deleteWorkoutSession(sessionId),
    onSuccess: (_data, sessionId) => {
      queryClient.removeQueries({
        queryKey: ['workout-session', sessionId],
      })
      queryClient.invalidateQueries({ queryKey: ['workout-sessions'] })
      queryClient.invalidateQueries({ queryKey: ['last-performance'] })
      queryClient.invalidateQueries({ queryKey: ['exercise-progress'] })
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
          rest_seconds:
            newSet.restSeconds === null || newSet.restSeconds === undefined
              ? null
              : Number(newSet.restSeconds),
          created_at: new Date().toISOString(),
          isOptimistic: true,
        }

        queryClient.setQueryData(sessionQueryKey, {
          ...previousSession,
          workout_logs: [
            ...(previousSession.workout_logs ?? []),
            optimisticLog,
          ].sort((a, b) => a.set_number - b.set_number),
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
      queryClient.invalidateQueries({ queryKey: ['workout-sessions'] })
      queryClient.invalidateQueries({ queryKey: ['exercise-progress'] })
      invalidateOtherSessionsLastPerformance(queryClient, sessionId)
    },
  })
}

export function useUpdateWorkoutSet(sessionId) {
  const queryClient = useQueryClient()
  const sessionQueryKey = ['workout-session', sessionId]

  return useMutation({
    mutationFn: (payload) => updateWorkoutSet(payload),
    onMutate: async (updated) => {
      await queryClient.cancelQueries({ queryKey: sessionQueryKey })

      const previousSession = queryClient.getQueryData(sessionQueryKey)

      if (previousSession) {
        queryClient.setQueryData(sessionQueryKey, {
          ...previousSession,
          workout_logs: (previousSession.workout_logs ?? []).map((log) =>
            log.id === updated.logId
              ? {
                  ...log,
                  weight_kg: Number(updated.weightKg),
                  reps: Number(updated.reps),
                  isOptimistic: true,
                }
              : log
          ),
        })
      }

      return { previousSession }
    },
    onError: (_err, _updated, context) => {
      if (context?.previousSession) {
        queryClient.setQueryData(sessionQueryKey, context.previousSession)
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: sessionQueryKey })
      queryClient.invalidateQueries({ queryKey: ['workout-sessions'] })
      queryClient.invalidateQueries({ queryKey: ['exercise-progress'] })
      invalidateOtherSessionsLastPerformance(queryClient, sessionId)
    },
  })
}

export function useDeleteWorkoutSet(sessionId) {
  const queryClient = useQueryClient()
  const sessionQueryKey = ['workout-session', sessionId]

  return useMutation({
    mutationFn: ({ logId }) => deleteWorkoutSet(logId),
    onMutate: async ({ logId }) => {
      await queryClient.cancelQueries({ queryKey: sessionQueryKey })

      const previousSession = queryClient.getQueryData(sessionQueryKey)

      if (previousSession) {
        const logs = previousSession.workout_logs ?? []
        const deletedLog = logs.find((item) => item.id === logId)

        if (deletedLog) {
          const remainingOtherLogs = logs.filter(
            (item) => item.exercise_id !== deletedLog.exercise_id
          )
          const renumberedExerciseLogs = logs
            .filter(
              (item) =>
                item.exercise_id === deletedLog.exercise_id &&
                item.id !== logId
            )
            .sort((a, b) => a.set_number - b.set_number)
            .map((item, idx) => ({
              ...item,
              set_number: idx + 1,
            }))

          queryClient.setQueryData(sessionQueryKey, {
            ...previousSession,
            workout_logs: [
              ...remainingOtherLogs,
              ...renumberedExerciseLogs,
            ].sort((a, b) => a.set_number - b.set_number),
          })
        }
      }

      return { previousSession }
    },
    onError: (_err, _vars, context) => {
      if (context?.previousSession) {
        queryClient.setQueryData(sessionQueryKey, context.previousSession)
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: sessionQueryKey })
      queryClient.invalidateQueries({ queryKey: ['workout-sessions'] })
      queryClient.invalidateQueries({ queryKey: ['exercise-progress'] })
      invalidateOtherSessionsLastPerformance(queryClient, sessionId)
    },
  })
}
