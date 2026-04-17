import { createClient } from '@supabase/supabase-js'

const SUPPORTED_CRYPTO = ['BTC', 'ETH', 'USDT', 'BNB', 'DOGE']
const COINGECKO_IDS: Record<string, string> = {
  BTC: 'bitcoin',
  ETH: 'ethereum',
  USDT: 'tether',
  BNB: 'binancecoin',
  DOGE: 'dogecoin',
}

// Server-side Supabase client (uses service role for upsert)
function getSupabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

/**
 * Fetch current crypto prices in USD from CoinGecko and USD/NGN rate
 * from Open Exchange Rates, then cache in Supabase exchange_rates table.
 */
export async function refreshExchangeRates(): Promise<void> {
  const supabase = getSupabaseAdmin()

  // Fetch crypto prices in USD from CoinGecko
  const ids = Object.values(COINGECKO_IDS).join(',')
  const cgUrl = `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd`

  const cgRes = await fetch(cgUrl, {
    headers: { Accept: 'application/json' },
    next: { revalidate: 0 },
  })

  if (!cgRes.ok) {
    throw new Error(`CoinGecko API error: ${cgRes.status}`)
  }

  const cgData = (await cgRes.json()) as Record<string, { usd: number }>

  // Fetch USD/NGN rate
  let usdToNgn = 1600 // fallback rate
  try {
    const oxrKey = process.env.EXCHANGE_RATE_API_KEY
    if (oxrKey) {
      const oxrRes = await fetch(
        `https://openexchangerates.org/api/latest.json?app_id=${oxrKey}&symbols=NGN`,
        { next: { revalidate: 0 } }
      )
      if (oxrRes.ok) {
        const oxrData = (await oxrRes.json()) as { rates: { NGN: number } }
        usdToNgn = oxrData.rates.NGN
      }
    }
  } catch {
    console.warn('OXR rate fetch failed, using fallback NGN rate')
  }

  // Build upsert rows for each crypto → USD and → NGN
  const rows: {
    base_asset: string
    quote_asset: string
    rate: number
    source: string
    fetched_at: string
  }[] = []

  const now = new Date().toISOString()

  for (const [symbol, cgId] of Object.entries(COINGECKO_IDS)) {
    const usdPrice = cgData[cgId]?.usd
    if (!usdPrice) continue

    rows.push({
      base_asset: symbol,
      quote_asset: 'USD',
      rate: usdPrice,
      source: 'coingecko',
      fetched_at: now,
    })

    rows.push({
      base_asset: symbol,
      quote_asset: 'NGN',
      rate: usdPrice * usdToNgn,
      source: 'coingecko+oxr',
      fetched_at: now,
    })
  }

  // USD/NGN pair
  rows.push({
    base_asset: 'USD',
    quote_asset: 'NGN',
    rate: usdToNgn,
    source: 'openexchangerates',
    fetched_at: now,
  })

  await supabase
    .from('exchange_rates')
    .upsert(rows, { onConflict: 'base_asset,quote_asset' })
}

/**
 * Get the exchange rate between two assets.
 * Reads from the cached exchange_rates table.
 * Falls back to refreshing if the cache is stale or empty.
 */
export async function getRate(
  fromAsset: string,
  toAsset: string
): Promise<number> {
  const supabase = getSupabaseAdmin()

  // Direct lookup
  const { data } = await supabase
    .from('exchange_rates')
    .select('rate, fetched_at')
    .eq('base_asset', fromAsset.toUpperCase())
    .eq('quote_asset', toAsset.toUpperCase())
    .single()

  if (data) {
    // Refresh if stale (> 2 minutes)
    const age = Date.now() - new Date(data.fetched_at).getTime()
    if (age > 120_000) {
      // Refresh in background; return current value immediately
      refreshExchangeRates().catch(console.error)
    }
    return Number(data.rate)
  }

  // No cached rate — fetch fresh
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

export { SUPPORTED_CRYPTO }
