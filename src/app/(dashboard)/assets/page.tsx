'use client'

import Link from 'next/link'
import { QrCode, ArrowLeftRight, Send } from 'lucide-react'
import { useWallets } from '@/hooks/useWallet'
import { useAllRates } from '@/hooks/useExchangeRate'
import { useDisplayAssets } from '@/hooks/usePlatformAssets'
import { useCurrency } from '@/lib/currency'
import { formatCurrency, formatCrypto, parseNumeric } from '@/lib/utils'
import { Skeleton } from '@/components/ui/Skeleton'
import { CoinIcon } from '@/components/features/trade/AssetPicker'
import type { SupportedAsset } from '@/types'

export default function AssetsPage() {
  const { currency } = useCurrency()
  const { data: wallets = [], isLoading } = useWallets()
  const { data: rates = {} } = useAllRates(currency)
  const { assets: displayAssets, isLoading: assetsLoading } = useDisplayAssets()

  const walletMap = Object.fromEntries(wallets.map((w) => [w.asset, w]))

  const total = displayAssets.reduce((sum, entry) => {
    const w = walletMap[entry.asset.symbol]
    if (!w) return sum
    const balance = parseNumeric(w.balance)
    const rate    = rates[entry.asset.symbol] ?? 0
    return sum + (balance * rate)
  }, 0)

  const busy = isLoading || assetsLoading

  return (
    <div>
      <h1 style={{
        fontSize: 'var(--text-2xl)',
        fontWeight: 700,
        color: 'var(--color-text-primary)',
        margin: '0 0 20px',
      }}>
        Assets
      </h1>

      {/* Total portfolio value */}
      <div style={{
        backgroundColor: 'var(--color-surface-elevated)',
        borderRadius: 'var(--radius-lg)',
        padding: '20px',
        marginBottom: 20,
      }}>
        <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 6px' }}>
          Total value · {currency}
        </p>
        {busy ? (
          <Skeleton style={{ width: 180, height: 32 }} />
        ) : (
          <p style={{ fontSize: 'var(--text-3xl)', fontWeight: 700, color: 'var(--color-text-primary)', margin: 0, fontFamily: 'var(--font-mono)' }}>
            {formatCurrency(total, currency)}
          </p>
        )}
      </div>

      {/* Quick actions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 24 }}>
        <ActionTile href="/receive" icon={<QrCode size={18} />}        label="Add"  />
        <ActionTile href="/swap"    icon={<ArrowLeftRight size={18} />} label="Swap" />
        <ActionTile href="/send"    icon={<Send size={18} />}           label="Send" />
      </div>

      {/* Asset list */}
      <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>
        All assets
      </p>

      {busy ? (
        <div>
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 0', borderBottom: '1px solid var(--color-border)' }}>
              <Skeleton style={{ width: 40, height: 40, borderRadius: '50%' }} />
              <div style={{ flex: 1 }}>
                <Skeleton style={{ width: 90, height: 14, marginBottom: 6 }} />
                <Skeleton style={{ width: 60, height: 12 }} />
              </div>
              <div style={{ textAlign: 'right' }}>
                <Skeleton style={{ width: 90, height: 14, marginBottom: 6 }} />
                <Skeleton style={{ width: 60, height: 12 }} />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div>
          {displayAssets.map(({ asset: a, isGroup, children }) => {
            const wallet  = walletMap[a.symbol]
            const balance = wallet ? parseNumeric(wallet.balance) : 0
            const rate    = rates[a.symbol] ?? 0
            const value   = balance * rate

            return (
              <div
                key={a.symbol}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '14px 0',
                  borderBottom: '1px solid var(--color-border)',
                }}
              >
                <CoinIcon asset={a.symbol} size={40} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, color: 'var(--color-text-primary)', fontSize: 'var(--text-sm)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    {a.name}
                    {isGroup && (
                      <span style={{
                        fontSize: 10, fontWeight: 600, color: 'var(--color-text-tertiary)',
                      }}>
                        · {children.length} networks
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', marginTop: 2 }}>
                    {formatCrypto(balance, a.symbol as SupportedAsset)}
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div style={{ fontWeight: 600, color: 'var(--color-text-primary)', fontSize: 'var(--text-sm)', fontFamily: 'var(--font-mono)' }}>
                    {formatCurrency(value, currency)}
                  </div>
                  {rate > 0 && (
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', marginTop: 2 }}>
                      {formatCurrency(rate, currency)} / {a.symbol}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function ActionTile({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <Link href={href} style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6,
      padding: '14px 8px',
      backgroundColor: 'var(--color-surface-elevated)',
      border: '1px solid var(--color-border)',
      borderRadius: 'var(--radius-md)',
      color: 'var(--color-primary)',
      textDecoration: 'none',
      fontWeight: 600, fontSize: 'var(--text-sm)',
      transition: 'background-color var(--transition-fast)',
    }}>
      {icon}
      <span>{label}</span>
    </Link>
  )
}
