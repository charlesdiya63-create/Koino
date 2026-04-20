'use client'

import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { formatCurrency, parseNumeric } from '@/lib/utils'
import { useCurrency } from '@/lib/currency'
import { Skeleton } from '@/components/ui/Skeleton'
import type { Wallet } from '@/types'

interface BalanceCardProps {
  wallets: Wallet[]
  rates: Record<string, number>
  isLoading?: boolean
}

export default function BalanceCard({ wallets, rates, isLoading }: BalanceCardProps) {
  const [hidden, setHidden] = useState(false)
  const { currency } = useCurrency()

  // Sum every wallet's value expressed in the active currency.
  // `rates[asset]` is already the asset → currency rate; the currency itself maps to 1.
  const total = wallets.reduce((sum, w) => {
    const balance = parseNumeric(w.balance)
    const rate = w.asset === currency ? 1 : (rates[w.asset] ?? 0)
    return sum + balance * rate
  }, 0)

  if (isLoading) {
    return (
      <div>
        <Skeleton style={{ width: 140, height: 12, marginBottom: 12 }} />
        <Skeleton style={{ width: 260, height: 44 }} />
      </div>
    )
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <span style={{
          fontSize: 11,
          color: 'var(--color-text-tertiary)',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
        }}>
          Portfolio balance
        </span>
        <span style={{
          fontSize: 11, fontWeight: 700,
          padding: '1px 7px',
          borderRadius: 'var(--radius-full)',
          backgroundColor: 'var(--color-primary-light)',
          color: 'var(--color-primary)',
        }}>
          {currency}
        </span>
        <button
          type="button"
          onClick={() => setHidden((h) => !h)}
          aria-label={hidden ? 'Show balance' : 'Hide balance'}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'var(--color-primary)',
            display: 'flex', alignItems: 'center', padding: 0,
          }}
        >
          {hidden ? <EyeOff size={14} /> : <Eye size={14} />}
        </button>
      </div>

      <div style={{
        fontSize: 'clamp(2rem, 5vw, 2.75rem)',
        fontWeight: 700,
        color: 'var(--color-text-primary)',
        letterSpacing: '-0.02em',
        lineHeight: 1.1,
        fontFamily: 'var(--font-mono)',
      }}>
        {hidden ? '••••••••' : formatCurrency(total, currency)}
      </div>
    </div>
  )
}
