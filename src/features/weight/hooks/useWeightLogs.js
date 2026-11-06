import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  deleteWeightLog,
  fetchWeightLogs,
  upsertWeightLog,
} from '../api/weightApi'

export function useWeightLogs(userId) {
  return useQuery({
    queryKey: ['weight-logs', userId],
    queryFn: fetchWeightLogs,
    enabled: Boolean(userId),
  })
}

export function useUpsertWeightLog() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload) => upsertWeightLog(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['weight-logs'] })
    },
  })
}

export function useDeleteWeightLog() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (logId) => deleteWeightLog(logId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['weight-logs'] })
    },
  })
}
