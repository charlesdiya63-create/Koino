import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { PlatformAsset } from '@/types'

/**
 * Fetch all platform assets as a symbol-keyed map.
 * Used by CoinIcon and anywhere that needs asset metadata.
 */
export function usePlatformAssets() {
  return useQuery({
    queryKey: ['platform-assets'],
    queryFn: async (): Promise<Record<string, PlatformAsset>> => {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('platform_assets')
        .select('*')
        .order('sort_order', { ascending: true })
      if (error || !data) return {}
      const map: Record<string, PlatformAsset> = {}
      for (const a of data) map[a.symbol] = a as PlatformAsset
      return map
    },
    staleTime: 5 * 60_000,
  })
}

/** A user-facing display entry — either a standalone asset, or a group
 *  (parent + one or more child assets representing networks). */
export interface DisplayAsset {
  /** The asset shown to the user (parent, or ungrouped asset) */
  asset: PlatformAsset
  /** Children — empty array if the asset isn't a group parent */
  children: PlatformAsset[]
  /** Whether this entry represents a multi-network group */
  isGroup: boolean
}

/**
 * Returns the user-facing asset list with children grouped under their parent.
 *
 * Rules:
 *  - Excludes NGN (fiat) and any `is_active = false` rows
 *  - Excludes child assets — they only appear as networks under their parent
 *  - Sorted by `sort_order`
 */
export function useDisplayAssets(): { assets: DisplayAsset[]; isLoading: boolean } {
  const { data: assetsMap, isLoading } = usePlatformAssets()

  const assets = useMemo<DisplayAsset[]>(() => {
    const all = Object.values(assetsMap ?? {})
    const children = all.filter((a) => a.is_active && a.group_symbol)

    // Only parents / ungrouped assets become display entries
    return all
      .filter((a) => a.is_active && a.symbol !== 'NGN' && !a.group_symbol)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map<DisplayAsset>((a) => {
        const kids = children
          .filter((c) => c.group_symbol === a.symbol)
          .sort((x, y) => x.sort_order - y.sort_order)
        return { asset: a, children: kids, isGroup: kids.length > 0 }
      })
  }, [assetsMap])

  return { assets, isLoading }
}

/** Set of asset symbols that are group parents — i.e. at least one child
 *  points to them via group_symbol. Used by the admin deposit-addresses page
 *  to hide the parent row (only children own addresses). */
export function useGroupParentSymbols(): Set<string> {
  const { data: assetsMap } = usePlatformAssets()
  return useMemo(() => {
    const parents = new Set<string>()
    for (const a of Object.values(assetsMap ?? {})) {
      if (a.group_symbol) parents.add(a.group_symbol)
    }
    return parents
  }, [assetsMap])
}
