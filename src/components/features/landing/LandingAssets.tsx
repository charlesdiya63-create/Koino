'use client'

import { useDisplayAssets } from '@/hooks/usePlatformAssets'
import { useAllRates } from '@/hooks/useExchangeRate'
import { CoinIcon } from '@/components/features/trade/AssetPicker'
import { formatCurrency } from '@/lib/utils'

export default function LandingAssets() {
  const { assets, isLoading } = useDisplayAssets()
  const { data: rates = {} }  = useAllRates('USD')

  const cryptoAssets = assets.filter((d) => d.asset.symbol !== 'NGN')

  return (
    <section id="assets" style={{
      padding: '100px 24px',
      borderTop: '1px solid var(--color-border)',
      borderBottom: '1px solid var(--color-border)',
      background: 'radial-gradient(circle at 20% 20%, rgba(20,184,166,0.05), transparent 60%)',
    }}>
      <div style={{ maxWidth: 1280, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto' }}>
          <div style={{
            display: 'inline-block',
            fontSize: 12, fontWeight: 700,
            color: 'var(--color-primary)',
            textTransform: 'uppercase', letterSpacing: '0.1em',
            padding: '4px 12px',
            backgroundColor: 'rgba(20,184,166,0.1)',
            borderRadius: 'var(--radius-full)',
          }}>
            Supported assets
          </div>
          <h2 style={{
            fontSize: 'clamp(1.75rem, 4.5vw, 2.75rem)',
            fontWeight: 800, lineHeight: 1.1, margin: '16px 0 12px',
            letterSpacing: '-0.03em',
          }}>
            Trade the top cryptocurrencies
          </h2>
          <p style={{ fontSize: '1.0625rem', color: 'var(--color-text-secondary)', margin: 0, lineHeight: 1.6 }}>
            Bitcoin, Ethereum, stablecoins, and everything in between.
            New assets added regularly.
          </p>
        </div>

        {/* Asset grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
          gap: 14,
          marginTop: 56,
        }}>
          {isLoading && Array.from({ length: 8 }).map((_, i) => (
            <div key={i} style={{
              height: 96,
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-lg)',
            }} />
          ))}

          {!isLoading && cryptoAssets.map(({ asset, isGroup, children }) => {
            const price = rates[asset.symbol]
            return (
              <div key={asset.symbol} style={{
                padding: 18,
                backgroundColor: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-lg)',
                transition: 'border-color 150ms ease, transform 150ms ease',
                cursor: 'default',
              }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'var(--color-primary)'
                  e.currentTarget.style.transform = 'translateY(-2px)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'var(--color-border)'
                  e.currentTarget.style.transform = 'translateY(0)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                  <CoinIcon asset={asset.symbol} size={32} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--color-text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {asset.symbol}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--color-text-tertiary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {asset.name}
                    </div>
                  </div>
                </div>
                <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--color-text-primary)', fontFamily: 'var(--font-mono)' }}>
                  {price ? formatCurrency(price, 'USD') : '—'}
                </div>
                {isGroup && (
                  <div style={{ fontSize: 10, color: 'var(--color-text-tertiary)', marginTop: 2, fontWeight: 600 }}>
                    {children.length} networks
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
