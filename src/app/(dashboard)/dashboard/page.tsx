'use client'

import Link from 'next/link'
import { History } from 'lucide-react'
import { useWallets } from '@/hooks/useWallet'
import { useTransactions } from '@/hooks/useTransactions'
import { useAllRates } from '@/hooks/useExchangeRate'
import { useCurrency } from '@/lib/currency'
import BalanceCard from '@/components/features/wallet/BalanceCard'
import KYCProgressCard from '@/components/features/wallet/KYCProgressCard'
import QuickActions from '@/components/features/wallet/QuickActions'
import PromoBanner from '@/components/features/wallet/PromoBanner'
import MarketList from '@/components/features/wallet/MarketList'
import TransactionList from '@/components/features/wallet/TransactionList'

export default function DashboardPage() {
  const { currency } = useCurrency()
  const { data: wallets = [], isLoading: walletsLoading } = useWallets()
  const { data: transactions = [], isLoading: txLoading } = useTransactions(5)
  const { data: rates = {} } = useAllRates(currency)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      {/* ── Top row: Balance + KYC card (2-col on desktop) ─────────── */}
      <section
        style={{
          display: 'grid',
          gap: 24,
          gridTemplateColumns: '1fr',
        }}
        className="dashboard-top"
      >
        <div style={{
          backgroundColor: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-lg)',
          padding: '28px 24px',
          display: 'flex', flexDirection: 'column', gap: 24,
        }}>
          <BalanceCard wallets={wallets} rates={rates} isLoading={walletsLoading} />
          <QuickActions />
        </div>

        <KYCProgressCard />
      </section>

      {/* ── Promo banner ─────────────────────────────────────────────── */}
      <PromoBanner />

      {/* ── Assets + Recent activity ────────────────────────────────── */}
      <section style={{
        display: 'grid',
        gap: 28,
        gridTemplateColumns: '1fr',
      }}
      className="dashboard-bottom"
      >
        <div>
          <SectionHeader
            title="Assets"
            action={<Link href="/assets" style={actionLinkStyle}>See all</Link>}
          />
          <MarketList rates={rates} isLoading={walletsLoading} />
        </div>

        <div>
          <SectionHeader
            title="Recent activity"
            action={
              <Link href="/transactions" style={actionLinkStyle}>
                <History size={12} style={{ marginRight: 4 }} />
                See all
              </Link>
            }
          />
          <TransactionList transactions={transactions} isLoading={txLoading} />
        </div>
      </section>

      <style jsx>{`
        @media (min-width: 1024px) {
          :global(.dashboard-top) {
            grid-template-columns: 1.6fr 1fr !important;
            align-items: start;
          }
          :global(.dashboard-bottom) {
            grid-template-columns: 1.6fr 1fr !important;
          }
        }
      `}</style>
    </div>
  )
}

function SectionHeader({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      marginBottom: 12,
    }}>
      <h2 style={{
        fontSize: 'var(--text-lg)',
        fontWeight: 700,
        color: 'var(--color-text-primary)',
        margin: 0,
      }}>
        {title}
      </h2>
      {action}
    </div>
  )
}

const actionLinkStyle: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center',
  fontSize: 'var(--text-xs)',
  color: 'var(--color-primary)',
  textDecoration: 'none',
  fontWeight: 600,
}
