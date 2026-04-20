'use client'

import { useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { useWallets } from '@/hooks/useWallet'
import { useExchangeRate } from '@/hooks/useExchangeRate'
import { createClient } from '@/lib/supabase/client'
import { formatCrypto, formatNGN, parseNumeric } from '@/lib/utils'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import AssetPicker from './AssetPicker'
import RateDisplay from './RateDisplay'
import type { SupportedAsset } from '@/types'

export default function SellForm() {
  const { data: wallets = [] } = useWallets()
  const [asset, setAsset]     = useState<SupportedAsset>('BTC')
  const [amount, setAmount]   = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')
  const [success, setSuccess] = useState<{ ngnAmount: number; txId: string } | null>(null)

  const { data: rate } = useExchangeRate(asset, 'NGN')

  const fromWallet = wallets.find((w) => w.asset === asset)
  const fromBalance = parseNumeric(fromWallet?.balance ?? '0')
  const numAmount = parseFloat(amount) || 0
  const estimatedNGN = rate && numAmount > 0 ? numAmount * rate.rate : 0
  const insufficientBalance = numAmount > fromBalance

  const handleSell = async () => {
    if (!amount || numAmount <= 0) return
    setLoading(true); setError('')

    try {
      const supabase = createClient()
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { setError('Not authenticated'); setLoading(false); return }

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/process-sell`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ asset, amount: numAmount }),
        }
      )
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? 'Sell failed'); return }
      setSuccess({ ngnAmount: data.fiat_amount, txId: data.transaction_id })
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
        <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 8 }}>
          Sell order placed
        </h2>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', marginBottom: 24 }}>
          Sold {amount} {asset} for ≈ {formatNGN(success.ngnAmount)}. Payout is being processed.
        </p>
        <Button onClick={() => setSuccess(null)} variant="secondary" fullWidth>
          Sell more
        </Button>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <AssetPicker
        label="Asset to sell"
        selected={asset}
        wallets={wallets}
        assets={['BTC', 'ETH', 'USDT', 'BNB', 'DOGE']}
        onChange={setAsset}
      />

      <Input
        label={`Amount (${asset})`}
        type="number"
        placeholder="0.00"
        value={amount}
        onChange={(e) => { setAmount(e.target.value); setError('') }}
        error={insufficientBalance ? `Max: ${formatCrypto(fromBalance, asset)}` : undefined}
        helperText={fromBalance > 0 ? `Balance: ${formatCrypto(fromBalance, asset)}` : undefined}
      />

      {/* Max button */}
      {fromBalance > 0 && (
        <button
          type="button"
          onClick={() => setAmount(fromBalance.toString())}
          style={{
            alignSelf: 'flex-start', padding: '4px 10px',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--color-border)',
            backgroundColor: 'var(--color-surface-elevated)',
            color: 'var(--color-primary)',
            cursor: 'pointer', fontSize: 'var(--text-xs)', fontWeight: 600,
            marginTop: -8,
          }}
        >
          Sell max
        </button>
      )}

      {estimatedNGN > 0 && (
        <div style={{ backgroundColor: 'var(--color-surface-elevated)', borderRadius: 'var(--radius-md)', padding: '12px 16px' }}>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', margin: '0 0 4px' }}>
            You receive approximately
          </p>
          <p style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--color-text-primary)', margin: '0 0 6px', fontFamily: 'var(--font-mono)' }}>
            {formatNGN(estimatedNGN)}
          </p>
          <RateDisplay from={asset} />
        </div>
      )}

      {error && (
        <p role="alert" style={{ fontSize: 'var(--text-sm)', color: 'var(--color-error)', margin: 0 }}>{error}</p>
      )}

      <Button
        onClick={handleSell}
        loading={loading}
        fullWidth
        size="lg"
        disabled={!amount || numAmount <= 0 || insufficientBalance || !rate}
        style={{ marginTop: 8 }}
      >
        Sell {asset}
      </Button>

      <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', textAlign: 'center', margin: 0 }}>
        NGN payout will be sent to your registered bank account within 24 hours.
      </p>
    </div>
  )
}
