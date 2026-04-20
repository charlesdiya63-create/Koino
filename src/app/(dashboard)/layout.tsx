'use client'

import { useEffect, useState } from 'react'
import Sidebar from '@/components/layout/Sidebar'
import MobileHeader from '@/components/layout/MobileHeader'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [isDesktop, setIsDesktop] = useState(false)

  useEffect(() => {
    const check = () => setIsDesktop(window.innerWidth >= 1024)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--color-bg)' }}>
      {/* Desktop sidebar (always mounted, hidden via CSS on small screens) */}
      <div style={{ display: isDesktop ? 'block' : 'none' }}>
        <Sidebar variant="desktop" />
      </div>

      {/* Mobile header */}
      <div style={{ display: isDesktop ? 'none' : 'block' }}>
        <MobileHeader />
      </div>

      {/* Main content area — offset by sidebar on desktop */}
      <main style={{
        paddingLeft: isDesktop ? 'var(--width-sidebar)' : 0,
        minHeight: '100vh',
      }}>
        <div style={{
          maxWidth: 1200,
          margin: '0 auto',
          padding: isDesktop ? '32px 40px' : '20px 16px 32px',
        }}>
          {children}
        </div>
      </main>
    </div>
  )
}
