'use client'

import Link from 'next/link'
import { formatCurrency, formatCrypto, parseNumeric } from '@/lib/utils'
import { useCurrency } from '@/lib/currency'
import { useDisplayAssets } from '@/hooks/usePlatformAssets'
import { Skeleton } from '@/components/ui/Skeleton'
import { Button } from '@/components/ui/Button'
import { CoinIcon } from '@/components/features/trade/AssetPicker'
import type { Wallet, SupportedAsset } from '@/types'

interface AssetListProps {
  wallets: Wallet[]
  rates: Record<string, number>
  isLoading?: boolean
}

export default function AssetList({ wallets, rates, isLoading }: AssetListProps) {
  const { currency } = useCurrency()
  const { assets: displayAssets, isLoading: assetsLoading } = useDisplayAssets()

  if (isLoading || assetsLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {[1, 2, 3, 4].map((i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 0' }}>
            <Skeleton style={{ width: 40, height: 40, borderRadius: '50%' }} />
            <div style={{ flex: 1 }}>
              <Skeleton style={{ width: 80, height: 14, marginBottom: 6 }} />
              <Skeleton style={{ width: 50, height: 12 }} />
            </div>
            <div style={{ textAlign: 'right' }}>
              <Skeleton style={{ width: 90, height: 14, marginBottom: 6 }} />
              <Skeleton style={{ width: 60, height: 12 }} />
            </div>
          </div>
        ))}
      </div>
    )
  }

  const walletMap = Object.fromEntries(wallets.map((w) => [w.asset, w]))

  // One row per user-facing asset (parent or ungrouped). Balance comes from
  // the parent's own wallet — children don't have wallets.
  const rows = displayAssets.map(({ asset, children, isGroup }) => {
    const wallet = walletMap[asset.symbol]
    const balance = wallet ? parseNumeric(wallet.balance) : 0
    return { asset, balance, children, isGroup }
  })

  const hasAnyBalance = rows.some((r) => r.balance > 0)

  if (!hasAnyBalance && rows.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '48px 24px' }}>
        <div style={{ fontSize: '2.5rem', marginBottom: 16 }}>💼</div>
        <p style={{ color: 'var(--color-text-primary)', fontWeight: 600, marginBottom: 8, fontSize: 'var(--text-base)' }}>
          Your portfolio is empty.
        </p>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', marginBottom: 24, lineHeight: 1.6 }}>
          Receive crypto to get started.
        </p>
        <Link href="/receive">
          <Button>Add assets</Button>
        </Link>
      </div>
    )
  }

  return (
    <div>
      <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>
        My assets
      </p>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {rows.map(({ asset, balance }) => {
          const rate  = rates[asset.symbol] ?? 0
          const value = balance * rate
          return (
            <div
              key={asset.symbol}
              style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '14px 0',
                borderBottom: '1px solid var(--color-border)',
              }}
            >
              <CoinIcon asset={asset.symbol} size={40} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, color: 'var(--color-text-primary)', fontSize: 'var(--text-sm)' }}>
                  {asset.symbol}
                </div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', marginTop: 2 }}>
                  {formatCrypto(balance, asset.symbol as SupportedAsset)}
                </div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ fontWeight: 600, color: 'var(--color-text-primary)', fontSize: 'var(--text-sm)', fontFamily: 'var(--font-mono)' }}>
                  {formatCurrency(value, currency)}
                </div>
                {rate > 0 && (
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', marginTop: 2 }}>
                    {formatCurrency(rate, currency)} / {asset.symbol}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
