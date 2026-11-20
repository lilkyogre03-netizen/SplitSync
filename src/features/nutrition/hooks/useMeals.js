import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createMealLog } from '../api/nutritionApi'

export function useCreateMealLog() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload) => createMealLog(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meal-logs'] })
    },
  })
}
