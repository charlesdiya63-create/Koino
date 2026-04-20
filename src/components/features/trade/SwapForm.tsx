'use client'

import { useState, useEffect } from 'react'
import { ArrowUpDown, CheckCircle2 } from 'lucide-react'
import { useWallets } from '@/hooks/useWallet'
import { useExchangeRate } from '@/hooks/useExchangeRate'
import { createClient } from '@/lib/supabase/client'
import { formatCrypto, parseNumeric } from '@/lib/utils'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import AssetPicker from './AssetPicker'
import RateDisplay from './RateDisplay'
import type { SupportedAsset } from '@/types'

export default function SwapForm() {
  const { data: wallets = [] } = useWallets()
  const [fromAsset, setFromAsset] = useState<SupportedAsset>('BTC')
  const [toAsset, setToAsset]     = useState<SupportedAsset>('USDT')
  const [amount, setAmount]       = useState('')
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState('')
  const [success, setSuccess]     = useState<{ toAmount: number; txId: string } | null>(null)

  const { data: fromRate } = useExchangeRate(fromAsset, 'USD')
  const { data: toRate }   = useExchangeRate(toAsset, 'USD')

  const exchangeRate = (fromRate && toRate && toRate.rate > 0)
    ? fromRate.rate / toRate.rate : null

  const toAmount = exchangeRate && amount ? parseFloat(amount) * exchangeRate : null

  const fromWallet = wallets.find((w) => w.asset === fromAsset)
  const fromBalance = parseNumeric(fromWallet?.balance ?? '0')
  const numAmount = parseFloat(amount) || 0
  const insufficientBalance = numAmount > fromBalance

  const flip = () => { setFromAsset(toAsset); setToAsset(fromAsset); setAmount('') }

  const handleSwap = async () => {
    if (!amount || !toAmount) return
    setLoading(true); setError('')

    try {
      const supabase = createClient()
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { setError('Not authenticated'); return }

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/process-swap`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
          body: JSON.stringify({ from_asset: fromAsset, from_amount: numAmount, to_asset: toAsset }),
        }
      )
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? 'Swap failed'); return }
      setSuccess({ toAmount: data.to_amount, txId: data.transaction_id })
      setAmount('')
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div style={{ textAlign: 'center', padding: '24px 0' }}>
        <div style={{ width: 64, height: 64, borderRadius: '50%', backgroundColor: 'rgba(20,184,166,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
          <CheckCircle2 size={32} style={{ color: 'var(--color-success)' }} />
        </div>
        <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 8 }}>Swap complete</h2>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', marginBottom: 24 }}>
          You swapped {amount} {fromAsset} for {formatCrypto(success.toAmount, toAsset)} — done.
        </p>
        <Button onClick={() => setSuccess(null)} variant="secondary" fullWidth>Make another swap</Button>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <AssetPicker label="From" selected={fromAsset} wallets={wallets} exclude={toAsset}
        assets={['BTC','ETH','USDT','BNB','DOGE']} onChange={setFromAsset} />

      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <button type="button" onClick={flip}
          style={{ width: 40, height: 40, borderRadius: '50%', backgroundColor: 'var(--color-surface-elevated)', border: '1px solid var(--color-border)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-primary)' }}>
          <ArrowUpDown size={18} />
        </button>
      </div>

      <AssetPicker label="To" selected={toAsset} wallets={wallets} exclude={fromAsset}
        assets={['BTC','ETH','USDT','BNB','DOGE']} onChange={setToAsset} />

      <Input
        label={`Amount (${fromAsset})`}
        type="number"
        placeholder="0.00"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        error={insufficientBalance ? `Max: ${formatCrypto(fromBalance, fromAsset)}` : undefined}
        helperText={fromBalance > 0 ? `Balance: ${formatCrypto(fromBalance, fromAsset)}` : undefined}
      />

      {toAmount !== null && (
        <div style={{ backgroundColor: 'var(--color-surface-elevated)', borderRadius: 'var(--radius-md)', padding: '12px 16px' }}>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', margin: '0 0 4px' }}>You receive</p>
          <p style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--color-text-primary)', margin: '0 0 6px', fontFamily: 'var(--font-mono)' }}>
            {formatCrypto(toAmount, toAsset)}
          </p>
          <RateDisplay from={fromAsset} />
        </div>
      )}

      {error && <p role="alert" style={{ fontSize: 'var(--text-sm)', color: 'var(--color-error)', margin: 0 }}>{error}</p>}

      <Button
        onClick={handleSwap}
        loading={loading}
        fullWidth
        disabled={!amount || numAmount <= 0 || insufficientBalance || !exchangeRate}
        size="lg"
        style={{ marginTop: 8 }}
      >
        Swap {fromAsset} → {toAsset}
      </Button>
    </div>
  )
}
