'use client'

import { useState, useEffect } from 'react'
import { Menu, X } from 'lucide-react'
import Logo from './Logo'
import Sidebar from './Sidebar'

export default function MobileHeader() {
  const [open, setOpen] = useState(false)

  // Close drawer when switching to desktop
  useEffect(() => {
    const handleResize = () => { if (window.innerWidth >= 1024) setOpen(false) }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Lock body scroll when drawer is open
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  return (
    <>
      {/* Header bar */}
      <header style={{
        position: 'sticky', top: 0, zIndex: 20,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        height: 'var(--height-header)',
        padding: '0 16px',
        backgroundColor: 'var(--color-bg)',
        borderBottom: '1px solid var(--color-border)',
      }}>
        <Logo size={28} />
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          style={{
            width: 40, height: 40, borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--color-surface-elevated)',
            border: '1px solid var(--color-border)',
            color: 'var(--color-text-primary)',
            cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <Menu size={20} />
        </button>
      </header>

      {/* Drawer overlay */}
      {open && (
        <div
          onClick={() => setOpen(false)}
          style={{
            position: 'fixed', inset: 0, zIndex: 40,
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
            animation: 'fadeIn 200ms ease-out',
          }}
        />
      )}

      {/* Drawer */}
      {open && (
        <div style={{
          position: 'fixed', top: 0, bottom: 0, left: 0,
          width: 'min(280px, 80vw)', zIndex: 50,
          backgroundColor: 'var(--color-surface)',
          borderRight: '1px solid var(--color-border)',
          animation: 'slideInLeft 250ms ease-out',
        }}>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            style={{
              position: 'absolute', top: 20, right: 16,
              width: 32, height: 32, borderRadius: 'var(--radius-sm)',
              background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--color-text-secondary)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              zIndex: 1,
            }}
          >
            <X size={20} />
          </button>
          <Sidebar variant="drawer" onNavigate={() => setOpen(false)} />
        </div>
      )}
    </>
  )
}
