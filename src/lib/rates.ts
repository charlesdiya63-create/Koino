import { createClient } from '@supabase/supabase-js'

// Server-side Supabase client (uses service role for upsert)
function getSupabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

/**
 * Fetch current crypto prices in USD from CoinGecko (for every asset
 * in `platform_assets` that has a `coingecko_id`), plus the USD/NGN
 * rate from Open Exchange Rates, and cache everything in the
 * `exchange_rates` table.
 */
export async function refreshExchangeRates(): Promise<{ inserted: number }> {
  const supabase = getSupabaseAdmin()

  // 1. Dynamically pull the asset list from platform_assets
  const { data: assets, error } = await supabase
    .from('platform_assets')
    .select('symbol, coingecko_id, group_symbol')
    .eq('is_active', true)

  if (error) throw error

  // Build symbol → coingecko_id map, skipping fiat (NGN) and children that
  // share their parent's rate (they don't own wallets).
  const assetMap = new Map<string, string>()
  for (const a of assets ?? []) {
    if (!a.coingecko_id) continue
    if (a.symbol === 'NGN') continue
    if (a.group_symbol) continue // children use parent rate via symbol
    assetMap.set(a.symbol, a.coingecko_id)
  }

  if (assetMap.size === 0) {
    throw new Error('No assets with coingecko_id configured')
  }

  // 2. Fetch prices from CoinGecko in a single call
  const ids = Array.from(new Set(assetMap.values())).join(',')
  const cgUrl = `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd`

  const cgRes = await fetch(cgUrl, {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  })
  if (!cgRes.ok) {
    throw new Error(`CoinGecko API error: ${cgRes.status}`)
  }
  const cgData = (await cgRes.json()) as Record<string, { usd?: number }>

  // 3. USD → NGN rate (fallback if OXR key missing/fails)
  let usdToNgn = 1600
  try {
    const oxrKey = process.env.EXCHANGE_RATE_API_KEY
    if (oxrKey) {
      const oxrRes = await fetch(
        `https://openexchangerates.org/api/latest.json?app_id=${oxrKey}&symbols=NGN`,
        { cache: 'no-store' }
      )
      if (oxrRes.ok) {
        const oxrData = (await oxrRes.json()) as { rates: { NGN: number } }
        usdToNgn = oxrData.rates.NGN
      }
    }
  } catch {
    console.warn('OXR rate fetch failed, using fallback NGN rate')
  }

  // 4. Build upsert rows
  const rows: {
    base_asset: string
    quote_asset: string
    rate: number
    source: string
    fetched_at: string
  }[] = []
  const now = new Date().toISOString()

  for (const [symbol, cgId] of assetMap) {
    const usdPrice = cgData[cgId]?.usd
    if (!usdPrice) continue

    rows.push({ base_asset: symbol, quote_asset: 'USD', rate: usdPrice,
                source: 'coingecko', fetched_at: now })
    rows.push({ base_asset: symbol, quote_asset: 'NGN', rate: usdPrice * usdToNgn,
                source: 'coingecko+oxr', fetched_at: now })
  }

  // USD ↔ NGN pair
  rows.push({ base_asset: 'USD', quote_asset: 'NGN', rate: usdToNgn,
              source: 'openexchangerates', fetched_at: now })

  if (rows.length === 0) throw new Error('No rates fetched from CoinGecko')

  const { error: upsertErr } = await supabase
    .from('exchange_rates')
    .upsert(rows, { onConflict: 'base_asset,quote_asset' })
  if (upsertErr) throw upsertErr

  return { inserted: rows.length }
}

/**
 * Get the exchange rate between two assets.
 * Reads from the cached `exchange_rates` table.
 * Falls back to refreshing if the cache is stale or empty.
 */
export async function getRate(
  fromAsset: string,
  toAsset: string
): Promise<number> {
  const supabase = getSupabaseAdmin()

  const { data } = await supabase
    .from('exchange_rates')
    .select('rate, fetched_at')
    .eq('base_asset', fromAsset.toUpperCase())
    .eq('quote_asset', toAsset.toUpperCase())
    .single()

  if (data) {
    const age = Date.now() - new Date(data.fetched_at).getTime()
    if (age > 120_000) {
      refreshExchangeRates().catch(console.error)
    }
    return Number(data.rate)
  }

  await refreshExchangeRates()

  const { data: fresh } = await supabase
    .from('exchange_rates')
    .select('rate')
    .eq('base_asset', fromAsset.toUpperCase())
    .eq('quote_asset', toAsset.toUpperCase())
    .single()

  if (!fresh) {
    throw new Error(`No exchange rate found for ${fromAsset}/${toAsset}`)
  }

  return Number(fresh.rate)
}
