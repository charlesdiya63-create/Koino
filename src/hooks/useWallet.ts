'use client'

import { useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'
import { useUser } from './useUser'
import type { Wallet } from '@/types'

export function useWallets() {
  const { data: profile } = useUser()
  const queryClient = useQueryClient()

  const query = useQuery<Wallet[]>({
    queryKey: ['wallets', profile?.id],
    queryFn: async () => {
      const supabase = createClient()
      const { data } = await supabase
        .from('wallets')
        .select('*')
        .eq('user_id', profile!.id)
        .order('asset')
      return (data ?? []) as Wallet[]
    },
    enabled: !!profile?.id,
    staleTime: 30_000,
  })

  // Realtime: invalidate wallets query on any wallet change for this user
  useEffect(() => {
    if (!profile?.id) return

    const supabase = createClient()
    const channel = supabase
      .channel(`wallets:${profile.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'wallets',
          filter: `user_id=eq.${profile.id}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['wallets', profile.id] })
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [profile?.id, queryClient])

  return query
}
