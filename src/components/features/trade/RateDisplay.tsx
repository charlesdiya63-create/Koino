'use client'

import { Clock } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { useExchangeRate } from '@/hooks/useExchangeRate'
import { useCurrency, type DisplayCurrency } from '@/lib/currency'
import type { SupportedAsset } from '@/types'

interface RateDisplayProps {
  from: SupportedAsset | string
  /** Override the quote currency. Defaults to the user's display currency. */
  to?: DisplayCurrency
}

export default function RateDisplay({ from, to }: RateDisplayProps) {
  const { currency } = useCurrency()
  const quote = to ?? currency
  const { data, dataUpdatedAt } = useExchangeRate(from, quote)

  if (!data) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <div style={{ width: 80, height: 14, borderRadius: 4, backgroundColor: 'var(--color-surface-elevated)', animation: 'pulse 1.5s infinite' }} />
      </div>
    )
  }

  const secondsAgo = Math.round((Date.now() - dataUpdatedAt) / 1000)
  const ageLabel = secondsAgo < 60 ? `${secondsAgo}s ago` : `${Math.round(secondsAgo / 60)}m ago`

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <span style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', fontFamily: 'var(--font-mono)' }}>
        1 {from} = {formatCurrency(data.rate, quote)}
      </span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)' }}>
        <Clock size={11} />
        {ageLabel}
      </span>
    </div>
  )
}
