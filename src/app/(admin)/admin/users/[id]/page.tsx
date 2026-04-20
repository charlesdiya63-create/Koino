import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Wallet, Receipt, Mail } from 'lucide-react'
import { createAdminClient } from '@/lib/supabase/admin'
import { Badge } from '@/components/ui/Badge'
import { formatCrypto, formatRelativeTime } from '@/lib/utils'
import UserActionButtons from './UserActionButtons'
import AdjustBalanceButton from './AdjustBalanceButton'
import AdjustAnyBalanceButton from './AdjustAnyBalanceButton'
import type { SupportedAsset, KYCStatus, TransactionStatus, TransactionType } from '@/types'

export const dynamic = 'force-dynamic'

interface PageProps {
  params: Promise<{ id: string }>
}

const TX_TYPE_LABELS: Record<string, string> = {
  buy: 'Buy', sell: 'Sell', swap: 'Swap', send: 'Send',
  receive: 'Receive', deposit: 'Deposit', withdrawal: 'Withdrawal',
  interest: 'Interest', bill_payment: 'Bill', card_debit: 'Card',
}

function statusVariant(s: TransactionStatus): 'success' | 'error' | 'warning' | 'neutral' {
  if (s === 'completed') return 'success'
  if (s === 'failed' || s === 'cancelled') return 'error'
  if (s === 'pending') return 'warning'
  return 'neutral'
}

function kycVariant(s: KYCStatus): 'success' | 'error' | 'warning' | 'neutral' {
  if (s === 'approved') return 'success'
  if (s === 'rejected') return 'error'
  if (s === 'submitted') return 'warning'
  return 'neutral'
}

export default async function UserDetailPage({ params }: PageProps) {
  const { id } = await params
  const supabase = createAdminClient()

  const [
    { data: profile },
    { data: wallets },
    { data: transactions },
    { data: kycSubmissions },
    authUserResp,
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', id).single(),
    supabase.from('wallets').select('*').eq('user_id', id).order('asset'),
    supabase
      .from('transactions')
      .select('*')
      .eq('user_id', id)
      .order('created_at', { ascending: false })
      .limit(50),
    supabase
      .from('kyc_submissions')
      .select('*')
      .eq('user_id', id)
      .order('submitted_at', { ascending: false }),
    supabase.auth.admin.getUserById(id),
  ])

  const email = authUserResp?.data?.user?.email ?? null

  if (!profile) notFound()

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
      {/* Back nav */}
      <Link href="/admin/users" style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)',
        textDecoration: 'none', width: 'fit-content',
      }}>
        <ArrowLeft size={14} /> Back to users
      </Link>

      {/* Profile header */}
      <div style={{
        backgroundColor: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-lg)',
        padding: '24px 28px',
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--color-text-primary)', margin: '0 0 6px' }}>
              {profile.display_name ?? profile.username ?? 'Unknown user'}
            </h1>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginBottom: 16 }}>
              {email && (
                <p style={{
                  color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)',
                  margin: 0, display: 'inline-flex', alignItems: 'center', gap: 6,
                  fontFamily: 'var(--font-mono)',
                }}>
                  <Mail size={13} />
                  {email}
                </p>
              )}
              {profile.username && (
                <p style={{ color: 'var(--color-text-tertiary)', fontSize: 'var(--text-xs)', margin: 0 }}>
                  @{profile.username}
                </p>
              )}
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Badge variant={kycVariant(profile.kyc_status)}>
                KYC: {profile.kyc_status}
              </Badge>
              <Badge variant={profile.is_active ? 'success' : 'error'}>
                {profile.is_active ? 'Active' : 'Frozen'}
              </Badge>
              <Badge variant="neutral">
                {profile.role}
              </Badge>
            </div>
          </div>

          {/* Action buttons — client component */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'flex-end' }}>
            <AdjustAnyBalanceButton
              userId={id}
              wallets={(wallets ?? []).map((w) => ({ asset: w.asset, balance: w.balance }))}
            />
            <UserActionButtons
              userId={id}
              isActive={profile.is_active}
              kycStatus={profile.kyc_status}
            />
          </div>
        </div>

        {/* Profile fields */}
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
          gap: 16, marginTop: 24,
          paddingTop: 24, borderTop: '1px solid var(--color-border)',
        }}>
          {[
            { label: 'Email',       value: email ?? '—' },
            { label: 'User ID',     value: profile.id },
            { label: 'Phone',       value: profile.phone ?? '—' },
            { label: 'Registered',  value: new Date(profile.created_at).toLocaleString() },
            { label: 'Last updated', value: new Date(profile.updated_at).toLocaleString() },
            { label: 'KYC rejection reason', value: profile.kyc_rejection_reason ?? '—' },
          ].map(({ label, value }) => (
            <div key={label}>
              <div style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-text-tertiary)', marginBottom: 4 }}>
                {label}
              </div>
              <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)', wordBreak: 'break-all' }}>
                {value}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Wallet balances */}
      <section>
        <SectionHeader icon={<Wallet size={16} />} title="Wallet balances" />
        <div style={{
          backgroundColor: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-lg)',
          overflow: 'hidden',
        }}>
          {!wallets || wallets.length === 0 ? (
            <div style={{ padding: '24px', color: 'var(--color-text-tertiary)', fontSize: 'var(--text-sm)' }}>
              No wallets initialised
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  {['Asset', 'Balance', 'Locked', 'Deposit address', ''].map((h) => (
                    <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--color-text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '1px solid var(--color-border)' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {wallets.map((w) => (
                  <tr key={w.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '12px 16px', fontWeight: 600, fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)' }}>{w.asset}</td>
                    <td style={{ padding: '12px 16px', fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'var(--color-text-primary)' }}>
                      {formatCrypto(parseFloat(w.balance), w.asset as SupportedAsset)}
                    </td>
                    <td style={{ padding: '12px 16px', fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'var(--color-text-secondary)' }}>
                      {formatCrypto(parseFloat(w.locked_balance), w.asset as SupportedAsset)}
                    </td>
                    <td style={{ padding: '12px 16px', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-text-tertiary)', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {w.deposit_address ?? '—'}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                      <AdjustBalanceButton
                        userId={id}
                        asset={w.asset}
                        currentBalance={w.balance}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Transaction history */}
      <section>
        <SectionHeader icon={<Receipt size={16} />} title={`Transaction history (last ${transactions?.length ?? 0})`} />
        <div style={{
          backgroundColor: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-lg)',
          overflow: 'hidden',
        }}>
          {!transactions || transactions.length === 0 ? (
            <div style={{ padding: '24px', color: 'var(--color-text-tertiary)', fontSize: 'var(--text-sm)' }}>
              No transactions
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 700 }}>
                <thead>
                  <tr>
                    {['ID', 'Type', 'Status', 'From', 'To', 'Date'].map((h) => (
                      <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--color-text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '1px solid var(--color-border)', whiteSpace: 'nowrap' }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => (
                    <tr key={tx.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                      <td style={{ padding: '11px 16px', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-text-tertiary)' }}>
                        {tx.id.slice(0, 8)}…
                      </td>
                      <td style={{ padding: '11px 16px' }}>
                        <Badge variant="info">
                          {TX_TYPE_LABELS[tx.type as TransactionType] ?? tx.type}
                        </Badge>
                      </td>
                      <td style={{ padding: '11px 16px' }}>
                        <Badge variant={statusVariant(tx.status as TransactionStatus)}>
                          {tx.status}
                        </Badge>
                      </td>
                      <td style={{ padding: '11px 16px', fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--color-text-secondary)' }}>
                        {tx.from_amount ? `${parseFloat(tx.from_amount).toFixed(6)} ${tx.from_asset}` : '—'}
                      </td>
                      <td style={{ padding: '11px 16px', fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--color-text-secondary)' }}>
                        {tx.to_amount ? `${parseFloat(tx.to_amount).toFixed(6)} ${tx.to_asset}` : '—'}
                      </td>
                      <td style={{ padding: '11px 16px', fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', whiteSpace: 'nowrap' }}>
                        {formatRelativeTime(tx.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* KYC submission history */}
      {kycSubmissions && kycSubmissions.length > 0 && (
        <section>
          <SectionHeader icon={null} title="KYC submission history" />
          <div style={{
            backgroundColor: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-lg)',
            overflow: 'hidden',
          }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  {['Submitted', 'ID type', 'Status', 'Reviewed at', 'Reason'].map((h) => (
                    <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--color-text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '1px solid var(--color-border)' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {kycSubmissions.map((sub) => (
                  <tr key={sub.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '11px 16px', fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', whiteSpace: 'nowrap' }}>
                      {new Date(sub.submitted_at).toLocaleString()}
                    </td>
                    <td style={{ padding: '11px 16px', fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)' }}>
                      {sub.id_type?.replace('_', ' ') ?? '—'}
                    </td>
                    <td style={{ padding: '11px 16px' }}>
                      <Badge variant={kycVariant(sub.status as KYCStatus)}>
                        {sub.status}
                      </Badge>
                    </td>
                    <td style={{ padding: '11px 16px', fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', whiteSpace: 'nowrap' }}>
                      {sub.reviewed_at ? new Date(sub.reviewed_at).toLocaleString() : '—'}
                    </td>
                    <td style={{ padding: '11px 16px', fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', maxWidth: 260 }}>
                      {sub.rejection_reason ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}

function SectionHeader({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
      {icon && <span style={{ color: 'var(--color-text-tertiary)' }}>{icon}</span>}
      <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--color-text-primary)', margin: 0 }}>
        {title}
      </h2>
    </div>
  )
}
