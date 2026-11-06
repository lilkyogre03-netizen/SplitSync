import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  deleteWeightLog,
  fetchRecentWeightLogs,
  upsertWeightLog,
} from '../api/weightApi'

export function useWeightLogs(userId, limit = 14) {
  return useQuery({
    queryKey: ['weight-logs', userId, limit],
    queryFn: () => fetchRecentWeightLogs(limit),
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
