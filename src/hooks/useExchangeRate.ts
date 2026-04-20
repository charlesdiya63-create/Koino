'use client'

import { useQuery } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'
import type { SupportedAsset } from '@/types'
import type { DisplayCurrency } from '@/lib/currency'

/** Approximate fallback when a quote rate isn't in `exchange_rates`.
 *  Only used to bridge USD ↔ NGN when one side is missing. */
const FALLBACK_USD_NGN = 1500

export function useExchangeRate(from: SupportedAsset | string, to: SupportedAsset | string) {
  return useQuery<{ rate: number; fetchedAt: string } | null>({
    queryKey: ['exchange-rate', from, to],
    queryFn: async () => {
      const supabase = createClient()
      const { data } = await supabase
        .from('exchange_rates')
        .select('rate, fetched_at')
        .eq('base_asset', from.toUpperCase())
        .eq('quote_asset', to.toUpperCase())
        .single()

      if (!data) return null
      return { rate: Number(data.rate), fetchedAt: data.fetched_at }
    },
    staleTime: 30_000,
    refetchInterval: 30_000,
    enabled: !!from && !!to,
  })
}

/**
 * Fetch market prices for all supported assets, quoted in the given currency.
 * Returns a map like `{ BTC: 76376, ETH: 2371, USDT: 0.998, ... }`.
 *
 * If the requested quote has no rows, falls back to the other fiat with
 * an approximate conversion — so the UI still renders something sensible
 * while the backend is being seeded for both USD and NGN rates.
 */
export function useAllRates(quote: DisplayCurrency = 'USD') {
  return useQuery<Record<string, number>>({
    queryKey: ['exchange-rates', quote],
    queryFn: async () => {
      const supabase = createClient()

      // Try the preferred quote first
      const { data: preferred } = await supabase
        .from('exchange_rates')
        .select('base_asset, rate')
        .eq('quote_asset', quote)

      const rates: Record<string, number> = { [quote]: 1 }

      if (preferred && preferred.length > 0) {
        preferred.forEach((r) => { rates[r.base_asset] = Number(r.rate) })
        return rates
      }

      // Fallback: fetch the other fiat and convert
      const other: DisplayCurrency = quote === 'USD' ? 'NGN' : 'USD'
      const { data: otherRows } = await supabase
        .from('exchange_rates')
        .select('base_asset, rate')
        .eq('quote_asset', other)

      if (otherRows && otherRows.length > 0) {
        // quote=USD, other=NGN → rate_USD = rate_NGN / FALLBACK_USD_NGN
        // quote=NGN, other=USD → rate_NGN = rate_USD * FALLBACK_USD_NGN
        const factor = quote === 'USD' ? 1 / FALLBACK_USD_NGN : FALLBACK_USD_NGN
        otherRows.forEach((r) => { rates[r.base_asset] = Number(r.rate) * factor })
      }

      return rates
    },
    staleTime: 30_000,
    refetchInterval: 30_000,
  })
}

/** @deprecated Use `useAllRates('NGN')` or `useAllRates(currency)` instead. */
export function useAllNGNRates() {
  return useAllRates('NGN')
}
