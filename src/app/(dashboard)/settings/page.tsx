'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  Check, Mail, ShieldCheck, ShieldAlert,
  LogOut, KeyRound, CheckCircle2, XCircle, Loader2, AlertCircle, Clock,
} from 'lucide-react'
import { useCurrency, CURRENCY_OPTIONS, type DisplayCurrency } from '@/lib/currency'
import { useUser } from '@/hooks/useUser'
import { createClient } from '@/lib/supabase/client'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Skeleton } from '@/components/ui/Skeleton'
import { Badge } from '@/components/ui/Badge'
import type { KYCStatus } from '@/types'

type AvailabilityState = 'idle' | 'checking' | 'available' | 'taken' | 'unchanged'

export default function SettingsPage() {
  const router = useRouter()
  const { currency, setCurrency } = useCurrency()
  const { data: profile, isLoading, refetch } = useUser()

  // ── Account details state ───────────────────────────────────────
  const [email, setEmail]               = useState<string | null>(null)
  const [displayName, setDisplayName]   = useState('')
  const [username, setUsername]         = useState('')
  const [phone, setPhone]               = useState('')
  const [availability, setAvailability] = useState<AvailabilityState>('idle')
  const [saving, setSaving]             = useState(false)
  const [saveError, setSaveError]       = useState('')
  const [saved, setSaved]               = useState(false)
  const debounceRef                     = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Password reset state
  const [resetSending, setResetSending] = useState(false)
  const [resetSent, setResetSent]       = useState(false)

  // Load profile + email on mount
  useEffect(() => {
    (async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      setEmail(user?.email ?? null)
    })()
  }, [])

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.display_name ?? '')
      setUsername(profile.username ?? '')
      setPhone(profile.phone ?? '')
    }
  }, [profile])

  // Username availability check
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)

    const value = username.trim()
    if (!value || value.length < 3) { setAvailability('idle'); return }
    if (!/^[a-zA-Z0-9_]+$/.test(value)) { setAvailability('idle'); return }

    // Unchanged from current — no need to check
    if (profile?.username && value.toLowerCase() === profile.username.toLowerCase()) {
      setAvailability('unchanged')
      return
    }

    setAvailability('checking')
    debounceRef.current = setTimeout(async () => {
      const supabase = createClient()
      const { data } = await supabase
        .from('profiles')
        .select('id').ilike('username', value).maybeSingle()
      setAvailability(data ? 'taken' : 'available')
    }, 350)

    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [username, profile?.username])

  const usernameIcon = () => {
    switch (availability) {
      case 'checking':  return <Loader2 size={15} style={{ color: 'var(--color-text-secondary)', animation: 'spin 1s linear infinite' }} />
      case 'available': return <CheckCircle2 size={15} style={{ color: 'var(--color-success)' }} />
      case 'taken':     return <XCircle size={15} style={{ color: 'var(--color-error)' }} />
      default:          return null
    }
  }

  // Detect changes vs saved profile
  const isDirty =
    !!profile && (
      displayName.trim() !== (profile.display_name ?? '') ||
      username.trim()    !== (profile.username ?? '') ||
      phone.trim()       !== (profile.phone ?? '')
    )

  async function saveAccount() {
    if (!profile) return
    setSaveError('')
    setSaved(false)

    // Basic validation
    const trimmedUsername = username.trim()
    if (trimmedUsername && (trimmedUsername.length < 3 || !/^[a-zA-Z0-9_]+$/.test(trimmedUsername))) {
      setSaveError('Username must be 3–30 characters, letters/numbers/underscores only.')
      return
    }
    if (trimmedUsername && availability === 'taken') {
      setSaveError('That username is already taken.')
      return
    }
    if (availability === 'checking') {
      setSaveError('Still checking username availability — try again in a moment.')
      return
    }

    setSaving(true)
    try {
      const supabase = createClient()
      const { error } = await supabase
        .from('profiles')
        .update({
          display_name: displayName.trim() || null,
          username:     trimmedUsername || null,
          phone:        phone.trim() || null,
          updated_at:   new Date().toISOString(),
        })
        .eq('id', profile.id)

      if (error) throw error

      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
      refetch()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Save failed'
      setSaveError(
        msg.includes('unique') || msg.includes('duplicate')
          ? 'That username or phone is already in use.'
          : msg
      )
    } finally {
      setSaving(false)
    }
  }

  async function sendPasswordReset() {
    if (!email) return
    setResetSending(true)
    try {
      const supabase = createClient()
      await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/reset-password`,
      })
      setResetSent(true)
      setTimeout(() => setResetSent(false), 6000)
    } finally {
      setResetSending(false)
    }
  }

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
  }

  const kycVariant: Record<KYCStatus, 'success' | 'warning' | 'error' | 'neutral'> = {
    approved:  'success',
    submitted: 'warning',
    pending:   'neutral',
    rejected:  'error',
  }

  return (
    <div style={{ maxWidth: 720, margin: '0 auto' }}>
      <header style={{ marginBottom: 28 }}>
        <h1 style={{
          fontSize: 'var(--text-2xl)', fontWeight: 700,
          color: 'var(--color-text-primary)', margin: 0,
        }}>
          Settings
        </h1>
        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', margin: '6px 0 0' }}>
          Manage your account, security, and preferences.
        </p>
      </header>

      {/* ── Account details ────────────────────────────────────── */}
      <Section title="Account" description="Your personal identity on Koino.">
        <Card>
          {/* Avatar row — just initials for now */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
            <div style={{
              width: 64, height: 64, borderRadius: '50%',
              backgroundColor: 'var(--color-primary-light)',
              color: 'var(--color-primary)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: 800, fontSize: 24, flexShrink: 0,
            }}>
              {(displayName || username || email || '?').slice(0, 1).toUpperCase()}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 'var(--text-lg)', color: 'var(--color-text-primary)' }}>
                {displayName || username || 'Your name'}
              </div>
              {username && (
                <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)' }}>
                  @{username}
                </div>
              )}
            </div>
          </div>

          {isLoading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[1, 2, 3, 4].map((i) => <Skeleton key={i} style={{ height: 56 }} />)}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <Input
                label="Display name"
                placeholder="Your name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={100}
              />

              {/* Username with availability indicator */}
              <div style={{ position: 'relative' }}>
                <Input
                  label="Username"
                  placeholder="your_username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  maxLength={30}
                  helperText={
                    availability === 'available' ? 'Available ✓'
                    : availability === 'unchanged' ? 'Your current username'
                    : '3–30 characters. Letters, numbers, underscores.'
                  }
                  error={availability === 'taken' ? 'That username is already taken' : undefined}
                />
                {username.trim().length >= 3 && (
                  <div style={{
                    position: 'absolute', right: 14, top: 42,
                    display: 'flex', alignItems: 'center',
                  }}>
                    {usernameIcon()}
                  </div>
                )}
              </div>

              <Input
                label="Phone number"
                placeholder="+234 801 234 5678"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                maxLength={20}
              />

              {/* Email — read-only */}
              <div>
                <label style={{
                  display: 'block',
                  fontSize: 'var(--text-xs)', fontWeight: 600,
                  color: 'var(--color-text-secondary)',
                  marginBottom: 6,
                }}>
                  Email
                </label>
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  padding: '10px 14px',
                  backgroundColor: 'var(--color-surface-elevated)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-md)',
                  color: 'var(--color-text-secondary)',
                  fontSize: 'var(--text-sm)',
                }}>
                  <Mail size={14} style={{ color: 'var(--color-text-tertiary)', flexShrink: 0 }} />
                  <span style={{ flex: 1, fontFamily: 'var(--font-mono)' }}>{email ?? '—'}</span>
                  <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)' }}>
                    Contact support to change
                  </span>
                </div>
              </div>

              {saveError && (
                <p style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  fontSize: 'var(--text-sm)', color: 'var(--color-error)', margin: 0,
                  padding: '10px 12px',
                  backgroundColor: 'rgba(239,68,68,0.08)',
                  border: '1px solid rgba(239,68,68,0.2)',
                  borderRadius: 'var(--radius-md)',
                }}>
                  <AlertCircle size={14} /> {saveError}
                </p>
              )}

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4 }}>
                <Button
                  size="sm"
                  variant={isDirty ? 'primary' : 'secondary'}
                  disabled={!isDirty || saving}
                  loading={saving}
                  onClick={saveAccount}
                >
                  <Check size={13} />
                  Save changes
                </Button>
                {saved && (
                  <span style={{
                    display: 'flex', alignItems: 'center', gap: 4,
                    fontSize: 'var(--text-xs)', color: 'var(--color-success)', fontWeight: 600,
                  }}>
                    <CheckCircle2 size={13} /> Saved
                  </span>
                )}
              </div>
            </div>
          )}
        </Card>
      </Section>

      {/* ── Verification (KYC) ─────────────────────────────────── */}
      <Section title="Verification" description="Your identity verification status.">
        <Card>
          {isLoading || !profile ? (
            <Skeleton style={{ height: 48 }} />
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{
                width: 44, height: 44, borderRadius: '50%',
                backgroundColor: profile.kyc_status === 'approved' ? 'rgba(16,185,129,0.12)' : 'rgba(245,158,11,0.12)',
                color: profile.kyc_status === 'approved' ? 'var(--color-success)' : '#D97706',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}>
                {profile.kyc_status === 'approved'
                  ? <ShieldCheck size={20} />
                  : <ShieldAlert size={20} />}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)' }}>
                    KYC status
                  </span>
                  <Badge variant={kycVariant[profile.kyc_status]}>
                    {profile.kyc_status}
                  </Badge>
                </div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', marginTop: 4 }}>
                  {profile.kyc_status === 'approved' && 'Your identity has been verified. You can use all features.'}
                  {profile.kyc_status === 'submitted' && 'Your documents are under review. You\'ll be notified within 24 hours.'}
                  {profile.kyc_status === 'pending' && 'Complete your identity verification to unlock trading.'}
                  {profile.kyc_status === 'rejected' && (profile.kyc_rejection_reason ?? 'Your submission was rejected. Please resubmit.')}
                </div>
              </div>
              {profile.kyc_status === 'pending' || profile.kyc_status === 'rejected' ? (
                <Button size="sm" variant="secondary" onClick={() => router.push('/kyc')}>
                  Start verification
                </Button>
              ) : null}
            </div>
          )}
        </Card>
      </Section>

      {/* ── Security ───────────────────────────────────────────── */}
      <Section title="Security" description="Keep your account safe.">
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{
              width: 44, height: 44, borderRadius: '50%',
              backgroundColor: 'var(--color-primary-light)',
              color: 'var(--color-primary)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0,
            }}>
              <KeyRound size={18} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)' }}>
                Password
              </div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', marginTop: 2 }}>
                We&apos;ll send you a link to reset your password.
              </div>
              {resetSent && (
                <p style={{
                  display: 'inline-flex', alignItems: 'center', gap: 4,
                  fontSize: 'var(--text-xs)', color: 'var(--color-success)',
                  margin: '6px 0 0', fontWeight: 600,
                }}>
                  <CheckCircle2 size={12} /> Reset link sent — check your inbox
                </p>
              )}
            </div>
            <Button
              size="sm"
              variant="secondary"
              onClick={sendPasswordReset}
              loading={resetSending}
              disabled={!email || resetSending || resetSent}
            >
              Reset password
            </Button>
          </div>
        </Card>
      </Section>

      {/* ── Preferences ────────────────────────────────────────── */}
      <Section title="Preferences" description="Your personal display settings.">
        <Card>
          <SettingRow
            label="Display currency"
            hint="Balances, prices, and portfolio totals are shown in this currency."
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {CURRENCY_OPTIONS.map((opt) => (
                <CurrencyOption
                  key={opt.value}
                  selected={currency === opt.value}
                  onSelect={() => setCurrency(opt.value)}
                  {...opt}
                />
              ))}
            </div>
          </SettingRow>
        </Card>
      </Section>

      {/* ── Account info / Sign out ────────────────────────────── */}
      <Section title="Account info">
        <Card>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <InfoRow
              label="Member since"
              value={profile ? new Date(profile.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '—'}
              icon={<Clock size={13} />}
            />
            <InfoRow
              label="User ID"
              value={profile?.id ?? '—'}
              mono
            />
          </div>
          <div style={{ marginTop: 18, paddingTop: 18, borderTop: '1px solid var(--color-border)' }}>
            <Button variant="destructive" size="sm" onClick={handleSignOut}>
              <LogOut size={14} />
              Sign out
            </Button>
          </div>
        </Card>
      </Section>
    </div>
  )
}

// ── Building blocks ────────────────────────────────────────────────

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 28 }}>
      <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--color-text-primary)', margin: '0 0 4px' }}>
        {title}
      </h2>
      {description && (
        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', margin: '0 0 14px' }}>
          {description}
        </p>
      )}
      {children}
    </div>
  )
}

function SettingRow({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)', marginBottom: 4 }}>
        {label}
      </div>
      {hint && (
        <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', margin: '0 0 12px', lineHeight: 1.5 }}>
          {hint}
        </p>
      )}
      {children}
    </div>
  )
}

function InfoRow({ label, value, icon, mono }: { label: string; value: string; icon?: React.ReactNode; mono?: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, fontSize: 'var(--text-sm)' }}>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--color-text-secondary)' }}>
        {icon}
        {label}
      </span>
      <span style={{
        color: 'var(--color-text-primary)',
        fontFamily: mono ? 'var(--font-mono)' : undefined,
        fontSize: mono ? 12 : undefined,
        textAlign: 'right',
        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        maxWidth: 300,
      }}>
        {value}
      </span>
    </div>
  )
}

function CurrencyOption({
  value, label, symbol, flag, selected, onSelect,
}: {
  value: DisplayCurrency
  label: string
  symbol: string
  flag: string
  selected: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      style={{
        display: 'flex', alignItems: 'center', gap: 12,
        width: '100%', padding: '14px 16px',
        backgroundColor: selected ? 'var(--color-primary-light)' : 'var(--color-surface-elevated)',
        border: `1.5px solid ${selected ? 'var(--color-primary)' : 'var(--color-border)'}`,
        borderRadius: 'var(--radius-md)',
        cursor: 'pointer',
        textAlign: 'left',
        transition: 'all var(--transition-fast)',
      }}
    >
      <span style={{ fontSize: 22, lineHeight: 1, flexShrink: 0 }}>{flag}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, color: 'var(--color-text-primary)', fontSize: 'var(--text-sm)' }}>
          {label}
        </div>
        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', marginTop: 2 }}>
          {value} · {symbol}
        </div>
      </div>
      {selected && (
        <div style={{
          width: 24, height: 24, borderRadius: '50%',
          backgroundColor: 'var(--color-primary)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: '#fff', flexShrink: 0,
        }}>
          <Check size={14} strokeWidth={3} />
        </div>
      )}
    </button>
  )
}
