import { useQuery } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'
import type { PlatformDepositAddress, SupportedAsset } from '@/types'

/**
 * Fetch all network rows for a single asset.
 * One asset can have many networks (e.g. USDT on ERC-20, TRC-20, BEP-20).
 * Rows are filtered to is_active = true and sorted alphabetically by network.
 */
export function useAssetNetworks(asset: SupportedAsset | string | null | undefined) {
  return useQuery({
    queryKey: ['asset-networks', asset],
    enabled: !!asset,
    queryFn: async (): Promise<PlatformDepositAddress[]> => {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('platform_deposit_addresses')
        .select('*')
        .eq('asset', asset!)
        .eq('is_active', true)
        .order('network', { ascending: true })
      if (error || !data) return []
      return data as PlatformDepositAddress[]
    },
    staleTime: 5 * 60_000,
  })
}

/**
 * Convenience wrapper — returns the first (or only) network for an asset.
 * Kept for backward compatibility; prefer useAssetNetworks for multi-network assets.
 */
export function useDepositAddress(asset: SupportedAsset | string) {
  const result = useAssetNetworks(asset)
  return {
    ...result,
    data: result.data?.[0] ?? null,
  }
}

/** Fetch the first deposit address row for every asset (legacy preview). */
export function useAllDepositAddresses() {
  return useQuery({
    queryKey: ['deposit-addresses', 'all'],
    queryFn: async (): Promise<Record<string, PlatformDepositAddress>> => {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('platform_deposit_addresses')
        .select('*')
      if (error || !data) return {}
      const map: Record<string, PlatformDepositAddress> = {}
      for (const row of data) {
        // First-seen wins — good enough for quick previews
        if (!map[row.asset]) map[row.asset] = row as PlatformDepositAddress
      }
      return map
    },
    staleTime: 5 * 60_000,
  })
}
