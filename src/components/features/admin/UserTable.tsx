'use client'

import Link from 'next/link'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import type { Profile, KYCStatus } from '@/types'

export type UserRow = Pick<
  Profile,
  'id' | 'username' | 'display_name' | 'role' | 'kyc_status' | 'is_active' | 'created_at'
> & { email?: string }

function kycBadge(status: KYCStatus) {
  const map: Record<KYCStatus, { variant: 'success' | 'warning' | 'error' | 'neutral'; label: string }> = {
    approved:  { variant: 'success', label: 'Approved' },
    submitted: { variant: 'warning', label: 'Submitted' },
    pending:   { variant: 'neutral', label: 'Pending' },
    rejected:  { variant: 'error',   label: 'Rejected' },
  }
  const s = map[status] ?? map.pending
  return <Badge variant={s.variant}>{s.label}</Badge>
}

interface UserTableProps {
  users: UserRow[]
  isLoading?: boolean
}

export default function UserTable({ users, isLoading }: UserTableProps) {
  if (isLoading) {
    return (
      <div>
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} style={{ display: 'flex', gap: 16, padding: '14px 0', borderBottom: '1px solid var(--color-border)', alignItems: 'center' }}>
            <Skeleton style={{ width: 140, height: 14 }} />
            <Skeleton style={{ width: 200, height: 14, flex: 1 }} />
            <Skeleton style={{ width: 80, height: 22, borderRadius: 'var(--radius-full)' }} />
            <Skeleton style={{ width: 80, height: 22, borderRadius: 'var(--radius-full)' }} />
            <Skeleton style={{ width: 80, height: 14 }} />
            <Skeleton style={{ width: 60, height: 32, borderRadius: 'var(--radius-md)' }} />
          </div>
        ))}
      </div>
    )
  }

  if (users.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '48px 0', color: 'var(--color-text-tertiary)', fontSize: 'var(--text-sm)' }}>
        No users found
      </div>
    )
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            {['Username', 'Email / ID', 'KYC status', 'Account', 'Registered', ''].map((h) => (
              <th key={h} style={{
                padding: '10px 12px',
                textAlign: 'left',
                fontSize: 'var(--text-xs)',
                fontWeight: 700,
                color: 'var(--color-text-tertiary)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                borderBottom: '1px solid var(--color-border)',
                whiteSpace: 'nowrap',
              }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
              <td style={{ padding: '13px 12px' }}>
                <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)' }}>
                  {user.username ? `@${user.username}` : <span style={{ color: 'var(--color-text-tertiary)' }}>—</span>}
                </div>
                {user.display_name && (
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', marginTop: 2 }}>
                    {user.display_name}
                  </div>
                )}
              </td>
              <td style={{ padding: '13px 12px' }}>
                <span style={{ color: 'var(--color-text-secondary)', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
                  {user.email ?? user.id.slice(0, 16) + '…'}
                </span>
              </td>
              <td style={{ padding: '13px 12px' }}>
                {kycBadge(user.kyc_status)}
              </td>
              <td style={{ padding: '13px 12px' }}>
                <Badge variant={user.is_active ? 'success' : 'error'}>
                  {user.is_active ? 'Active' : 'Frozen'}
                </Badge>
              </td>
              <td style={{ padding: '13px 12px', whiteSpace: 'nowrap' }}>
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)' }}>
                  {new Date(user.created_at).toLocaleDateString()}
                </span>
              </td>
              <td style={{ padding: '13px 12px' }}>
                <Link
                  href={`/admin/users/${user.id}`}
                  style={{
                    fontSize: 'var(--text-xs)', fontWeight: 600,
                    color: 'var(--color-primary)',
                    textDecoration: 'none',
                    padding: '6px 12px',
                    border: '1px solid var(--color-primary)',
                    borderRadius: 'var(--radius-sm)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  View →
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
