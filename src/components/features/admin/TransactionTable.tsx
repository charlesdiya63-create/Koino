'use client'

import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import type { TransactionStatus, TransactionType, SupportedAsset } from '@/types'

export interface AdminTransaction {
  id: string
  user_id: string
  type: TransactionType
  status: TransactionStatus
  from_asset: SupportedAsset | null
  from_amount: string | null
  to_asset: SupportedAsset | null
  to_amount: string | null
  fee_asset: SupportedAsset | null
  fee_amount: string
  metadata: Record<string, unknown> | null
  created_at: string
  completed_at: string | null
  // enriched
  username?: string | null
}

/** Extract a likely destination address from a transaction's metadata. */
function destinationAddress(tx: AdminTransaction): string | null {
  const m = tx.metadata
  if (!m || typeof m !== 'object') return null
  const addr = (m as Record<string, unknown>).destination_address
  return typeof addr === 'string' ? addr : null
}

function destinationNetwork(tx: AdminTransaction): string | null {
  const m = tx.metadata
  if (!m || typeof m !== 'object') return null
  const net = (m as Record<string, unknown>).network
  return typeof net === 'string' ? net : null
}

function destinationMemo(tx: AdminTransaction): string | null {
  const m = tx.metadata
  if (!m || typeof m !== 'object') return null
  const memo = (m as Record<string, unknown>).memo
  return typeof memo === 'string' && memo.length > 0 ? memo : null
}

const TYPE_LABELS: Record<string, string> = {
  buy: 'Buy', sell: 'Sell', swap: 'Swap', send: 'Send',
  receive: 'Receive', deposit: 'Deposit', withdrawal: 'Withdrawal',
  interest: 'Interest', bill_payment: 'Bill', card_debit: 'Card',
}

const TYPE_VARIANTS: Partial<Record<string, 'success' | 'info' | 'warning' | 'error' | 'neutral'>> = {
  buy: 'success', sell: 'warning', swap: 'info',
  send: 'neutral', receive: 'success',
}

function statusVariant(s: string): 'success' | 'error' | 'warning' | 'neutral' {
  if (s === 'completed') return 'success'
  if (s === 'failed' || s === 'cancelled') return 'error'
  if (s === 'pending') return 'warning'
  return 'neutral'
}

interface TransactionTableProps {
  transactions: AdminTransaction[]
  isLoading?: boolean
  expandedId: string | null
  onToggleExpand: (id: string) => void
}

export default function TransactionTable({
  transactions, isLoading, expandedId, onToggleExpand,
}: TransactionTableProps) {
  if (isLoading) {
    return (
      <div>
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} style={{ display: 'flex', gap: 16, padding: '14px 0', borderBottom: '1px solid var(--color-border)', alignItems: 'center' }}>
            {[90, 120, 80, 80, 80, 120, 80, 100].map((w, j) => (
              <Skeleton key={j} style={{ width: w, height: j < 2 ? 14 : 22, borderRadius: j < 2 ? 4 : 'var(--radius-full)', flexShrink: 0 }} />
            ))}
          </div>
        ))}
      </div>
    )
  }

  if (transactions.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '48px 0', color: 'var(--color-text-tertiary)', fontSize: 'var(--text-sm)' }}>
        No transactions match your filters
      </div>
    )
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 800 }}>
        <thead>
          <tr>
            {['ID', 'User', 'Type', 'Asset', 'Amount', 'Destination', 'Status', 'Time', ''].map((h) => (
              <th key={h} style={{
                padding: '10px 14px', textAlign: 'left',
                fontSize: 'var(--text-xs)', fontWeight: 700,
                color: 'var(--color-text-tertiary)',
                textTransform: 'uppercase', letterSpacing: '0.05em',
                borderBottom: '1px solid var(--color-border)',
                whiteSpace: 'nowrap',
              }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {transactions.map((tx) => {
            const isExpanded = expandedId === tx.id
            return (
              <>
                <tr
                  key={tx.id}
                  onClick={() => onToggleExpand(tx.id)}
                  style={{
                    borderBottom: isExpanded ? 'none' : '1px solid var(--color-border)',
                    cursor: 'pointer',
                    backgroundColor: isExpanded ? 'var(--color-surface-elevated)' : 'transparent',
                  }}
                >
                  <td style={{ padding: '12px 14px', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-text-tertiary)' }}>
                    {tx.id.slice(0, 8)}…
                  </td>
                  <td style={{ padding: '12px 14px', fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)' }}>
                    {tx.username ? `@${tx.username}` : tx.user_id.slice(0, 8) + '…'}
                  </td>
                  <td style={{ padding: '12px 14px' }}>
                    <Badge variant={TYPE_VARIANTS[tx.type] ?? 'neutral'}>
                      {TYPE_LABELS[tx.type] ?? tx.type}
                    </Badge>
                  </td>
                  <td style={{ padding: '12px 14px', fontWeight: 600, fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)' }}>
                    {tx.from_asset ?? tx.to_asset ?? '—'}
                  </td>
                  <td style={{ padding: '12px 14px', fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--color-text-primary)' }}>
                    {tx.from_amount
                      ? `${parseFloat(tx.from_amount).toFixed(6)}`
                      : tx.to_amount
                        ? `${parseFloat(tx.to_amount).toFixed(6)}`
                        : '—'
                    }
                  </td>
                  <td style={{ padding: '12px 14px', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--color-text-secondary)', maxWidth: 180 }}>
                    {(() => {
                      const addr = destinationAddress(tx)
                      const net  = destinationNetwork(tx)
                      if (!addr) return <span style={{ color: 'var(--color-text-tertiary)' }}>—</span>
                      return (
                        <div>
                          <div title={addr} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {addr.slice(0, 8)}…{addr.slice(-6)}
                          </div>
                          {net && (
                            <div style={{ fontSize: 10, color: 'var(--color-text-tertiary)', marginTop: 2 }}>
                              on {net}
                            </div>
                          )}
                        </div>
                      )
                    })()}
                  </td>
                  <td style={{ padding: '12px 14px' }}>
                    <Badge variant={statusVariant(tx.status)}>
                      {tx.status}
                    </Badge>
                  </td>
                  <td style={{ padding: '12px 14px', fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', whiteSpace: 'nowrap' }}>
                    {new Date(tx.created_at).toLocaleString()}
                  </td>
                  <td style={{ padding: '12px 14px', fontSize: 'var(--text-xs)', color: 'var(--color-primary)', fontWeight: 600 }}>
                    {isExpanded ? '▲' : '▼'}
                  </td>
                </tr>

                {/* Expanded detail row */}
                {isExpanded && (
                  <tr key={`${tx.id}-detail`}>
                    <td colSpan={9} style={{
                      padding: '16px 24px',
                      backgroundColor: 'var(--color-surface-elevated)',
                      borderBottom: '1px solid var(--color-border)',
                    }}>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 16 }}>
                        {[
                          { label: 'Full ID',              value: tx.id },
                          { label: 'User ID',              value: tx.user_id },
                          { label: 'From',                 value: tx.from_amount ? `${tx.from_amount} ${tx.from_asset}` : '—' },
                          { label: 'To',                   value: tx.to_amount   ? `${tx.to_amount} ${tx.to_asset}` : '—' },
                          { label: 'Fee',                  value: parseFloat(tx.fee_amount) > 0 ? `${tx.fee_amount} ${tx.fee_asset ?? tx.from_asset ?? tx.to_asset ?? ''}` : '—' },
                          { label: 'Network',              value: destinationNetwork(tx) ?? '—' },
                          { label: 'Destination address',  value: destinationAddress(tx) ?? '—', wide: true },
                          { label: 'Memo / tag',           value: destinationMemo(tx) ?? '—' },
                          { label: 'Completed at',         value: tx.completed_at ? new Date(tx.completed_at).toLocaleString() : '—' },
                        ].map(({ label, value, wide }) => (
                          <div key={label} style={wide ? { gridColumn: '1 / -1' } : undefined}>
                            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-text-tertiary)', marginBottom: 4 }}>
                              {label}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--color-text-secondary)', fontFamily: 'var(--font-mono)', wordBreak: 'break-all' }}>
                              {value}
                            </div>
                          </div>
                        ))}
                      </div>
                    </td>
                  </tr>
                )}
              </>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
