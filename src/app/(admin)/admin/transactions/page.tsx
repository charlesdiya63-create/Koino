'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Search, Download, RefreshCw } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import TransactionTable, { type AdminTransaction } from '@/components/features/admin/TransactionTable'
import { Button } from '@/components/ui/Button'
import type { TransactionStatus, TransactionType, SupportedAsset } from '@/types'

const TYPE_OPTIONS: TransactionType[] = ['buy', 'sell', 'swap', 'send', 'receive', 'deposit', 'withdrawal']
const STATUS_OPTIONS: TransactionStatus[] = ['pending', 'completed', 'failed', 'cancelled']
const ASSET_OPTIONS: Exclude<SupportedAsset, 'NGN'>[] = ['BTC', 'ETH', 'USDT', 'BNB', 'DOGE']

function FilterChip({
  label, active, onClick,
}: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} style={{
      padding: '4px 12px', borderRadius: 'var(--radius-full)',
      border: '1px solid',
      borderColor: active ? 'var(--color-primary)' : 'var(--color-border)',
      backgroundColor: active ? 'var(--color-primary-light)' : 'transparent',
      color: active ? 'var(--color-primary)' : 'var(--color-text-secondary)',
      fontSize: 'var(--text-xs)', fontWeight: 600, cursor: 'pointer',
      whiteSpace: 'nowrap',
    }}>
      {label}
    </button>
  )
}

function toggleSet<T>(set: Set<T>, value: T): Set<T> {
  const next = new Set(set)
  if (next.has(value)) next.delete(value)
  else next.add(value)
  return next
}

export default function AdminTransactionsPage() {
  const [transactions, setTransactions] = useState<AdminTransaction[]>([])
  const [loading, setLoading]           = useState(true)
  const [expandedId, setExpandedId]     = useState<string | null>(null)
  const [search, setSearch]             = useState('')
  const [typeFilter, setTypeFilter]     = useState<Set<TransactionType>>(new Set())
  const [statusFilter, setStatusFilter] = useState<Set<TransactionStatus>>(new Set())
  const [assetFilter, setAssetFilter]   = useState<Set<string>>(new Set())
  const [dateFrom, setDateFrom]         = useState('')
  const [dateTo, setDateTo]             = useState('')
  const [exporting, setExporting]       = useState(false)
  const searchRef                       = useRef<ReturnType<typeof setTimeout> | null>(null)

  const fetchTransactions = useCallback(async (q: string) => {
    setLoading(true)
    const supabase = createClient()

    let req = supabase
      .from('transactions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500)

    if (typeFilter.size > 0)   req = req.in('type', [...typeFilter])
    if (statusFilter.size > 0) req = req.in('status', [...statusFilter])
    if (assetFilter.size > 0)  {
      const assets = [...assetFilter]
      req = req.or(assets.map((a) => `from_asset.eq.${a},to_asset.eq.${a}`).join(','))
    }
    if (dateFrom) req = req.gte('created_at', new Date(dateFrom).toISOString())
    if (dateTo)   req = req.lte('created_at', new Date(dateTo + 'T23:59:59').toISOString())

    const { data, error } = await req
    if (error) { console.error(error); setLoading(false); return }

    // Enrich with usernames
    const userIds = [...new Set((data ?? []).map((tx) => tx.user_id))]
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, username')
      .in('id', userIds)

    const profileMap: Record<string, string | null> = {}
    profiles?.forEach((p) => { profileMap[p.id] = p.username })

    let enriched = (data ?? []).map((tx) => ({
      ...tx,
      username: profileMap[tx.user_id] ?? null,
    })) as AdminTransaction[]

    // Client-side search by tx ID or username
    if (q.trim()) {
      const q_ = q.toLowerCase()
      enriched = enriched.filter(
        (tx) => tx.id.includes(q_) || (tx.username ?? '').toLowerCase().includes(q_)
      )
    }

    setTransactions(enriched)
    setLoading(false)
  }, [typeFilter, statusFilter, assetFilter, dateFrom, dateTo])

  useEffect(() => {
    if (searchRef.current) clearTimeout(searchRef.current)
    searchRef.current = setTimeout(() => fetchTransactions(search), 400)
    return () => { if (searchRef.current) clearTimeout(searchRef.current) }
  }, [search, fetchTransactions])

  // Real-time subscription
  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel('admin-transactions')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'transactions' }, () => {
        fetchTransactions(search)
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [fetchTransactions, search])

  function exportCSV() {
    setExporting(true)
    try {
      const MAX = 10000
      const rows = transactions.slice(0, MAX)
      const headers = ['id', 'user', 'type', 'status', 'from_asset', 'from_amount', 'to_asset', 'to_amount', 'fee_asset', 'fee_amount', 'destination_address', 'network', 'memo', 'created_at']
      const meta = (tx: typeof rows[number], key: string) => {
        const m = tx.metadata as Record<string, unknown> | null
        const v = m && typeof m === 'object' ? m[key] : null
        return typeof v === 'string' ? v : ''
      }
      const csv = [
        headers.join(','),
        ...rows.map((tx) =>
          [
            tx.id,
            tx.username ?? tx.user_id,
            tx.type,
            tx.status,
            tx.from_asset ?? '',
            tx.from_amount ?? '',
            tx.to_asset ?? '',
            tx.to_amount ?? '',
            tx.fee_asset ?? '',
            tx.fee_amount,
            meta(tx, 'destination_address'),
            meta(tx, 'network'),
            meta(tx, 'memo'),
            tx.created_at,
          ].map((v) => {
            // CSV-escape values that contain commas/quotes
            const str = String(v ?? '')
            return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str
          }).join(',')
        ),
      ].join('\n')

      const blob = new Blob([csv], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `koino-transactions-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
    } finally {
      setExporting(false)
    }
  }

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 28, gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--color-text-primary)', margin: '0 0 6px' }}>
            Transactions
          </h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', margin: 0 }}>
            Monitor all platform activity · {transactions.length} results
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Button variant="secondary" size="sm" onClick={() => fetchTransactions(search)}>
            <RefreshCw size={14} />
            Refresh
          </Button>
          <Button variant="secondary" size="sm" onClick={exportCSV} loading={exporting}>
            <Download size={14} />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Search */}
      <div style={{ position: 'relative', maxWidth: 380, marginBottom: 16 }}>
        <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-tertiary)' }} />
        <input
          type="text"
          placeholder="Search by transaction ID or @username…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            width: '100%', boxSizing: 'border-box',
            paddingLeft: 36, paddingRight: 12, height: 40,
            backgroundColor: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-md)',
            fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)',
            outline: 'none',
          }}
        />
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 20 }}>
        {/* Type */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', fontWeight: 600 }}>Type:</span>
          {TYPE_OPTIONS.map((t) => (
            <FilterChip key={t} label={t} active={typeFilter.has(t)} onClick={() => setTypeFilter(toggleSet(typeFilter, t))} />
          ))}
        </div>

        <div style={{ width: 1, backgroundColor: 'var(--color-border)', alignSelf: 'stretch' }} />

        {/* Status */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', fontWeight: 600 }}>Status:</span>
          {STATUS_OPTIONS.map((s) => (
            <FilterChip key={s} label={s} active={statusFilter.has(s)} onClick={() => setStatusFilter(toggleSet(statusFilter, s))} />
          ))}
        </div>

        <div style={{ width: 1, backgroundColor: 'var(--color-border)', alignSelf: 'stretch' }} />

        {/* Asset */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', fontWeight: 600 }}>Asset:</span>
          {ASSET_OPTIONS.map((a) => (
            <FilterChip key={a} label={a} active={assetFilter.has(a)} onClick={() => setAssetFilter(toggleSet(assetFilter, a))} />
          ))}
        </div>
      </div>

      {/* Date range */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, alignItems: 'center', flexWrap: 'wrap' }}>
        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', fontWeight: 600 }}>Date range:</span>
        {[
          { label: 'From', value: dateFrom, onChange: setDateFrom },
          { label: 'To',   value: dateTo,   onChange: setDateTo },
        ].map(({ label, value, onChange }) => (
          <input
            key={label}
            type="date"
            aria-label={label}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            style={{
              height: 36, padding: '0 10px',
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)',
              outline: 'none',
            }}
          />
        ))}
        {(dateFrom || dateTo) && (
          <button onClick={() => { setDateFrom(''); setDateTo('') }} style={{
            fontSize: 'var(--text-xs)', color: 'var(--color-primary)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600,
          }}>
            Clear dates
          </button>
        )}
      </div>

      {/* Table */}
      <div style={{
        backgroundColor: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden',
      }}>
        <TransactionTable
          transactions={transactions}
          isLoading={loading}
          expandedId={expandedId}
          onToggleExpand={(id) => setExpandedId((prev) => (prev === id ? null : id))}
        />
      </div>
    </div>
  )
}
