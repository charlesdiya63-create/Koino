'use client'

import { useState } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import { makeQueryClient } from '@/lib/query-client'
import { CurrencyProvider } from '@/lib/currency'

export default function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => makeQueryClient())

  return (
    <QueryClientProvider client={queryClient}>
      <CurrencyProvider>{children}</CurrencyProvider>
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: 'var(--color-surface-elevated)',
            color: 'var(--color-text-primary)',
            border: '1px solid var(--color-border)',
            fontFamily: 'var(--font-sans)',
          },
          success: { iconTheme: { primary: 'var(--color-primary)', secondary: 'var(--color-bg)' } },
          error: { iconTheme: { primary: 'var(--color-error)', secondary: 'var(--color-bg)' } },
        }}
      />
    </QueryClientProvider>
  )
}
