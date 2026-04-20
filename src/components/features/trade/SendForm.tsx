'use client'

import { useState, useEffect, useMemo } from 'react'
import { CheckCircle2, AlertCircle, ChevronDown, Clipboard, ExternalLink } from 'lucide-react'
import { useWallets } from '@/hooks/useWallet'
import { useDisplayAssets, type DisplayAsset } from '@/hooks/usePlatformAssets'
import { useWithdrawNetworks } from '@/hooks/useWithdrawNetworks'
import { createClient } from '@/lib/supabase/client'
import { formatCrypto, parseNumeric } from '@/lib/utils'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { CoinIcon } from '@/components/features/trade/AssetPicker'
import type { SupportedAsset } from '@/types'

export default function SendForm() {
  const { data: wallets = [] } = useWallets()
  const { assets: displayAssets, isLoading: assetsLoading } = useDisplayAssets()

  // ── Form state ───────────────────────────────────────────────
  const [selectedSymbol, setSelectedSymbol] = useState<string>('')
  const [network, setNetwork]               = useState<string>('')
  const [address, setAddress]               = useState('')
  const [memo, setMemo]                     = useState('')
  const [amount, setAmount]                 = useState('')
  const [loading, setLoading]               = useState(false)
  const [error, setError]                   = useState('')
  const [success, setSuccess]               = useState<{ amount: number; fee: number; feeAsset: string; asset: string; address: string; txId: string } | null>(null)

  // Default-select the first available asset on load
  useEffect(() => {
    if (!selectedSymbol && displayAssets.length > 0) {
      setSelectedSymbol(displayAssets[0].asset.symbol)
    }
  }, [displayAssets, selectedSymbol])

  const selectedDisplay: DisplayAsset | null = useMemo(
    () => displayAssets.find((d) => d.asset.symbol === selectedSymbol) ?? null,
    [displayAssets, selectedSymbol]
  )

  const { data: networks = [], isLoading: networksLoading } = useWithdrawNetworks(selectedDisplay)

  // Auto-pick network when there's only one
  useEffect(() => {
    if (!selectedDisplay) { setNetwork(''); return }
    if (networks.length === 1) {
      setNetwork(networks[0].network)
    } else if (networks.length > 1 && !networks.find((n) => n.network === network)) {
      setNetwork('')
    } else if (networks.length === 0) {
      setNetwork('')
    }
  }, [selectedDisplay, networks, network])

  const activeNetwork = networks.find((n) => n.network === network) ?? null
  const fee           = activeNetwork?.fee ?? 0
  const feeAsset      = activeNetwork?.feeAsset ?? selectedSymbol
  const minWithdrawal = activeNetwork?.minWithdrawal ?? 0

  // Balance for the parent/ungrouped wallet
  const wallet       = wallets.find((w) => w.asset === selectedSymbol)
  const balance      = parseNumeric(wallet?.balance ?? '0')
  // Balance for the fee asset (may be same wallet, may be different)
  const feeWallet    = wallets.find((w) => w.asset === feeAsset)
  const feeBalance   = feeAsset === selectedSymbol
    ? balance
    : parseNumeric(feeWallet?.balance ?? '0')

  const numAmount       = parseFloat(amount) || 0
  const sameAssetFee    = feeAsset === selectedSymbol
  // Only relevant when fee is in the same asset
  const totalSameAsset  = numAmount + fee
  const insufficient    = sameAssetFee
    ? totalSameAsset > balance
    : numAmount > balance
  const insufficientFee = !sameAssetFee && fee > 0 && feeBalance < fee
  const belowMin        = minWithdrawal > 0 && numAmount > 0 && numAmount < minWithdrawal

  async function handleSend() {
    if (!selectedDisplay || !network || !address.trim() || numAmount <= 0) return
    setError('')

    if (insufficient) {
      setError(sameAssetFee
        ? `Insufficient balance — need ${formatCrypto(totalSameAsset, selectedSymbol as SupportedAsset)}`
        : `Insufficient ${selectedSymbol} balance — need ${formatCrypto(numAmount, selectedSymbol as SupportedAsset)}`)
      return
    }
    if (insufficientFee) {
      setError(`Not enough ${feeAsset} to cover the ${fee} ${feeAsset} network fee. Your ${feeAsset} balance is ${feeBalance}.`)
      return
    }
    if (belowMin) { setError(`Minimum withdrawal is ${minWithdrawal} ${selectedSymbol}`); return }

    setLoading(true)
    try {
      const supabase = createClient()
      const { data, error: rpcError } = await supabase.rpc('perform_external_withdrawal', {
        p_asset:   selectedSymbol,
        p_network: network,
        p_amount:  numAmount,
        p_address: address.trim(),
        p_memo:    memo.trim() || null,
      })
      if (rpcError) throw new Error(rpcError.message ?? 'Withdrawal failed')

      setSuccess({
        amount: numAmount,
        fee,
        feeAsset,
        asset: selectedSymbol,
        address: address.trim(),
        txId: String(data),
      })
      setAmount(''); setAddress(''); setMemo('')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong'
      if (msg.includes('insufficient_fee_balance'))  setError(`Not enough ${feeAsset} to cover the network fee.`)
      else if (msg.includes('fee_wallet_not_found')) setError(`You need a ${feeAsset} wallet to pay the network fee.`)
      else if (msg.includes('insufficient_balance')) setError(`Insufficient ${selectedSymbol} balance.`)
      else if (msg.includes('below_min_withdrawal')) setError(`Minimum withdrawal is ${minWithdrawal} ${selectedSymbol}.`)
      else if (msg.includes('invalid_address'))      setError('That address doesn\'t look right.')
      else if (msg.includes('wallet_not_found'))     setError(`You don\'t have a ${selectedSymbol} wallet yet.`)
      else if (msg.includes('no_config_for'))        setError('This asset/network isn\'t available for withdrawal.')
      else setError(msg)
    } finally {
      setLoading(false)
    }
  }

  async function pasteAddress() {
    try {
      const text = await navigator.clipboard.readText()
      setAddress(text.trim())
    } catch { /* clipboard access denied — ignore */ }
  }

  // ── Success screen ────────────────────────────────────────────
  if (success) {
    return (
      <div style={{ textAlign: 'center', padding: '24px 0' }}>
        <div style={{
          width: 64, height: 64, borderRadius: '50%',
          backgroundColor: 'rgba(20,184,166,0.15)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 20px',
        }}>
          <CheckCircle2 size={32} style={{ color: 'var(--color-success)' }} />
        </div>
        <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 8 }}>
          Withdrawal submitted
        </h2>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', marginBottom: 4 }}>
          {formatCrypto(success.amount, success.asset as SupportedAsset)} sent to
        </p>
        <p style={{
          color: 'var(--color-text-primary)', fontSize: 'var(--text-xs),',
          fontFamily: 'var(--font-mono)', wordBreak: 'break-all',
          margin: '0 auto 20px', maxWidth: 360,
        }}>
          {success.address}
        </p>
        {success.fee > 0 && (
          <p style={{ color: 'var(--color-text-tertiary)', fontSize: 'var(--text-xs)', marginBottom: 24 }}>
            Network fee: {success.fee} {success.feeAsset}
          </p>
        )}
        <Button onClick={() => setSuccess(null)} variant="secondary" fullWidth>
          Send again
        </Button>
      </div>
    )
  }

  // ── Form ──────────────────────────────────────────────────────
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Asset */}
      <div>
        <label style={{ display: 'block', fontSize: 'var(--text-sm)', fontWeight: 500, color: 'var(--color-text-secondary)', marginBottom: 6 }}>
          Asset
        </label>
        <div style={{ position: 'relative' }}>
          <select
            value={selectedSymbol}
            onChange={(e) => { setSelectedSymbol(e.target.value); setNetwork('') }}
            disabled={assetsLoading || displayAssets.length === 0}
            style={{
              width: '100%', height: 56, padding: '0 40px 0 50px',
              backgroundColor: 'var(--color-surface-elevated)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              color: 'var(--color-text-primary)',
              fontSize: 'var(--text-base)', fontWeight: 600,
              outline: 'none', appearance: 'none', cursor: 'pointer',
            }}
          >
            {displayAssets.map((d) => (
              <option key={d.asset.symbol} value={d.asset.symbol}>
                {d.asset.symbol} — {d.asset.name}
              </option>
            ))}
          </select>
          {selectedDisplay && (
            <div style={{
              position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
              pointerEvents: 'none',
            }}>
              <CoinIcon asset={selectedDisplay.asset.symbol} size={28} />
            </div>
          )}
          <ChevronDown size={16} style={{
            position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)',
            color: 'var(--color-text-tertiary)', pointerEvents: 'none',
          }} />
        </div>
      </div>

      {/* Network — only visible when > 1 option or while loading */}
      {selectedDisplay && (networksLoading || networks.length > 1) && (
        <div>
          <label style={{ display: 'block', fontSize: 'var(--text-sm)', fontWeight: 500, color: 'var(--color-text-secondary)', marginBottom: 6 }}>
            Network
          </label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {networksLoading ? (
              <div style={{ padding: 14, fontSize: 'var(--text-sm)', color: 'var(--color-text-tertiary)', textAlign: 'center' }}>
                Loading networks…
              </div>
            ) : networks.map((n) => {
              const isSelected = n.network === network
              // If the row belongs to a child asset (e.g. USDT_ERC20), use
              // that child's CoinIcon so any admin-uploaded network icon
              // shows up. Otherwise fall back to the parent/ungrouped icon.
              const iconSymbol = n.configAsset !== selectedSymbol
                ? n.configAsset
                : selectedSymbol
              return (
                <button
                  key={n.network}
                  type="button"
                  onClick={() => setNetwork(n.network)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '10px 14px',
                    backgroundColor: isSelected ? 'var(--color-primary-light)' : 'var(--color-surface-elevated)',
                    border: `1.5px solid ${isSelected ? 'var(--color-primary)' : 'var(--color-border)'}`,
                    borderRadius: 'var(--radius-md)',
                    cursor: 'pointer', textAlign: 'left',
                    transition: 'all var(--transition-fast)',
                  }}
                >
                  <div style={{ width: 30, height: 30, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <CoinIcon asset={iconSymbol} size={30} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: isSelected ? 'var(--color-primary)' : 'var(--color-text-primary)' }}>
                      {n.network}
                    </div>
                    {n.fee > 0 && (
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', marginTop: 2 }}>
                        Fee: {n.fee} {n.feeAsset} · Min: {n.minWithdrawal || 0} {selectedSymbol}
                      </div>
                    )}
                  </div>
                </button>
              )
            })}
            {!networksLoading && networks.length === 0 && (
              <div style={{
                padding: '14px 16px', textAlign: 'center',
                border: '1px dashed var(--color-border)',
                borderRadius: 'var(--radius-md)',
                fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)',
              }}>
                No networks configured for {selectedSymbol}. Contact support.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Destination address */}
      <div>
        <label style={{ display: 'block', fontSize: 'var(--text-sm)', fontWeight: 500, color: 'var(--color-text-secondary)', marginBottom: 6 }}>
          Destination address
        </label>
        <div style={{ position: 'relative' }}>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder={selectedSymbol === 'BTC' ? 'bc1q…' : selectedSymbol === 'ETH' ? '0x…' : 'Paste wallet address'}
            style={{
              width: '100%', boxSizing: 'border-box',
              height: 56, padding: '0 80px 0 14px',
              backgroundColor: 'var(--color-surface-elevated)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              color: 'var(--color-text-primary)',
              fontSize: 'var(--text-sm)',
              fontFamily: 'var(--font-mono)',
              outline: 'none',
            }}
          />
          <button
            type="button"
            onClick={pasteAddress}
            style={{
              position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
              display: 'inline-flex', alignItems: 'center', gap: 4,
              fontSize: 11, fontWeight: 600,
              color: 'var(--color-primary)',
              background: 'none', border: '1px solid var(--color-primary)',
              borderRadius: 'var(--radius-sm)',
              padding: '6px 10px', cursor: 'pointer',
            }}
          >
            <Clipboard size={11} />
            Paste
          </button>
        </div>
      </div>

      {/* Memo (optional) */}
      {(activeNetwork?.memo || ['XRP', 'XLM', 'ATOM'].includes(selectedSymbol)) && (
        <Input
          label="Memo / Tag (optional)"
          placeholder="Leave empty if not required"
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
        />
      )}

      {/* Amount */}
      <div>
        <label style={{ display: 'block', fontSize: 'var(--text-sm)', fontWeight: 500, color: 'var(--color-text-secondary)', marginBottom: 6 }}>
          Amount ({selectedSymbol})
        </label>
        <div style={{ position: 'relative' }}>
          <input
            type="number"
            value={amount}
            onChange={(e) => { setAmount(e.target.value); setError('') }}
            placeholder="0.00"
            style={{
              width: '100%', boxSizing: 'border-box',
              height: 56, padding: '0 70px 0 14px',
              backgroundColor: 'var(--color-surface-elevated)',
              border: `1px solid ${belowMin || insufficient ? 'var(--color-error)' : 'var(--color-border)'}`,
              borderRadius: 'var(--radius-md)',
              color: 'var(--color-text-primary)',
              fontSize: 'var(--text-xl)', fontWeight: 700,
              fontFamily: 'var(--font-mono)', outline: 'none',
            }}
          />
          <button
            type="button"
            onClick={() => setAmount(Math.max(0, sameAssetFee ? balance - fee : balance).toString())}
            disabled={balance <= 0}
            style={{
              position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
              fontSize: 11, fontWeight: 700, letterSpacing: '0.04em',
              color: 'var(--color-primary)',
              background: 'var(--color-primary-light)', border: 'none',
              borderRadius: 'var(--radius-sm)',
              padding: '6px 10px', cursor: balance > 0 ? 'pointer' : 'not-allowed',
              opacity: balance > 0 ? 1 : 0.4,
            }}
          >
            MAX
          </button>
        </div>
        <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', margin: '6px 0 0' }}>
          Balance: {formatCrypto(balance, selectedSymbol as SupportedAsset)}
          {!sameAssetFee && fee > 0 && (
            <>
              {' · '}
              <span style={{ color: insufficientFee ? 'var(--color-error)' : 'var(--color-text-tertiary)' }}>
                Fee balance: {feeBalance} {feeAsset}
              </span>
            </>
          )}
        </p>
      </div>

      {/* Fee summary */}
      {numAmount > 0 && activeNetwork && (
        <div style={{
          backgroundColor: 'var(--color-surface-elevated)',
          borderRadius: 'var(--radius-md)',
          padding: '14px 16px',
          display: 'flex', flexDirection: 'column', gap: 8,
        }}>
          <Row
            label="Amount"
            value={formatCrypto(numAmount, selectedSymbol as SupportedAsset)}
          />
          <Row
            label={`Network fee (${network})`}
            value={fee > 0 ? `${fee} ${feeAsset}` : `0 ${feeAsset}`}
            muted
            error={insufficientFee}
          />
          <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: 8 }}>
            {sameAssetFee ? (
              <Row
                label="You pay"
                value={formatCrypto(totalSameAsset, selectedSymbol as SupportedAsset)}
                bold
                error={insufficient}
              />
            ) : (
              <>
                <Row
                  label="You pay"
                  value={formatCrypto(numAmount, selectedSymbol as SupportedAsset)}
                  bold
                  error={insufficient}
                />
                {fee > 0 && (
                  <div style={{ marginTop: 4 }}>
                    <Row
                      label="+ Gas"
                      value={`${fee} ${feeAsset}`}
                      bold
                      error={insufficientFee}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Errors */}
      {error && (
        <p role="alert" style={{
          display: 'flex', alignItems: 'center', gap: 6,
          fontSize: 'var(--text-sm)', color: 'var(--color-error)', margin: 0,
          padding: '10px 12px',
          backgroundColor: 'rgba(239,68,68,0.08)',
          border: '1px solid rgba(239,68,68,0.2)',
          borderRadius: 'var(--radius-md)',
        }}>
          <AlertCircle size={14} /> {error}
        </p>
      )}

      {/* Warning banner */}
      {activeNetwork && address && (
        <div style={{
          display: 'flex', alignItems: 'flex-start', gap: 8,
          padding: '10px 14px',
          backgroundColor: 'rgba(245,158,11,0.08)',
          border: '1px solid rgba(245,158,11,0.25)',
          borderRadius: 'var(--radius-md)',
        }}>
          <AlertCircle size={14} style={{ color: '#D97706', flexShrink: 0, marginTop: 2 }} />
          <p style={{ fontSize: 11, color: '#92400E', margin: 0, lineHeight: 1.5 }}>
            Confirm the address is on the <strong>{network}</strong> network. Withdrawals to the wrong network are permanent and cannot be recovered.
          </p>
        </div>
      )}

      <Button
        onClick={handleSend}
        loading={loading}
        fullWidth
        size="lg"
        disabled={
          !selectedDisplay || !network ||
          !address.trim() || address.trim().length < 5 ||
          numAmount <= 0 || insufficient || insufficientFee || belowMin
        }
        style={{ marginTop: 4 }}
      >
        <ExternalLink size={16} />
        Send {selectedSymbol}
      </Button>
    </div>
  )
}

function Row({ label, value, muted, bold, error }: {
  label: string; value: string; muted?: boolean; bold?: boolean; error?: boolean
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
      <span style={{
        fontSize: 'var(--text-xs)',
        color: muted ? 'var(--color-text-tertiary)' : 'var(--color-text-secondary)',
      }}>
        {label}
      </span>
      <span style={{
        fontSize: bold ? 'var(--text-base)' : 'var(--text-sm)',
        fontWeight: bold ? 700 : 500,
        color: error ? 'var(--color-error)' : 'var(--color-text-primary)',
        fontFamily: 'var(--font-mono)',
      }}>
        {value}
      </span>
    </div>
  )
}
