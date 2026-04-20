import { useQuery } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'
import type { DisplayAsset } from '@/hooks/usePlatformAssets'

export interface WithdrawNetworkOption {
  /** The user-facing network label — what we pass to the RPC */
  network: string
  /** The row's asset symbol in platform_deposit_addresses (e.g. USDT_ERC20) */
  configAsset: string
  fee: number
  feeAsset: string              // Native gas token (TRX, ETH, BNB, …)
  minWithdrawal: number
  memo: string | null
  address: string | null
}

/**
 * Return all network options available for withdrawing a user-facing asset.
 * - For an ungrouped asset (e.g. BTC): returns the rows directly associated
 *   with that asset in platform_deposit_addresses.
 * - For a grouped asset (e.g. USDT parent): returns the rows associated with
 *   any of its child assets (USDT_ERC20, USDT_TRC20, USDT_BEP20).
 */
export function useWithdrawNetworks(displayAsset: DisplayAsset | null) {
  return useQuery({
    queryKey: ['withdraw-networks', displayAsset?.asset.symbol, displayAsset?.children.map((c) => c.symbol)],
    enabled: !!displayAsset,
    queryFn: async (): Promise<WithdrawNetworkOption[]> => {
      if (!displayAsset) return []
      const supabase = createClient()

      // Build the list of symbols to look up
      const symbols = displayAsset.isGroup
        ? displayAsset.children.map((c) => c.symbol)
        : [displayAsset.asset.symbol]

      const { data, error } = await supabase
        .from('platform_deposit_addresses')
        .select('asset, network, network_fee, min_withdrawal, fee_asset, memo, address, is_active')
        .in('asset', symbols)
        .eq('is_active', true)

      if (error || !data) return []

      return data
        .filter((r) => r.network)
        .map((r) => ({
          network:       r.network as string,
          configAsset:   r.asset,
          fee:           parseFloat(r.network_fee ?? '0'),
          feeAsset:      r.fee_asset ?? r.asset,
          minWithdrawal: parseFloat(r.min_withdrawal ?? '0'),
          memo:          r.memo,
          address:       r.address,
        }))
        .sort((a, b) => a.network.localeCompare(b.network))
    },
    staleTime: 5 * 60_000,
  })
}
