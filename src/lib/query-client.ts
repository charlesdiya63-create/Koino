import { QueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'

export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: 1,
      },
      mutations: {
        onError: (error: unknown) => {
          const message = error instanceof Error ? error.message : 'Something went wrong'
          toast.error(message)
        },
      },
    },
  })
}
