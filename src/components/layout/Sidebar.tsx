'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard, ArrowLeftRight, Wallet, Settings, LogOut,
  Send, QrCode, Receipt,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import Logo from './Logo'

export const NAV_ITEMS = [
  { href: '/dashboard',    icon: LayoutDashboard, label: 'Dashboard'    },
  { href: '/swap',         icon: ArrowLeftRight,  label: 'Trade'        },
  { href: '/assets',       icon: Wallet,          label: 'Wallet'       },
  { href: '/send',         icon: Send,            label: 'Send'         },
  { href: '/receive',      icon: QrCode,          label: 'Receive'      },
  { href: '/transactions', icon: Receipt,         label: 'Transactions' },
]

interface SidebarProps {
  variant?: 'desktop' | 'drawer'
  onNavigate?: () => void
}

export default function Sidebar({ variant = 'desktop', onNavigate }: SidebarProps) {
  const pathname = usePathname()
  const router   = useRouter()

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    onNavigate?.()
  }

  const containerStyle: React.CSSProperties = variant === 'desktop'
    ? {
        position: 'fixed', left: 0, top: 0, bottom: 0,
        width: 'var(--width-sidebar)',
        backgroundColor: 'var(--color-surface)',
        borderRight: '1px solid var(--color-border)',
        display: 'flex', flexDirection: 'column',
        padding: '24px 16px',
        zIndex: 30,
      }
    : {
        width: '100%', height: '100%',
        display: 'flex', flexDirection: 'column',
        padding: '24px 16px',
      }

  return (
    <aside style={containerStyle}>
      <div style={{ padding: '0 8px 28px' }}>
        <Logo />
      </div>

      <nav style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
        {NAV_ITEMS.map(({ href, icon: Icon, label }) => {
          const isActive = pathname === href || (href !== '/dashboard' && pathname.startsWith(href))
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '11px 14px',
                borderRadius: 'var(--radius-md)',
                color: isActive ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
                backgroundColor: isActive ? 'var(--color-primary-light)' : 'transparent',
                textDecoration: 'none',
                fontWeight: isActive ? 600 : 500,
                fontSize: 'var(--text-sm)',
                transition: 'all var(--transition-fast)',
                position: 'relative',
              }}
            >
              {isActive && (
                <span style={{
                  position: 'absolute', left: 0, top: '20%', bottom: '20%',
                  width: 3, borderRadius: 2,
                  backgroundColor: 'var(--color-primary)',
                }} />
              )}
              <Icon size={18} strokeWidth={isActive ? 2.25 : 1.75} style={{ color: isActive ? 'var(--color-primary)' : undefined }} />
              <span>{label}</span>
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, paddingTop: 12, borderTop: '1px solid var(--color-border)' }}>
        <Link
          href="/settings"
          onClick={onNavigate}
          style={{
            display: 'flex', alignItems: 'center', gap: 12,
            padding: '11px 14px', borderRadius: 'var(--radius-md)',
            color: 'var(--color-text-secondary)', textDecoration: 'none',
            fontSize: 'var(--text-sm)', fontWeight: 500,
          }}
        >
          <Settings size={18} strokeWidth={1.75} />
          <span>Settings</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          style={{
            display: 'flex', alignItems: 'center', gap: 12,
            padding: '11px 14px', borderRadius: 'var(--radius-md)',
            color: 'var(--color-text-secondary)',
            background: 'none', border: 'none', cursor: 'pointer',
            textAlign: 'left', fontSize: 'var(--text-sm)', fontWeight: 500,
            width: '100%',
          }}
        >
          <LogOut size={18} strokeWidth={1.75} />
          <span>Log out</span>
        </button>
      </div>
    </aside>
  )
}
