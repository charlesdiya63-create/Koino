'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Search } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import UserTable, { type UserRow } from '@/components/features/admin/UserTable'
import type { KYCStatus } from '@/types'

const KYC_FILTERS: { label: string; value: KYCStatus | 'all' }[] = [
  { label: 'All', value: 'all' },
  { label: 'Approved', value: 'approved' },
  { label: 'Submitted', value: 'submitted' },
  { label: 'Pending', value: 'pending' },
  { label: 'Rejected', value: 'rejected' },
]

const ACTIVE_FILTERS: { label: string; value: 'all' | 'active' | 'frozen' }[] = [
  { label: 'All', value: 'all' },
  { label: 'Active', value: 'active' },
  { label: 'Frozen', value: 'frozen' },
]

export default function AdminUsersPage() {
  const [users, setUsers]             = useState<UserRow[]>([])
  const [loading, setLoading]         = useState(true)
  const [search, setSearch]           = useState('')
  const [kycFilter, setKycFilter]     = useState<KYCStatus | 'all'>('all')
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'frozen'>('all')
  const searchTimeout                 = useRef<ReturnType<typeof setTimeout> | null>(null)

  const fetchUsers = useCallback(async (query: string) => {
    setLoading(true)
    const supabase = createClient()

    let req = supabase
      .from('profiles')
      .select('id, username, display_name, role, kyc_status, is_active, created_at')
      .eq('role', 'user')
      .order('created_at', { ascending: false })
      .limit(200)

    if (kycFilter !== 'all') req = req.eq('kyc_status', kycFilter)
    if (activeFilter === 'active')  req = req.eq('is_active', true)
    if (activeFilter === 'frozen')  req = req.eq('is_active', false)

    if (query.trim()) {
      req = req.or(`username.ilike.%${query}%,display_name.ilike.%${query}%`)
    }

    const { data, error } = await req
    if (!error) setUsers((data ?? []) as UserRow[])
    setLoading(false)
  }, [kycFilter, activeFilter])

  // Debounce search
  useEffect(() => {
    if (searchTimeout.current) clearTimeout(searchTimeout.current)
    searchTimeout.current = setTimeout(() => fetchUsers(search), 350)
    return () => { if (searchTimeout.current) clearTimeout(searchTimeout.current) }
  }, [search, fetchUsers])

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--color-text-primary)', margin: '0 0 6px' }}>
          Users
        </h1>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', margin: 0 }}>
          Search and manage platform users
        </p>
      </div>

      {/* Search + filters */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
        {/* Search input */}
        <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: 360 }}>
          <Search size={15} style={{
            position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
            color: 'var(--color-text-tertiary)',
          }} />
          <input
            type="text"
            placeholder="Search by username or name…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%', boxSizing: 'border-box',
              paddingLeft: 36, paddingRight: 12, height: 40,
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              fontSize: 'var(--text-sm)',
              color: 'var(--color-text-primary)',
              outline: 'none',
            }}
          />
        </div>

        {/* KYC filter chips */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {KYC_FILTERS.map(({ label, value }) => (
            <button key={value} onClick={() => setKycFilter(value)}
              style={{
                padding: '6px 14px', borderRadius: 'var(--radius-full)',
                border: '1px solid',
                borderColor: kycFilter === value ? 'var(--color-primary)' : 'var(--color-border)',
                backgroundColor: kycFilter === value ? 'var(--color-primary-light)' : 'transparent',
                color: kycFilter === value ? 'var(--color-primary)' : 'var(--color-text-secondary)',
                fontSize: 'var(--text-xs)', fontWeight: 600, cursor: 'pointer',
              }}>
              {label}
            </button>
          ))}
        </div>

        {/* Active/frozen filter chips */}
        <div style={{ display: 'flex', gap: 6 }}>
          {ACTIVE_FILTERS.map(({ label, value }) => (
            <button key={value} onClick={() => setActiveFilter(value)}
              style={{
                padding: '6px 14px', borderRadius: 'var(--radius-full)',
                border: '1px solid',
                borderColor: activeFilter === value ? 'var(--color-primary)' : 'var(--color-border)',
                backgroundColor: activeFilter === value ? 'var(--color-primary-light)' : 'transparent',
                color: activeFilter === value ? 'var(--color-primary)' : 'var(--color-text-secondary)',
                fontSize: 'var(--text-xs)', fontWeight: 600, cursor: 'pointer',
              }}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div style={{
        backgroundColor: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden',
        padding: '0 4px',
      }}>
        <UserTable users={users} isLoading={loading} />
      </div>
    </div>
  )
}
