'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'
import { useUser } from '@/hooks/useUser'
import TransactionList from '@/components/features/wallet/TransactionList'
import type { Transaction, TransactionType } from '@/types'

const PAGE_SIZE = 20

const FILTERS: { label: string; value: TransactionType | 'all' }[] = [
  { label: 'All',     value: 'all'    },
  { label: 'Buy',     value: 'buy'    },
  { label: 'Sell',    value: 'sell'   },
  { label: 'Swap',    value: 'swap'   },
  { label: 'Sent',    value: 'send'   },
  { label: 'Received',value: 'receive'},
]

function usePagedTransactions(filter: TransactionType | 'all', page: number) {
  const { data: profile } = useUser()

  return useQuery<{ data: Transaction[]; hasMore: boolean }>({
    queryKey: ['transactions-paged', profile?.id, filter, page],
    queryFn: async () => {
      const supabase = createClient()
      let query = supabase
        .from('transactions')
        .select('*')
        .eq('user_id', profile!.id)
        .order('created_at', { ascending: false })
        .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE)

      if (filter !== 'all') {
        query = query.eq('type', filter)
      }

      const { data } = await query
      const rows = (data ?? []) as Transaction[]
      return { data: rows, hasMore: rows.length === PAGE_SIZE + 1 }
    },
    enabled: !!profile?.id,
    staleTime: 30_000,
    select: (result) => ({
      data: result.data.slice(0, PAGE_SIZE),
      hasMore: result.hasMore,
    }),
  })
}

export default function TransactionsPage() {
  const [filter, setFilter] = useState<TransactionType | 'all'>('all')
  const [page, setPage]     = useState(0)
  const [allTxs, setAllTxs] = useState<Transaction[]>([])

  const { data, isLoading, isFetching } = usePagedTransactions(filter, page)

  // Accumulate pages
  const currentData = data?.data ?? []
  const merged = page === 0 ? currentData : [...allTxs, ...currentData]

  const handleFilterChange = (f: TransactionType | 'all') => {
    setFilter(f)
    setPage(0)
    setAllTxs([])
  }

  const handleLoadMore = () => {
    setAllTxs(merged)
    setPage((p) => p + 1)
  }

  return (
    <div>
      <h1 style={{
        fontSize: 'var(--text-2xl)',
        fontWeight: 700,
        color: 'var(--color-text-primary)',
        margin: '0 0 20px',
      }}>
        Transactions
      </h1>

      {/* Filter chips */}
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4, marginBottom: 16 }}>
        {FILTERS.map(({ label, value }) => (
          <button
            key={value}
            type="button"
            onClick={() => handleFilterChange(value)}
            style={{
              flexShrink: 0,
              padding: '6px 14px',
              borderRadius: 'var(--radius-full, 9999px)',
              border: value === filter ? '1.5px solid var(--color-primary)' : '1px solid var(--color-border)',
              backgroundColor: value === filter ? 'rgba(20,184,166,0.1)' : 'var(--color-surface-elevated)',
              color: value === filter ? 'var(--color-primary)' : 'var(--color-text-secondary)',
              cursor: 'pointer',
              fontSize: 'var(--text-sm)',
              fontWeight: value === filter ? 700 : 500,
              transition: 'all 150ms ease',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <TransactionList
        transactions={merged}
        isLoading={isLoading}
        hasMore={data?.hasMore ?? false}
        onLoadMore={handleLoadMore}
      />

      {isFetching && page > 0 && (
        <p style={{ textAlign: 'center', fontSize: 'var(--text-sm)', color: 'var(--color-text-tertiary)', padding: 16 }}>
          Loading more…
        </p>
      )}
    </div>
  )
}
