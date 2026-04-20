'use client'

import { useQuery } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'
import { useUser } from './useUser'
import type { Transaction } from '@/types'

export function useTransactions(limit = 20) {
  const { data: profile } = useUser()

  return useQuery<Transaction[]>({
    queryKey: ['transactions', profile?.id, limit],
    queryFn: async () => {
      const supabase = createClient()
      const { data } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', profile!.id)
        .order('created_at', { ascending: false })
        .limit(limit)
      return (data ?? []) as Transaction[]
    },
    enabled: !!profile?.id,
    staleTime: 30_000,
  })
}
