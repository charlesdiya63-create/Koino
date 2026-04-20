'use client'

import Link from 'next/link'
import { ArrowDown, ArrowUp, ArrowLeftRight, Send } from 'lucide-react'

const ACTIONS = [
  { href: '/receive', label: 'Deposit',  icon: ArrowDown     },
  { href: '/send',    label: 'Withdraw', icon: ArrowUp       },
  { href: '/swap',    label: 'Swap',     icon: ArrowLeftRight },
  { href: '/send',    label: 'Send',     icon: Send          },
]

/** Circular quick-action row beneath the balance card */
export default function QuickActions() {
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: `repeat(${ACTIONS.length}, 1fr)`,
      gap: 12,
    }}>
      {ACTIONS.map(({ href, label, icon: Icon }) => (
        <Link
          key={label}
          href={href}
          style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
            textDecoration: 'none',
          }}
        >
          <div style={{
            width: 56, height: 56, borderRadius: '50%',
            backgroundColor: 'var(--color-surface-elevated)',
            border: '1px solid var(--color-border)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'var(--color-primary)',
            transition: 'all var(--transition-fast)',
          }}>
            <Icon size={20} strokeWidth={2} />
          </div>
          <span style={{
            fontSize: 'var(--text-sm)', fontWeight: 600,
            color: 'var(--color-text-primary)',
          }}>
            {label}
          </span>
        </Link>
      ))}
    </div>
  )
}
