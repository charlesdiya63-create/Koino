'use client'

import { useState, useMemo, useEffect } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Copy, Check, Search, ArrowLeft, ChevronRight } from 'lucide-react'
import { useAssetNetworks } from '@/hooks/useDepositAddress'
import { useDisplayAssets } from '@/hooks/usePlatformAssets'
import { CoinIcon } from '@/components/features/trade/AssetPicker'
import type { SupportedAsset, PlatformDepositAddress, PlatformAsset } from '@/types'

// What the user picks after choosing an asset. For grouped assets, each
// option corresponds to a child asset (e.g. USDT_ERC20). For ungrouped
// assets with multiple deposit-address rows, each option is a network row.
interface NetworkOption {
  /** The child asset symbol to fetch the address from (may equal parent if ungrouped) */
  assetSymbol: string
  /** The user-visible network name (e.g. 'ERC-20') */
  label: string
  /** Optional: child asset metadata for display */
  childAsset?: PlatformAsset
}

export default function ReceiveCard() {
  const { assets: displayAssets } = useDisplayAssets()

  const [selectedDisplay, setSelectedDisplay] = useState<{ asset: PlatformAsset; children: PlatformAsset[] } | null>(null)
  const [selectedOption, setSelectedOption]   = useState<NetworkOption | null>(null)
  const [query, setQuery]                     = useState('')
  const [copied, setCopied]                   = useState(false)

  // When a grouped asset is selected, the networks come from its children.
  // When an ungrouped asset is selected, the networks come from its own
  // platform_deposit_addresses rows.
  const { data: ownNetworks = [], isLoading: ownLoading } = useAssetNetworks(
    selectedDisplay && selectedDisplay.children.length === 0
      ? selectedDisplay.asset.symbol
      : null
  )

  // Build the network options list
  const networkOptions: NetworkOption[] = useMemo(() => {
    if (!selectedDisplay) return []
    if (selectedDisplay.children.length > 0) {
      // Grouped: each child asset = one network option
      return selectedDisplay.children.map((child) => ({
        assetSymbol: child.symbol,
        label: networkLabelFromChild(child, selectedDisplay.asset.symbol),
        childAsset: child,
      }))
    }
    // Ungrouped: each deposit_address row = one network option
    return ownNetworks.map((row) => ({
      assetSymbol: row.asset,
      label: row.network ?? 'Default',
    }))
  }, [selectedDisplay, ownNetworks])

  // Auto-pick when there's exactly one option
  useEffect(() => {
    if (!selectedDisplay) { setSelectedOption(null); return }
    if (networkOptions.length === 1 && !selectedOption) {
      setSelectedOption(networkOptions[0])
    } else if (networkOptions.length > 1 && selectedOption && !networkOptions.find((o) => o.assetSymbol === selectedOption.assetSymbol && o.label === selectedOption.label)) {
      setSelectedOption(null)
    }
  }, [selectedDisplay, networkOptions, selectedOption])

  // Fetch the selected option's address
  const { data: chosenNetworks = [], isLoading: chosenLoading } = useAssetNetworks(
    selectedOption?.assetSymbol ?? null
  )
  const activeRow: PlatformDepositAddress | null = useMemo(() => {
    if (!selectedOption) return null
    // For grouped: pick the first (and usually only) row of the child asset
    // For ungrouped: pick the row that matches the chosen network label
    const match = chosenNetworks.find((n) => n.network === selectedOption.label)
    return match ?? chosenNetworks[0] ?? null
  }, [chosenNetworks, selectedOption])

  const isLoading  = ownLoading || chosenLoading
  const address    = activeRow?.address ?? null
  const networkLbl = selectedOption?.label ?? activeRow?.network ?? null
  const memo       = activeRow?.memo ?? null
  const networkFee = activeRow?.network_fee ? parseFloat(activeRow.network_fee) : 0
  const minDeposit = activeRow?.min_withdrawal ? parseFloat(activeRow.min_withdrawal) : 0

  const copy = async () => {
    if (!address) return
    await navigator.clipboard.writeText(address)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const filteredAssets = query.trim()
    ? displayAssets.filter(({ asset: a }) =>
        a.symbol.toLowerCase().includes(query.toLowerCase()) ||
        a.name.toLowerCase().includes(query.toLowerCase())
      )
    : displayAssets

  // ────────────────────────────────────────────────────────────────
  // STEP 1 — asset picker
  // ────────────────────────────────────────────────────────────────
  if (!selectedDisplay) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <p style={{ fontSize: 'var(--text-sm)', fontWeight: 500, color: 'var(--color-text-secondary)', margin: 0 }}>
          Select asset to receive
        </p>

        {displayAssets.length > 6 && (
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{
              position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
              color: 'var(--color-text-tertiary)',
            }} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search asset…"
              style={{
                width: '100%', boxSizing: 'border-box',
                paddingLeft: 34, paddingRight: 12, height: 40,
                backgroundColor: 'var(--color-surface-elevated)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)',
                outline: 'none',
              }}
            />
          </div>
        )}

        <div style={{
          display: 'flex', flexDirection: 'column',
          maxHeight: 440, overflowY: 'auto',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-md)',
        }}>
          {filteredAssets.map(({ asset: a, isGroup, children }) => (
            <button
              key={a.symbol}
              type="button"
              onClick={() => setSelectedDisplay({ asset: a, children })}
              style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '12px 16px',
                border: 'none',
                borderBottom: '1px solid var(--color-border)',
                background: 'transparent',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'background-color 150ms ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--color-surface-elevated)')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
            >
              <CoinIcon asset={a.symbol} size={32} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, color: 'var(--color-text-primary)', fontSize: 'var(--text-sm)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  {a.symbol}
                  {isGroup && (
                    <span style={{
                      fontSize: 10, fontWeight: 600, color: 'var(--color-text-tertiary)',
                    }}>
                      · {children.length} networks
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', marginTop: 2 }}>
                  {a.name}
                </div>
              </div>
              <ChevronRight size={16} style={{ color: 'var(--color-text-tertiary)' }} />
            </button>
          ))}
        </div>

        {filteredAssets.length === 0 && (
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-tertiary)', textAlign: 'center', padding: 20, margin: 0 }}>
            No assets match &quot;{query}&quot;
          </p>
        )}
      </div>
    )
  }

  const parentSymbol = selectedDisplay.asset.symbol as SupportedAsset

  // ────────────────────────────────────────────────────────────────
  // STEP 2 — network picker
  // ────────────────────────────────────────────────────────────────
  if (!selectedOption) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <button
          type="button"
          onClick={() => { setSelectedDisplay(null); setQuery('') }}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)',
            padding: 0, width: 'fit-content',
          }}
        >
          <ArrowLeft size={14} />
          Back to assets
        </button>

        <div style={{
          display: 'flex', alignItems: 'center', gap: 12,
          padding: '12px 16px',
          backgroundColor: 'var(--color-surface-elevated)',
          borderRadius: 'var(--radius-md)',
        }}>
          <CoinIcon asset={parentSymbol} size={36} />
          <div>
            <div style={{ fontWeight: 700, fontSize: 'var(--text-base)', color: 'var(--color-text-primary)' }}>
              Receive {parentSymbol}
            </div>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
              {selectedDisplay.asset.name}
            </div>
          </div>
        </div>

        <p style={{ fontSize: 'var(--text-sm)', fontWeight: 500, color: 'var(--color-text-secondary)', margin: 0 }}>
          Choose network
        </p>

        {isLoading ? (
          <div style={{ padding: 20, textAlign: 'center', color: 'var(--color-text-tertiary)', fontSize: 'var(--text-sm)' }}>
            Loading networks…
          </div>
        ) : networkOptions.length === 0 ? (
          <div style={{
            padding: '28px 20px', textAlign: 'center',
            border: '1px dashed var(--color-border)',
            borderRadius: 'var(--radius-md)',
          }}>
            <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', margin: 0 }}>
              No networks available for {parentSymbol}. Please contact support.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {networkOptions.map((opt) => (
              <NetworkOptionRow
                key={`${opt.assetSymbol}-${opt.label}`}
                option={opt}
                parentSymbol={parentSymbol}
                onPick={() => setSelectedOption(opt)}
              />
            ))}
          </div>
        )}
      </div>
    )
  }

  // ────────────────────────────────────────────────────────────────
  // STEP 3 — address + QR code
  // ────────────────────────────────────────────────────────────────
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <button
        type="button"
        onClick={() => {
          if (networkOptions.length > 1) setSelectedOption(null)
          else setSelectedDisplay(null)
        }}
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          background: 'none', border: 'none', cursor: 'pointer',
          color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)',
          padding: 0, width: 'fit-content',
        }}
      >
        <ArrowLeft size={14} />
        {networkOptions.length > 1 ? 'Change network' : 'Change asset'}
      </button>

      <div style={{
        display: 'flex', alignItems: 'center', gap: 12,
        padding: '12px 16px',
        backgroundColor: 'var(--color-surface-elevated)',
        borderRadius: 'var(--radius-md)',
      }}>
        <CoinIcon asset={parentSymbol} size={36} />
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 'var(--text-base)', color: 'var(--color-text-primary)' }}>
            Receive {parentSymbol}
          </div>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
            {selectedDisplay.asset.name}
          </div>
        </div>
        <span style={{
          fontSize: 10, fontWeight: 700,
          padding: '3px 10px', borderRadius: 'var(--radius-full)',
          backgroundColor: 'var(--color-primary-light)',
          color: 'var(--color-primary)',
          letterSpacing: '0.04em',
        }}>
          {networkLbl}
        </span>
      </div>

      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '40px 0' }}>
          <div style={{ width: 200, height: 200, borderRadius: 'var(--radius-md)', backgroundColor: 'var(--color-surface-elevated)', animation: 'pulse 1.5s infinite' }} />
        </div>
      ) : address ? (
        <>
          <div style={{
            display: 'flex', justifyContent: 'center',
            padding: 20,
            backgroundColor: '#ffffff',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--color-border)',
          }}>
            <QRCodeSVG value={address} size={200} level="H" includeMargin={false} />
          </div>

          <div style={{
            backgroundColor: 'var(--color-surface-elevated)',
            borderRadius: 'var(--radius-md)',
            padding: '14px 16px',
          }}>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', margin: '0 0 6px' }}>
              {parentSymbol} deposit address · {networkLbl}
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{
                flex: 1, fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)',
                fontFamily: 'var(--font-mono)', wordBreak: 'break-all',
              }}>
                {address}
              </span>
              <button
                type="button"
                onClick={copy}
                style={{
                  flexShrink: 0, width: 36, height: 36,
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: copied ? 'rgba(20,184,166,0.15)' : 'var(--color-surface)',
                  border: '1px solid var(--color-border)',
                  cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: copied ? 'var(--color-success)' : 'var(--color-text-secondary)',
                  transition: 'all 200ms ease',
                }}
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
              </button>
            </div>
            {copied && (
              <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-success)', margin: '6px 0 0' }}>
                Address copied!
              </p>
            )}

            {memo && (
              <div style={{
                marginTop: 10, paddingTop: 10,
                borderTop: '1px solid var(--color-border)',
              }}>
                <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', margin: '0 0 4px' }}>
                  Memo / Tag (required)
                </p>
                <span style={{
                  fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)',
                  fontFamily: 'var(--font-mono)', wordBreak: 'break-all',
                }}>
                  {memo}
                </span>
              </div>
            )}
          </div>

          {(networkFee > 0 || minDeposit > 0) && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {networkFee > 0 && (
                <div style={{
                  backgroundColor: 'var(--color-surface-elevated)',
                  borderRadius: 'var(--radius-md)',
                  padding: '10px 14px',
                }}>
                  <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', margin: '0 0 3px', fontWeight: 600 }}>
                    Network fee
                  </p>
                  <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)', margin: 0, fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                    {networkFee} {parentSymbol}
                  </p>
                </div>
              )}
              {minDeposit > 0 && (
                <div style={{
                  backgroundColor: 'var(--color-surface-elevated)',
                  borderRadius: 'var(--radius-md)',
                  padding: '10px 14px',
                }}>
                  <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', margin: '0 0 3px', fontWeight: 600 }}>
                    Minimum
                  </p>
                  <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)', margin: 0, fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                    {minDeposit} {parentSymbol}
                  </p>
                </div>
              )}
            </div>
          )}

          <div style={{ backgroundColor: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 'var(--radius-md)', padding: '12px 16px' }}>
            <p style={{ fontSize: 'var(--text-xs)', color: 'rgba(245,158,11,0.9)', margin: 0, lineHeight: 1.6 }}>
              ⚠️ Only send <strong>{parentSymbol}</strong> on <strong>{networkLbl}</strong> to this address. Sending any other asset or using a different network may result in permanent loss.
            </p>
          </div>
        </>
      ) : (
        <div style={{ textAlign: 'center', padding: '40px 24px' }}>
          <div style={{ fontSize: '2rem', marginBottom: 12 }}>🔑</div>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)' }}>
            No deposit address is configured for {parentSymbol} on {networkLbl}. Please contact support.
          </p>
        </div>
      )}
    </div>
  )
}

// ────────────────────────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────────────────────────

/** Derive the user-facing network label for a child asset.
 *  Uses the first word of its name inside parentheses, e.g. "Tether (ERC-20)" → "ERC-20".
 *  Falls back to stripping the parent symbol from the child symbol. */
function networkLabelFromChild(child: PlatformAsset, parentSymbol: string): string {
  const match = child.name.match(/\(([^)]+)\)/)
  if (match) return match[1]
  const suffix = child.symbol.replace(parentSymbol, '').replace(/^[-_]/, '')
  return suffix || child.symbol
}

function NetworkOptionRow({
  option, parentSymbol, onPick,
}: {
  option: NetworkOption
  parentSymbol: SupportedAsset
  onPick: () => void
}) {
  const { data: rows = [] } = useAssetNetworks(option.assetSymbol)
  const row = rows.find((r) => r.network === option.label) ?? rows[0]
  const address = row?.address ?? null
  const fee     = row?.network_fee ? parseFloat(row.network_fee) : 0

  return (
    <button
      type="button"
      onClick={onPick}
      style={{
        display: 'flex', alignItems: 'center', gap: 12,
        padding: '14px 16px',
        backgroundColor: 'var(--color-surface-elevated)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-md)',
        cursor: 'pointer',
        textAlign: 'left',
        transition: 'border-color 150ms ease',
      }}
      onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--color-primary)')}
      onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--color-border)')}
    >
      {/* If this option comes from a child asset, use its CoinIcon (which
          picks up any uploaded icon_url). Otherwise fall back to a plain
          text badge derived from the network label. */}
      {option.childAsset ? (
        <div style={{ width: 34, height: 34, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <CoinIcon asset={option.childAsset.symbol} size={34} />
        </div>
      ) : (
        <div style={{
          width: 34, height: 34, borderRadius: 'var(--radius-sm)',
          backgroundColor: 'var(--color-primary-light)',
          color: 'var(--color-primary)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontWeight: 700, fontSize: 11, letterSpacing: '0.04em',
          flexShrink: 0,
        }}>
          {option.label.slice(0, 4).toUpperCase()}
        </div>
      )}
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)' }}>
          {option.label}
        </div>
        {address ? (
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', marginTop: 2, fontFamily: 'var(--font-mono)' }}>
            {address.slice(0, 10)}…{address.slice(-6)}
          </div>
        ) : (
          <div style={{ fontSize: 'var(--text-xs)', color: '#D97706', marginTop: 2 }}>
            Not configured
          </div>
        )}
      </div>
      <div style={{ textAlign: 'right', flexShrink: 0 }}>
        {fee > 0 && (
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
            Fee: {fee} {parentSymbol}
          </div>
        )}
      </div>
      <ChevronRight size={16} style={{ color: 'var(--color-text-tertiary)', flexShrink: 0 }} />
    </button>
  )
}
