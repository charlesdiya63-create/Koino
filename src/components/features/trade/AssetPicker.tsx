'use client'

import { useRef, useState } from 'react'
import { X, ChevronDown } from 'lucide-react'
import { formatCrypto, parseNumeric } from '@/lib/utils'
import { usePlatformAssets } from '@/hooks/usePlatformAssets'
import type { SupportedAsset, Wallet } from '@/types'

// Fallback symbol + colour for built-in assets when the DB hasn't been seeded
const FALLBACK_META: Record<string, { name: string; color: string; symbol: string }> = {
  BTC:  { name: 'Bitcoin',        color: '#F7931A', symbol: '₿' },
  ETH:  { name: 'Ethereum',       color: '#627EEA', symbol: 'Ξ' },
  USDT: { name: 'Tether USD',     color: '#26A17B', symbol: '₮' },
  BNB:  { name: 'BNB',            color: '#F3BA2F', symbol: 'B' },
  DOGE: { name: 'Dogecoin',       color: '#C2A633', symbol: 'Ð' },
  NGN:  { name: 'Nigerian Naira', color: '#10B981', symbol: '₦' },
}

export function CoinIcon({ asset, size = 36 }: { asset: string; size?: number }) {
  const { data: assets } = usePlatformAssets()
  const [imgFailed, setImgFailed] = useState(false)

  const dbAsset = assets?.[asset]
  const fallback = FALLBACK_META[asset]
  const color = dbAsset?.icon_color ?? fallback?.color ?? '#6B7280'
  const letterFallback = fallback?.symbol ?? asset[0]

  // Uploaded icon — show it cleanly with no colored backdrop.
  // Transparent PNGs (most crypto logos) will just show against the page bg.
  if (dbAsset?.icon_url && !imgFailed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={dbAsset.icon_url}
        alt={asset}
        width={size}
        height={size}
        onError={() => setImgFailed(true)}
        style={{
          width: size, height: size,
          objectFit: 'contain',
          flexShrink: 0,
          backgroundColor: 'transparent',
        }}
      />
    )
  }

  // Letter/symbol fallback
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      backgroundColor: color,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.38, color: '#fff', fontWeight: 700, flexShrink: 0,
    }}>
      {letterFallback}
    </div>
  )
}

interface AssetPickerProps {
  label?: string
  selected: SupportedAsset
  wallets: Wallet[]
  exclude?: SupportedAsset
  assets?: SupportedAsset[]
  onChange: (asset: SupportedAsset) => void
}

export default function AssetPicker({
  label,
  selected,
  wallets,
  exclude,
  assets = ['BTC', 'ETH', 'USDT', 'BNB', 'DOGE'],
  onChange,
}: AssetPickerProps) {
  const sheetRef = useRef<HTMLDivElement>(null)
  const overlayRef = useRef<HTMLDivElement>(null)

  const open = () => {
    if (sheetRef.current) sheetRef.current.style.transform = 'translateY(0)'
    if (overlayRef.current) overlayRef.current.style.opacity = '1'
    if (overlayRef.current) overlayRef.current.style.pointerEvents = 'auto'
  }

  const close = () => {
    if (sheetRef.current) sheetRef.current.style.transform = 'translateY(100%)'
    if (overlayRef.current) overlayRef.current.style.opacity = '0'
    if (overlayRef.current) overlayRef.current.style.pointerEvents = 'none'
  }

  const select = (asset: SupportedAsset) => { onChange(asset); close() }

  const { data: dbAssets } = usePlatformAssets()
  const walletMap = Object.fromEntries(wallets.map((w) => [w.asset, w]))
  const available = assets.filter((a) => a !== exclude)
  const selectedMeta = dbAssets?.[selected] ?? FALLBACK_META[selected]

  return (
    <>
      {/* Trigger */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {label && (
          <span style={{ fontSize: 'var(--text-sm)', fontWeight: 500, color: 'var(--color-text-secondary)' }}>
            {label}
          </span>
        )}
        <button
          type="button"
          onClick={open}
          style={{
            display: 'flex', alignItems: 'center', gap: 10,
            height: 56, padding: '0 16px',
            backgroundColor: 'var(--color-surface-elevated)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-md)',
            cursor: 'pointer', width: '100%',
          }}
        >
          <CoinIcon asset={selected} size={28} />
          <span style={{ flex: 1, textAlign: 'left', color: 'var(--color-text-primary)', fontWeight: 600 }}>
            {selected}
          </span>
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
            {selectedMeta?.name}
          </span>
          <ChevronDown size={16} style={{ color: 'var(--color-text-tertiary)', flexShrink: 0 }} />
        </button>
      </div>

      {/* Overlay */}
      <div
        ref={overlayRef}
        onClick={close}
        style={{
          position: 'fixed', inset: 0, zIndex: 40,
          backgroundColor: 'rgba(0,0,0,0.6)',
          opacity: 0, pointerEvents: 'none',
          transition: 'opacity 250ms ease',
        }}
      />

      {/* Bottom sheet */}
      <div
        ref={sheetRef}
        style={{
          position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 50,
          backgroundColor: 'var(--color-surface)',
          borderRadius: '20px 20px 0 0',
          border: '1px solid var(--color-border)',
          borderBottom: 'none',
          transform: 'translateY(100%)',
          transition: 'transform 300ms ease',
          maxHeight: '70vh', overflowY: 'auto',
        }}
      >
        {/* Handle */}
        <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0 0' }}>
          <div style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: 'var(--color-border)' }} />
        </div>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 20px 8px' }}>
          <span style={{ fontWeight: 600, color: 'var(--color-text-primary)', fontSize: 'var(--text-base)' }}>
            Select asset
          </span>
          <button type="button" onClick={close} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-tertiary)' }}>
            <X size={20} />
          </button>
        </div>

        {/* Asset list */}
        <div style={{ padding: '0 8px 24px' }}>
          {available.map((asset) => {
            const w = walletMap[asset]
            const balance = w ? parseNumeric(w.balance) : 0
            const isSelected = asset === selected
            return (
              <button
                key={asset}
                type="button"
                onClick={() => select(asset)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  width: '100%', padding: '12px 12px',
                  backgroundColor: isSelected ? 'rgba(20,184,166,0.08)' : 'transparent',
                  border: 'none', borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                  transition: 'background-color 150ms ease',
                }}
              >
                <CoinIcon asset={asset} size={36} />
                <div style={{ flex: 1, textAlign: 'left' }}>
                  <div style={{ fontWeight: 600, color: 'var(--color-text-primary)', fontSize: 'var(--text-sm)' }}>
                    {dbAssets?.[asset]?.name ?? FALLBACK_META[asset]?.name ?? asset}
                  </div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', marginTop: 2 }}>
                    {asset}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)', fontWeight: 500 }}>
                    {formatCrypto(balance, asset as SupportedAsset)}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </>
  )
}
