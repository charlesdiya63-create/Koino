'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowDownUp,
  ArrowUpRight,
  CreditCard,
  LayoutDashboard,
  Send,
} from 'lucide-react'

const navItems = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Home' },
  { href: '/buy', icon: CreditCard, label: 'Buy' },
  { href: '/swap', icon: ArrowDownUp, label: 'Swap' },
  { href: '/send', icon: Send, label: 'Send' },
  { href: '/sell', icon: ArrowUpRight, label: 'Sell' },
]

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--color-bg)' }}>
      {/* Main content — padded bottom to clear the nav bar */}
      <main className="flex-1 w-full max-w-[480px] mx-auto px-4 pt-6 pb-24">
        {children}
      </main>

      {/* Fixed bottom action bar */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around"
        style={{
          backgroundColor: 'var(--color-surface)',
          borderTop: '1px solid var(--color-border)',
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        }}
      >
        {navItems.map(({ href, icon: Icon, label }) => {
          const isActive = pathname === href || (href !== '/dashboard' && pathname.startsWith(href))
          return (
            <Link
              key={href}
              href={href}
              className="flex flex-col items-center gap-1 py-3 px-4 min-w-[56px] transition-colors"
              style={{ color: isActive ? 'var(--color-primary)' : 'var(--color-text-tertiary)' }}
            >
              <Icon size={20} />
              <span style={{ fontSize: 'var(--text-xs)', fontWeight: isActive ? '600' : '400' }}>
                {label}
              </span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
