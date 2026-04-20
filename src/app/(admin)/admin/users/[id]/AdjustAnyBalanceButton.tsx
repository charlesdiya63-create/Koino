'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { Coins, Plus, Minus, AlertCircle, ChevronDown, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { createClient } from '@/lib/supabase/client'
import { useDisplayAssets } from '@/hooks/usePlatformAssets'
import { formatCrypto, parseNumeric } from '@/lib/utils'
import type { SupportedAsset } from '@/types'

interface WalletSummary {
  asset: string
  balance: string
}

interface Props {
  userId: string
  wallets: WalletSummary[]
}

/** Header-level button: admin clicks once, picks any asset + amount + reason. */
export default function AdjustAnyBalanceButton({ userId, wallets }: Props) {
  const router = useRouter()
  const { assets: displayAssets, isLoading: assetsLoading } = useDisplayAssets()
  const [open, setOpen]           = useState(false)
  const [asset, setAsset]         = useState<string>('')
  const [direction, setDirection] = useState<'add' | 'deduct'>('add')
  const [amount, setAmount]       = useState('')
  const [reason, setReason]       = useState('')
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState<string | null>(null)
  const [toast, setToast]         = useState<string | null>(null)

  // Build the full option list: every active, user-facing asset.
  // Each shows the user's current balance (0 if no wallet exists yet —
  // the RPC creates the wallet on first credit).
  const walletMap = useMemo(
    () => Object.fromEntries(wallets.map((w) => [w.asset, w.balance])),
    [wallets]
  )
  const options = useMemo(
    () => displayAssets.map(({ asset: a }) => ({
      symbol: a.symbol,
      name:   a.name,
      balance: walletMap[a.symbol] ?? '0',
    })),
    [displayAssets, walletMap]
  )

  // Seed the selected asset once the options have loaded
  useEffect(() => {
    if (!asset && options.length > 0) setAsset(options[0].symbol)
  }, [options, asset])

  const currentBalance = options.find((o) => o.symbol === asset)?.balance ?? '0'

  function reset() {
    setDirection('add'); setAmount(''); setReason(''); setError(null)
  }

  async function submit() {
    const num = parseFloat(amount)
    if (isNaN(num) || num <= 0) {
      setError('Enter a positive amount'); return
    }
    const signed = direction === 'add' ? num : -num
    const balNum = parseNumeric(currentBalance)
    if (direction === 'deduct' && num > balNum) {
      setError(`Cannot deduct more than current balance (${formatCrypto(balNum, asset as SupportedAsset)})`)
      return
    }

    setLoading(true); setError(null)
    try {
      const supabase = createClient()
      // Re-verify auth first — if the session is stale, refresh it
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setError('Your session expired. Please sign in again at /admin/login.')
        setLoading(false); return
      }

      const { data, error } = await supabase.rpc('admin_adjust_balance', {
        p_user_id: userId,
        p_asset:   asset,
        p_amount:  signed,
        p_reason:  reason.trim() || null,
      })
      if (error) throw new Error(error.message ?? 'Adjustment failed')
      setToast(`Balance ${direction === 'add' ? 'added' : 'deducted'}. Transaction ${String(data).slice(0, 8)}…`)
      setTimeout(() => setToast(null), 4000)
      setOpen(false)
      reset()
      router.refresh()
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong'
      if (message.includes('would_go_negative')) setError('This deduction would make the balance negative.')
      else if (message.includes('forbidden'))    setError(`Admin access required. Detail from server: ${message}`)
      else setError(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {toast && (
        <div style={{
          position: 'fixed', top: 24, right: 24, zIndex: 300,
          padding: '12px 20px', borderRadius: 'var(--radius-md)',
          backgroundColor: '#D1FAE5', color: '#065F46',
          fontWeight: 600, fontSize: 'var(--text-sm)',
          boxShadow: 'var(--shadow-lg)',
        }}>
          {toast}
        </div>
      )}

      <Button size="sm" variant="primary" onClick={() => setOpen(true)}>
        <Coins size={14} />
        Add / Adjust balance
      </Button>

      <Modal
        open={open}
        onClose={() => { if (!loading) { setOpen(false); reset() } }}
        title="Adjust user balance"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Asset picker */}
          <div>
            <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: 6 }}>
              Asset
            </label>
            <div style={{ position: 'relative' }}>
              <select
                value={asset}
                onChange={(e) => { setAsset(e.target.value); setError(null) }}
                disabled={assetsLoading || options.length === 0}
                style={{
                  width: '100%', height: 40, padding: '0 36px 0 12px',
                  backgroundColor: 'var(--color-surface-elevated)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-md)',
                  fontSize: 'var(--text-sm)',
                  color: 'var(--color-text-primary)',
                  fontFamily: 'var(--font-mono)', fontWeight: 600,
                  outline: 'none',
                  appearance: 'none',
                  cursor: assetsLoading ? 'wait' : 'pointer',
                }}
              >
                {assetsLoading && <option value="">Loading assets…</option>}
                {!assetsLoading && options.length === 0 && (
                  <option value="">No assets configured</option>
                )}
                {options.map((o) => (
                  <option key={o.symbol} value={o.symbol}>
                    {o.symbol} — {o.name} · {formatCrypto(parseNumeric(o.balance), o.symbol as SupportedAsset)}
                  </option>
                ))}
              </select>
              {assetsLoading ? (
                <Loader2 size={14} className="animate-spin" style={{
                  position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                  color: 'var(--color-text-tertiary)', pointerEvents: 'none',
                }} />
              ) : (
                <ChevronDown size={14} style={{
                  position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                  color: 'var(--color-text-tertiary)', pointerEvents: 'none',
                }} />
              )}
            </div>
            {!walletMap[asset] && asset && (
              <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', margin: '6px 0 0' }}>
                No {asset} wallet yet — one will be created automatically on first credit.
              </p>
            )}
          </div>

          {/* Direction */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {(['add', 'deduct'] as const).map((d) => {
              const selected = direction === d
              const isAdd = d === 'add'
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDirection(d)}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                    padding: '10px 14px',
                    border: '1.5px solid',
                    borderColor: selected
                      ? (isAdd ? 'var(--color-success)' : 'var(--color-error)')
                      : 'var(--color-border)',
                    backgroundColor: selected
                      ? (isAdd ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)')
                      : 'transparent',
                    color: selected
                      ? (isAdd ? 'var(--color-success)' : 'var(--color-error)')
                      : 'var(--color-text-secondary)',
                    borderRadius: 'var(--radius-md)',
                    cursor: 'pointer',
                    fontWeight: 600, fontSize: 'var(--text-sm)',
                  }}
                >
                  {isAdd ? <Plus size={14} /> : <Minus size={14} />}
                  {isAdd ? 'Add balance' : 'Deduct'}
                </button>
              )
            })}
          </div>

          <Input
            label={`Amount (${asset})`}
            type="number"
            placeholder="0.00"
            value={amount}
            onChange={(e) => { setAmount(e.target.value); setError(null) }}
            style={{ fontFamily: 'var(--font-mono)' }}
            autoFocus
          />

          <div>
            <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: 6 }}>
              Reason <span style={{ color: 'var(--color-text-tertiary)', fontWeight: 400 }}>(optional, audit log)</span>
            </label>
            <textarea
              value={reason}
              onChange={(e) => { setReason(e.target.value); setError(null) }}
              placeholder="e.g. Manual top-up per support ticket #1234"
              rows={3}
              style={{
                width: '100%', boxSizing: 'border-box',
                padding: '10px 12px',
                backgroundColor: 'var(--color-surface-elevated)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                color: 'var(--color-text-primary)',
                fontSize: 'var(--text-sm)',
                resize: 'vertical',
                outline: 'none',
                fontFamily: 'inherit',
              }}
            />
          </div>

          {error && (
            <p style={{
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

          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
            <Button
              variant="secondary" size="sm"
              onClick={() => { setOpen(false); reset() }}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              variant={direction === 'add' ? 'primary' : 'destructive'}
              size="sm"
              onClick={submit}
              loading={loading}
              disabled={!amount}
            >
              {direction === 'add' ? (
                <><Plus size={13} /> Credit wallet</>
              ) : (
                <><Minus size={13} /> Debit wallet</>
              )}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
