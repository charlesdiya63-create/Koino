'use client'

import { useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, ArrowLeftRight, ChevronDown, ChevronUp } from 'lucide-react'
import { formatRelativeTime, formatCrypto, formatNGN, parseNumeric } from '@/lib/utils'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import type { Transaction, SupportedAsset, TransactionType, TransactionStatus } from '@/types'

function TxIcon({ type }: { type: TransactionType }) {
  const incoming = ['buy', 'receive', 'deposit', 'interest']
  const isIn = incoming.includes(type)
  const isSwap = type === 'swap'

  if (isSwap) return <div style={{ width: 36, height: 36, borderRadius: '50%', backgroundColor: 'rgba(59,130,246,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ArrowLeftRight size={16} style={{ color: 'var(--color-info)' }} /></div>
  if (isIn)   return <div style={{ width: 36, height: 36, borderRadius: '50%', backgroundColor: 'rgba(20,184,166,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ArrowDownLeft size={16} style={{ color: 'var(--color-success)' }} /></div>
  return              <div style={{ width: 36, height: 36, borderRadius: '50%', backgroundColor: 'rgba(239,68,68,0.15)',   display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ArrowUpRight  size={16} style={{ color: 'var(--color-error)' }} /></div>
}

const TX_LABELS: Record<TransactionType, string> = {
  buy: 'Bought', sell: 'Sold', swap: 'Swapped', send: 'Sent',
  receive: 'Received', deposit: 'Deposited', withdrawal: 'Withdrawn',
  interest: 'Interest', bill_payment: 'Bill payment', card_debit: 'Card debit',
}

const STATUS_VARIANT: Record<TransactionStatus, 'success' | 'warning' | 'error' | 'neutral'> = {
  completed: 'success', pending: 'warning', failed: 'error', cancelled: 'neutral',
}

function TxRow({ tx }: { tx: Transaction }) {
  const [expanded, setExpanded] = useState(false)

  const mainAsset = tx.to_asset ?? tx.from_asset
  const mainAmount = parseNumeric(tx.to_amount ?? tx.from_amount ?? '0')
  const isIncoming = ['buy', 'receive', 'deposit', 'interest'].includes(tx.type)

  return (
    <div style={{ borderBottom: '1px solid var(--color-border)' }}>
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        style={{
          display: 'flex', alignItems: 'center', gap: 12, width: '100%',
          padding: '14px 0', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left',
        }}
      >
        <TxIcon type={tx.type} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600, color: 'var(--color-text-primary)', fontSize: 'var(--text-sm)' }}>
            {TX_LABELS[tx.type] ?? tx.type}
            {tx.type === 'swap' && tx.from_asset && tx.to_asset && ` ${tx.from_asset} → ${tx.to_asset}`}
          </div>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', marginTop: 2 }}>
            {formatRelativeTime(tx.created_at)}
          </div>
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <div style={{
            fontWeight: 600, fontSize: 'var(--text-sm)', fontFamily: 'var(--font-mono)',
            color: isIncoming ? 'var(--color-success)' : 'var(--color-text-primary)',
          }}>
            {isIncoming ? '+' : '-'}{mainAsset ? formatCrypto(mainAmount, mainAsset as SupportedAsset) : '—'}
          </div>
          <div style={{ marginTop: 3 }}>
            <Badge variant={STATUS_VARIANT[tx.status]}>{tx.status}</Badge>
          </div>
        </div>
        <div style={{ color: 'var(--color-text-tertiary)', marginLeft: 4 }}>
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </div>
      </button>

      {expanded && (
        <div style={{
          padding: '0 0 14px 48px',
          display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 16px',
        }}>
          {tx.exchange_rate && (
            <Detail label="Rate" value={`${formatNGN(parseNumeric(tx.exchange_rate))} / ${tx.from_asset}`} />
          )}
          {parseNumeric(tx.fee_amount) > 0 && (
            <Detail label="Fee" value={formatCrypto(parseNumeric(tx.fee_amount), (tx.fee_asset ?? 'USDT') as SupportedAsset)} />
          )}
          {tx.reference_id && <Detail label="Reference" value={tx.reference_id} mono />}
          <Detail label="Date" value={new Date(tx.created_at).toLocaleString('en-NG')} />
        </div>
      )}
    </div>
  )
}

function Detail({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', marginBottom: 2 }}>{label}</div>
      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', fontFamily: mono ? 'var(--font-mono)' : undefined, wordBreak: 'break-all' }}>{value}</div>
    </div>
  )
}

interface TransactionListProps {
  transactions: Transaction[]
  isLoading?: boolean
  onLoadMore?: () => void
  hasMore?: boolean
}

export default function TransactionList({ transactions, isLoading, onLoadMore, hasMore }: TransactionListProps) {
  if (isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 0', borderBottom: '1px solid var(--color-border)' }}>
            <Skeleton style={{ width: 36, height: 36, borderRadius: '50%', flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <Skeleton style={{ width: 100, height: 14, marginBottom: 6 }} />
              <Skeleton style={{ width: 60, height: 12 }} />
            </div>
            <div style={{ textAlign: 'right' }}>
              <Skeleton style={{ width: 80, height: 14, marginBottom: 6 }} />
              <Skeleton style={{ width: 50, height: 12 }} />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (transactions.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '48px 24px' }}>
        <div style={{ fontSize: '2rem', marginBottom: 12 }}>📭</div>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)' }}>No transactions yet.</p>
      </div>
    )
  }

  return (
    <div>
      {transactions.map((tx) => <TxRow key={tx.id} tx={tx} />)}
      {hasMore && onLoadMore && (
        <button
          type="button"
          onClick={onLoadMore}
          style={{
            width: '100%', padding: '14px', background: 'none', border: 'none',
            color: 'var(--color-primary)', fontSize: 'var(--text-sm)', fontWeight: 600,
            cursor: 'pointer', marginTop: 8,
          }}
        >
          Load more
        </button>
      )}
    </div>
  )
}
