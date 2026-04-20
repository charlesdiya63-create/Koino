'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Coins, Plus, Minus, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { createClient } from '@/lib/supabase/client'
import { formatCrypto, parseNumeric } from '@/lib/utils'
import type { SupportedAsset } from '@/types'

interface Props {
  userId: string
  asset: string
  currentBalance: string
  /** 'row' — small outlined button for inline table use.
   *  'prominent' — filled primary button for the page header. */
  variant?: 'row' | 'prominent'
}

export default function AdjustBalanceButton({ userId, asset, currentBalance, variant = 'row' }: Props) {
  const router = useRouter()
  const [open, setOpen]         = useState(false)
  const [direction, setDirection] = useState<'add' | 'deduct'>('add')
  const [amount, setAmount]     = useState('')
  const [reason, setReason]     = useState('')
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState<string | null>(null)
  const [toast, setToast]       = useState<string | null>(null)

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
      else if (message.includes('forbidden'))    setError(`Admin access required. Detail: ${message}`)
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

      {variant === 'prominent' ? (
        <Button size="sm" variant="primary" onClick={() => setOpen(true)}>
          <Coins size={14} />
          Adjust {asset} balance
        </Button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          title={`Adjust ${asset} balance`}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            fontSize: 12, fontWeight: 700,
            color: '#ffffff',
            backgroundColor: 'var(--color-primary)',
            border: 'none',
            borderRadius: 'var(--radius-sm)',
            padding: '6px 12px', cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          <Coins size={12} />
          Adjust
        </button>
      )}

      <Modal
        open={open}
        onClose={() => { if (!loading) { setOpen(false); reset() } }}
        title={`Adjust ${asset} balance`}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Current balance */}
          <div style={{
            padding: '10px 14px',
            backgroundColor: 'var(--color-surface-elevated)',
            borderRadius: 'var(--radius-md)',
          }}>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', fontWeight: 600, marginBottom: 2 }}>
              Current balance
            </div>
            <div style={{ fontSize: 'var(--text-base)', fontWeight: 700, color: 'var(--color-text-primary)', fontFamily: 'var(--font-mono)' }}>
              {formatCrypto(parseNumeric(currentBalance), asset as SupportedAsset)}
            </div>
          </div>

          {/* Direction toggle */}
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

          {/* Amount */}
          <Input
            label={`Amount (${asset})`}
            type="number"
            placeholder="0.00"
            value={amount}
            onChange={(e) => { setAmount(e.target.value); setError(null) }}
            style={{ fontFamily: 'var(--font-mono)' }}
            autoFocus
          />

          {/* Reason */}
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

          {/* Error */}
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

          {/* Actions */}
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
