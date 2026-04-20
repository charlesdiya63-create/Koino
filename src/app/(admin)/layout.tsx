'use client'

import { useState, useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  ArrowLeftRight,
  Settings,
  LogOut,
  QrCode,
  Coins,
  Menu,
  X,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import Logo from '@/components/layout/Logo'

const SIDEBAR_WIDTH = 240
const MOBILE_BREAKPOINT = 1024

const navItems = [
  { href: '/admin',                   icon: LayoutDashboard, label: 'Overview' },
  { href: '/admin/kyc',               icon: ShieldCheck,     label: 'KYC Queue' },
  { href: '/admin/users',             icon: Users,           label: 'Users' },
  { href: '/admin/transactions',      icon: ArrowLeftRight,  label: 'Transactions' },
  { href: '/admin/assets',            icon: Coins,           label: 'Assets' },
  { href: '/admin/deposit-addresses', icon: QrCode,          label: 'Deposit addresses' },
  { href: '/admin/settings',          icon: Settings,        label: 'Settings' },
]

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router   = useRouter()
  const [isDesktop, setIsDesktop]     = useState(false)
  const [drawerOpen, setDrawerOpen]   = useState(false)

  // Track viewport to switch between fixed sidebar and mobile drawer
  useEffect(() => {
    function check() {
      setIsDesktop(window.innerWidth >= MOBILE_BREAKPOINT)
    }
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  // Close the mobile drawer when the route changes
  useEffect(() => { setDrawerOpen(false) }, [pathname])

  // Lock body scroll while drawer is open
  useEffect(() => {
    if (drawerOpen) {
      document.body.style.overflow = 'hidden'
      return () => { document.body.style.overflow = '' }
    }
  }, [drawerOpen])

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/admin/login')
  }

  const sidebarVisible = isDesktop || drawerOpen

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: 'var(--color-bg)' }}>
      {/* ── Mobile top bar (shown when viewport < 1024px) ──────────── */}
      {!isDesktop && (
        <header style={{
          position: 'fixed', top: 0, left: 0, right: 0, zIndex: 35,
          display: 'flex', alignItems: 'center', gap: 12,
          height: 56, padding: '0 16px',
          backgroundColor: 'var(--color-surface)',
          borderBottom: '1px solid var(--color-border)',
        }}>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open admin menu"
            style={{
              width: 36, height: 36, borderRadius: 'var(--radius-sm)',
              background: 'none', border: '1px solid var(--color-border)',
              cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--color-text-primary)',
            }}
          >
            <Menu size={18} />
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Logo size={26} href="/admin" />
            <span style={{
              backgroundColor: 'rgba(20,184,166,0.12)',
              color: 'var(--color-primary)',
              fontSize: 9, fontWeight: 700, padding: '2px 7px',
              borderRadius: 'var(--radius-full)',
              letterSpacing: '0.05em',
            }}>
              ADMIN
            </span>
          </div>
        </header>
      )}

      {/* ── Mobile overlay ─────────────────────────────────────────── */}
      {!isDesktop && drawerOpen && (
        <div
          onClick={() => setDrawerOpen(false)}
          style={{
            position: 'fixed', inset: 0, zIndex: 40,
            backgroundColor: 'rgba(0,0,0,0.5)',
            backdropFilter: 'blur(2px)',
          }}
        />
      )}

      {/* ── Sidebar (fixed on desktop, slide-in drawer on mobile) ──── */}
      <aside
        style={{
          position: 'fixed', left: 0, top: 0, height: '100%',
          width: SIDEBAR_WIDTH, maxWidth: '85vw',
          display: 'flex', flexDirection: 'column', zIndex: 50,
          backgroundColor: 'var(--color-surface)',
          borderRight: '1px solid var(--color-border)',
          transform: sidebarVisible ? 'translateX(0)' : 'translateX(-100%)',
          transition: 'transform 250ms ease',
          boxShadow: !isDesktop && drawerOpen ? '0 0 40px rgba(0,0,0,0.4)' : 'none',
        }}
      >
        {/* Logo row */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
          padding: '20px 20px',
          borderBottom: '1px solid var(--color-border)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Logo size={28} href="/admin" />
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
          {!isDesktop && (
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close menu"
              style={{
                width: 32, height: 32, borderRadius: 'var(--radius-sm)',
                background: 'none', border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'var(--color-text-secondary)',
              }}
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Nav links */}
        <nav style={{ flex: 1, padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: 4, overflowY: 'auto' }}>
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
      <main
        style={{
          flex: 1,
          marginLeft: isDesktop ? SIDEBAR_WIDTH : 0,
          marginTop:  isDesktop ? 0 : 56,
          minHeight: '100vh',
          minWidth: 0, // allow children (e.g. wide tables) to shrink properly
        }}
      >
        <div style={{
          maxWidth: 1280,
          padding: isDesktop ? '36px 40px' : '20px 16px 32px',
        }}>
          {children}
        </div>
      </main>
    </div>
  )
}
