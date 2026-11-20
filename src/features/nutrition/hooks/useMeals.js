import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { todayJakarta } from '../../../lib/date'
import {
  createMealLog,
  deleteMealLog,
  fetchMealsByDate,
} from '../api/nutritionApi'

export function getRemainingScansQueryKey(userId, dateStr = todayJakarta()) {
  return ['nutrition-remaining-scans', userId, dateStr]
}

export function setCachedRemainingScans(queryClient, userId, remainingScans) {
  if (userId && typeof remainingScans === 'number') {
    queryClient.setQueryData(getRemainingScansQueryKey(userId), remainingScans)
  }
}

export function useRemainingScansCache(userId) {
  return useQuery({
    queryKey: getRemainingScansQueryKey(userId),
    queryFn: () => null,
    enabled: false,
    staleTime: Infinity,
    gcTime: 1000 * 60 * 60 * 24,
  })
}

export function useMealsByDate(userId, loggedOn) {
  return useQuery({
    queryKey: ['meal-logs', userId, loggedOn],
    queryFn: () => fetchMealsByDate(loggedOn),
    enabled: Boolean(userId && loggedOn),
    staleTime: 1000 * 60 * 45,
  })
}

export function useCreateMealLog() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload) => createMealLog(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meal-logs'] })
    },
  })
}

export function useDeleteMealLog() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, photoPath }) => deleteMealLog({ id, photoPath }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meal-logs'] })
    },
  })
}
