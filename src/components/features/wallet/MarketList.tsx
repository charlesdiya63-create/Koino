'use client'

import { Info } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { useCurrency } from '@/lib/currency'
import { useDisplayAssets } from '@/hooks/usePlatformAssets'
import { Skeleton } from '@/components/ui/Skeleton'
import { CoinIcon } from '@/components/features/trade/AssetPicker'

interface MarketListProps {
  rates: Record<string, number>
  isLoading?: boolean
  /** How many assets to show. Defaults to 5 (dashboard preview). */
  limit?: number
}

export default function MarketList({ rates, isLoading, limit = 5 }: MarketListProps) {
  const { currency } = useCurrency()
  const { assets: displayAssets, isLoading: assetsLoading } = useDisplayAssets()

  // Show only parent groups + ungrouped assets; children don't appear here.
  const rows = displayAssets.slice(0, limit)

  const busy = isLoading || assetsLoading

  if (busy) {
    return (
      <div>
        {Array.from({ length: limit }, (_, i) => i + 1).map((i) => (
          <div key={i} style={{
            display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16,
            padding: '16px 0',
            borderBottom: '1px solid var(--color-border)',
            alignItems: 'center',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Skeleton style={{ width: 36, height: 36, borderRadius: '50%' }} />
              <div>
                <Skeleton style={{ width: 80, height: 14, marginBottom: 6 }} />
                <Skeleton style={{ width: 50, height: 12 }} />
              </div>
            </div>
            <Skeleton style={{ width: 90, height: 14, justifySelf: 'end' }} />
          </div>
        ))}
      </div>
    )
  }

  return (
    <div>
      {/* Table header — hidden on small screens */}
      <div
        className="market-header"
        style={{
          display: 'none',
          gridTemplateColumns: '2fr 1fr',
          gap: 16,
          padding: '12px 0',
          borderBottom: '1px solid var(--color-border)',
        }}
      >
        <span style={{ fontSize: 11, color: 'var(--color-text-tertiary)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
          Name
        </span>
        <span style={{ fontSize: 11, color: 'var(--color-text-tertiary)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', textAlign: 'right', display: 'inline-flex', alignItems: 'center', gap: 4, justifyContent: 'flex-end' }}>
          Price <Info size={11} />
        </span>
      </div>

      {/* Rows */}
      {rows.map(({ asset, isGroup, children }) => {
        const price = rates[asset.symbol] ?? 0
        return (
          <div
            key={asset.symbol}
            className="market-row"
            style={{
              display: 'grid',
              gridTemplateColumns: '2fr 1fr',
              gap: 16,
              padding: '16px 0',
              borderBottom: '1px solid var(--color-border)',
              alignItems: 'center',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
              <CoinIcon asset={asset.symbol} size={36} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--color-text-primary)' }}>
                  {asset.symbol}
                  {isGroup && (
                    <span style={{
                      marginLeft: 6, fontSize: 10, fontWeight: 600,
                      color: 'var(--color-text-tertiary)',
                    }}>
                      · {children.length} networks
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', marginTop: 2 }}>
                  {asset.name}
                </div>
              </div>
            </div>

            <div style={{
              textAlign: 'right',
              fontSize: 'var(--text-sm)',
              fontWeight: 600,
              color: 'var(--color-text-primary)',
              fontFamily: 'var(--font-mono)',
            }}>
              {price > 0 ? formatCurrency(price, currency) : '—'}
            </div>
          </div>
        )
      })}

      <style jsx>{`
        @media (min-width: 768px) {
          :global(.market-header) {
            display: grid !important;
          }
        }
      `}</style>
    </div>
  )
}
