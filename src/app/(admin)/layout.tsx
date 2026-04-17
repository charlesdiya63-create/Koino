'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  ArrowLeftRight,
  Settings,
  LogOut,
} from 'lucide-react'

const navItems = [
  { href: '/admin', icon: LayoutDashboard, label: 'Overview' },
  { href: '/admin/kyc', icon: ShieldCheck, label: 'KYC' },
  { href: '/admin/users', icon: Users, label: 'Users' },
  { href: '/admin/transactions', icon: ArrowLeftRight, label: 'Transactions' },
  { href: '/admin/settings', icon: Settings, label: 'Settings' },
]

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()

  return (
    <div
      className="flex min-h-screen"
      style={{ backgroundColor: 'var(--color-bg)' }}
    >
      {/* Fixed sidebar */}
      <aside
        className="fixed left-0 top-0 h-full w-[200px] flex flex-col z-40"
        style={{
          backgroundColor: 'var(--color-surface)',
          borderRight: '1px solid var(--color-border)',
        }}
      >
        {/* Logo */}
        <div
          className="flex items-center px-5 py-5"
          style={{ borderBottom: '1px solid var(--color-border)' }}
        >
          <span
            style={{
              color: 'var(--color-primary)',
              fontSize: 'var(--text-xl)',
              fontWeight: '700',
              letterSpacing: '-0.02em',
            }}
          >
            Koino
          </span>
          <span
            className="ml-2 px-2 py-0.5 rounded text-xs font-medium"
            style={{
              backgroundColor: 'var(--color-surface-elevated)',
              color: 'var(--color-text-tertiary)',
              fontSize: '10px',
            }}
          >
            Admin
          </span>
        </div>

        {/* Nav links */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map(({ href, icon: Icon, label }) => {
            const isActive = pathname === href || (href !== '/admin' && pathname.startsWith(href))
            return (
              <Link
                key={href}
                href={href}
                className="flex items-center gap-3 px-3 py-2.5 rounded-md transition-colors"
                style={{
                  backgroundColor: isActive ? 'var(--color-surface-elevated)' : 'transparent',
                  color: isActive ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
                }}
              >
                <Icon size={16} />
                <span style={{ fontSize: 'var(--text-sm)', fontWeight: isActive ? '600' : '400' }}>
                  {label}
                </span>
              </Link>
            )
          })}
        </nav>

        {/* Logout */}
        <div className="px-3 py-4" style={{ borderTop: '1px solid var(--color-border)' }}>
          <button
            className="flex items-center gap-3 px-3 py-2.5 rounded-md w-full transition-colors"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            <LogOut size={16} />
            <span style={{ fontSize: 'var(--text-sm)' }}>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main content — offset by sidebar width */}
      <main className="flex-1 ml-[200px] p-8">
        {children}
      </main>
    </div>
  )
}
