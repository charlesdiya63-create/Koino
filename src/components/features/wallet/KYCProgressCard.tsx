'use client'

import Link from 'next/link'
import { ArrowRight, Check } from 'lucide-react'
import { useUser } from '@/hooks/useUser'
import type { KYCStatus } from '@/types'

/** Level definitions — each unlocks higher limits */
const LEVELS = [
  { n: 1, label: 'Level 1', desc: 'Basic profile'   },
  { n: 2, label: 'Level 2', desc: 'ID verification' },
  { n: 3, label: 'Level 3', desc: 'Address proof'   },
]

function levelFromKyc(status: KYCStatus | undefined, hasUsername: boolean): number {
  if (!status) return 0
  if (status === 'approved' && hasUsername) return 3
  if (status === 'approved') return 2
  if (status === 'submitted') return 2
  return 1
}

export default function KYCProgressCard() {
  const { data: profile } = useUser()

  const currentLevel = levelFromKyc(profile?.kyc_status, !!profile?.username)
  const nextAction = currentLevel < 3
    ? (profile?.kyc_status === 'pending' || !profile?.kyc_status
        ? { label: 'Verify your identity', href: '/kyc' }
        : profile?.kyc_status === 'submitted'
        ? { label: 'Verification in review', href: '/kyc/pending' }
        : profile?.kyc_status === 'rejected'
        ? { label: 'Resubmit verification', href: '/kyc/rejected' }
        : !profile?.username
        ? { label: 'Pick your @username', href: '/kyc/username' }
        : null)
    : null

  // Don't render if fully verified
  if (currentLevel >= 3) return null

  return (
    <div style={{
      background: 'linear-gradient(135deg, #4F63F5 0%, #6B5DF5 100%)',
      borderRadius: 'var(--radius-lg)',
      padding: '20px',
      color: '#fff',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Decorative bg dots */}
      <div style={{
        position: 'absolute', top: -30, right: -30,
        width: 140, height: 140, borderRadius: '50%',
        background: 'rgba(255,255,255,0.06)',
      }} />

      {/* Level pills */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18, position: 'relative' }}>
        {LEVELS.map(({ n, label }, i) => {
          const isDone    = n <= currentLevel
          const isCurrent = n === currentLevel + 1
          return (
            <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{
                width: 24, height: 24, borderRadius: '50%',
                backgroundColor: isDone ? '#fff' : isCurrent ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.25)',
                color: isDone || isCurrent ? '#4F63F5' : '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 11, fontWeight: 700,
                flexShrink: 0,
              }}>
                {isDone ? <Check size={12} strokeWidth={3} /> : n}
              </div>
              <span style={{ fontSize: 13, fontWeight: 500, opacity: isDone || isCurrent ? 1 : 0.65 }}>
                {label}
              </span>
              {i < LEVELS.length - 1 && (
                <span style={{ color: 'rgba(255,255,255,0.45)', fontSize: 14 }}>›</span>
              )}
            </div>
          )
        })}
      </div>

      <h3 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, margin: '0 0 8px', position: 'relative' }}>
        {currentLevel === 0 ? 'Set up your profile' : 'Unlock higher limits'}
      </h3>

      <ul style={{ margin: 0, padding: '0 0 16px 16px', fontSize: 'var(--text-sm)', lineHeight: 1.6, opacity: 0.92, position: 'relative' }}>
        <li>Verify your identity to unlock higher limits.</li>
      </ul>

      {nextAction && (
        <Link
          href={nextAction.href}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            padding: '8px 14px', borderRadius: 'var(--radius-full)',
            backgroundColor: 'rgba(255,255,255,0.18)',
            color: '#fff', textDecoration: 'none',
            fontWeight: 600, fontSize: 'var(--text-sm)',
            border: '1px solid rgba(255,255,255,0.25)',
            backdropFilter: 'blur(8px)',
            position: 'relative',
          }}
        >
          {nextAction.label}
          <ArrowRight size={14} />
        </Link>
      )}
    </div>
  )
}
