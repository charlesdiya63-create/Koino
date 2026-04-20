'use client'

import { useAllRates } from '@/hooks/useExchangeRate'
import { useDisplayAssets } from '@/hooks/usePlatformAssets'
import { CoinIcon } from '@/components/features/trade/AssetPicker'
import { formatCurrency } from '@/lib/utils'

/** Infinite-scrolling strip of live asset prices.
 *  Pulls from the cached exchange_rates table (refreshed by admin). */
export default function LandingTicker() {
  const { data: rates = {} } = useAllRates('USD')
  const { assets } = useDisplayAssets()

  // Only show assets we actually have a USD price for
  const items = assets
    .filter((d) => d.asset.symbol !== 'NGN' && rates[d.asset.symbol])
    .map((d) => ({ symbol: d.asset.symbol, price: rates[d.asset.symbol] }))

  if (items.length === 0) return null

  // Duplicate the list so the CSS marquee loops seamlessly
  const loop = [...items, ...items]

  return (
    <section style={{
      backgroundColor: 'var(--color-surface)',
      borderTop: '1px solid var(--color-border)',
      borderBottom: '1px solid var(--color-border)',
      overflow: 'hidden',
      padding: '18px 0',
    }}>
      <div className="ticker-track" style={{
        display: 'flex', gap: 40, alignItems: 'center',
        whiteSpace: 'nowrap',
        animation: 'ticker-marquee 40s linear infinite',
      }}>
        {loop.map((it, i) => (
          <div key={`${it.symbol}-${i}`} style={{
            display: 'inline-flex', alignItems: 'center', gap: 10, flexShrink: 0,
          }}>
            <CoinIcon asset={it.symbol} size={22} />
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--color-text-primary)' }}>
              {it.symbol}
            </span>
            <span style={{ fontSize: 13, color: 'var(--color-text-secondary)', fontFamily: 'var(--font-mono)' }}>
              {formatCurrency(it.price, 'USD')}
            </span>
          </div>
        ))}
      </div>

      <style jsx>{`
        @keyframes ticker-marquee {
          0%   { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        :global(.ticker-track):hover {
          animation-play-state: paused;
        }
      `}</style>
    </section>
  )
}
