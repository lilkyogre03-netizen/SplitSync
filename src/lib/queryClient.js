import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { isSessionExpiredError } from './sessionError'

let sessionExpiredHandler = null
let isHandlingExpiry = false

export function setSessionExpiredHandler(handler) {
  sessionExpiredHandler = handler
  return () => {
    if (sessionExpiredHandler === handler) {
      sessionExpiredHandler = null
    }
  }
}

function handlePotentialSessionExpiry(error) {
  if (!isSessionExpiredError(error) || !sessionExpiredHandler || isHandlingExpiry) {
    return
  }

  isHandlingExpiry = true
  Promise.resolve(sessionExpiredHandler()).finally(() => {
    isHandlingExpiry = false
  })
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: handlePotentialSessionExpiry,
  }),
  mutationCache: new MutationCache({
    onError: handlePotentialSessionExpiry,
  }),
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 menit
      retry: (failureCount, error) =>
        !isSessionExpiredError(error) && failureCount < 1,
    },
  },
})
