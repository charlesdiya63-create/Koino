'use client'

import { usePathname, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  ArrowLeftRight,
  Settings,
  LogOut,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

const navItems = [
  { href: '/admin',              icon: LayoutDashboard, label: 'Overview' },
  { href: '/admin/kyc',          icon: ShieldCheck,     label: 'KYC Queue' },
  { href: '/admin/users',        icon: Users,           label: 'Users' },
  { href: '/admin/transactions', icon: ArrowLeftRight,  label: 'Transactions' },
  { href: '/admin/settings',     icon: Settings,        label: 'Settings' },
]

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router   = useRouter()

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: 'var(--color-bg)' }}>
      {/* ── Fixed sidebar ───────────────────────────────────────────── */}
      <aside style={{
        position: 'fixed', left: 0, top: 0, height: '100%', width: 240,
        display: 'flex', flexDirection: 'column', zIndex: 40,
        backgroundColor: 'var(--color-surface)',
        borderRight: '1px solid var(--color-border)',
      }}>
        {/* Logo */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: '20px 20px',
          borderBottom: '1px solid var(--color-border)',
        }}>
          <span style={{
            color: 'var(--color-primary)', fontSize: 'var(--text-xl)',
            fontWeight: 800, letterSpacing: '-0.03em',
          }}>
            Koino
          </span>
          <span style={{
            backgroundColor: 'rgba(20,184,166,0.12)',
            color: 'var(--color-primary)',
            fontSize: 10, fontWeight: 700, padding: '2px 8px',
            borderRadius: 'var(--radius-full)',
            letterSpacing: '0.05em',
          }}>
            ADMIN
          </span>
        </div>

        {/* Nav links */}
        <nav style={{ flex: 1, padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: 4 }}>
          {navItems.map(({ href, icon: Icon, label }) => {
            const isActive =
              href === '/admin'
                ? pathname === '/admin'
                : pathname === href || pathname.startsWith(href + '/')
            return (
              <Link
                key={href}
                href={href}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '10px 12px', borderRadius: 'var(--radius-md)',
                  textDecoration: 'none',
                  backgroundColor: isActive ? 'var(--color-primary-light)' : 'transparent',
                  color: isActive ? 'var(--color-primary)' : 'var(--color-text-secondary)',
                  transition: 'background-color var(--transition-fast)',
                }}
              >
                <Icon size={16} strokeWidth={isActive ? 2.5 : 2} />
                <span style={{
                  fontSize: 'var(--text-sm)',
                  fontWeight: isActive ? 600 : 400,
                }}>
                  {label}
                </span>
              </Link>
            )
          })}
        </nav>

        {/* Sign out */}
        <div style={{ padding: '12px 12px 20px', borderTop: '1px solid var(--color-border)' }}>
          <button
            onClick={handleSignOut}
            style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '10px 12px', borderRadius: 'var(--radius-md)',
              width: '100%', background: 'none', border: 'none',
              cursor: 'pointer', color: 'var(--color-text-secondary)',
              fontSize: 'var(--text-sm)',
              transition: 'color var(--transition-fast)',
            }}
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>

      {/* ── Main content ────────────────────────────────────────────── */}
      <main style={{ flex: 1, marginLeft: 240, minHeight: '100vh' }}>
        <div style={{ maxWidth: 1280, padding: '36px 40px' }}>
          {children}
        </div>
      </main>
    </div>
  )
}
