import { createAdminClient } from '@/lib/supabase/admin'
import { Users, ShieldCheck, ArrowLeftRight, TrendingUp } from 'lucide-react'
import RefreshRatesButton from './RefreshRatesButton'

// Force dynamic rendering — stats must be fresh on every request
export const dynamic = 'force-dynamic'

async function fetchStats() {
  const supabase = createAdminClient()

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayISO = today.toISOString()

  const [
    { count: totalUsers },
    { count: pendingKyc },
    { count: todayTxCount },
    { data: todayVolData },
  ] = await Promise.all([
    supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'user'),
    supabase.from('kyc_submissions').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('transactions').select('*', { count: 'exact', head: true }).gte('created_at', todayISO),
    supabase
      .from('transactions')
      .select('from_amount, from_asset')
      .eq('status', 'completed')
      .gte('created_at', todayISO),
  ])

  // Rough USDT volume — sum from_amount where asset is USDT, or count non-USDT as 0
  // (a proper impl would use exchange rates; this is the admin quick view)
  const todayVolume =
    todayVolData?.reduce((sum, tx) => {
      if (tx.from_asset === 'USDT') return sum + parseFloat(tx.from_amount ?? '0')
      return sum
    }, 0) ?? 0

  return {
    totalUsers: totalUsers ?? 0,
    pendingKyc: pendingKyc ?? 0,
    todayTxCount: todayTxCount ?? 0,
    todayVolume,
  }
}

export default async function AdminOverviewPage() {
  const stats = await fetchStats()

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', marginBottom: 32 }}>
        <div>
          <h1 style={{
            fontSize: 'var(--text-2xl)', fontWeight: 800,
            color: 'var(--color-text-primary)', margin: '0 0 6px',
          }}>
            Overview
          </h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', margin: 0 }}>
            Platform snapshot — updated on page load
          </p>
        </div>
        <RefreshRatesButton />
      </div>

      {/* Stat cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
        gap: 20,
        marginBottom: 40,
      }}>
        <StatCard
          icon={<Users size={20} />}
          label="Total users"
          value={stats.totalUsers.toLocaleString()}
          color="#4F63F5"
          bg="rgba(79,99,245,0.1)"
        />
        <StatCard
          icon={<ShieldCheck size={20} />}
          label="Pending KYC"
          value={stats.pendingKyc.toLocaleString()}
          color={stats.pendingKyc > 0 ? '#D97706' : '#059669'}
          bg={stats.pendingKyc > 0 ? 'rgba(217,119,6,0.1)' : 'rgba(5,150,105,0.1)'}
          action={{ href: '/admin/kyc', label: 'Review →' }}
        />
        <StatCard
          icon={<ArrowLeftRight size={20} />}
          label="Transactions today"
          value={stats.todayTxCount.toLocaleString()}
          color="var(--color-primary)"
          bg="var(--color-primary-light)"
          action={{ href: '/admin/transactions', label: 'View all →' }}
        />
        <StatCard
          icon={<TrendingUp size={20} />}
          label="USDT volume today"
          value={`$${stats.todayVolume.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          color="#7C3AED"
          bg="rgba(124,58,237,0.1)"
        />
      </div>

      {/* Quick-link grid */}
      <div style={{ marginBottom: 12 }}>
        <p style={{
          fontSize: 'var(--text-xs)', fontWeight: 700,
          color: 'var(--color-text-tertiary)',
          textTransform: 'uppercase', letterSpacing: '0.06em',
          margin: '0 0 16px',
        }}>
          Quick links
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12 }}>
          {[
            { href: '/admin/kyc',          label: 'KYC Queue',    sub: `${stats.pendingKyc} pending` },
            { href: '/admin/users',        label: 'Users',        sub: `${stats.totalUsers} total` },
            { href: '/admin/transactions', label: 'Transactions', sub: 'Monitor activity' },
            { href: '/admin/settings',     label: 'Settings',     sub: 'Fees & config' },
          ].map(({ href, label, sub }) => (
            <a
              key={href}
              href={href}
              style={{
                display: 'block', padding: '16px 18px',
                backgroundColor: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-lg)',
                textDecoration: 'none',
              }}
            >
              <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)', marginBottom: 4 }}>
                {label}
              </div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)' }}>
                {sub}
              </div>
            </a>
          ))}
        </div>
      </div>
    </div>
  )
}

interface StatCardProps {
  icon: React.ReactNode
  label: string
  value: string
  color: string
  bg: string
  action?: { href: string; label: string }
}

function StatCard({ icon, label, value, color, bg, action }: StatCardProps) {
  return (
    <div style={{
      backgroundColor: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: 'var(--radius-lg)',
      padding: '20px 22px',
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
        <div style={{
          width: 40, height: 40, borderRadius: 'var(--radius-md)',
          backgroundColor: bg, color,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          {icon}
        </div>
        {action && (
          <a href={action.href} style={{
            fontSize: 'var(--text-xs)', color: 'var(--color-primary)',
            fontWeight: 600, textDecoration: 'none',
          }}>
            {action.label}
          </a>
        )}
      </div>
      <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--color-text-primary)', marginBottom: 4, fontFamily: 'var(--font-mono)' }}>
        {value}
      </div>
      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', fontWeight: 500 }}>
        {label}
      </div>
    </div>
  )
}
