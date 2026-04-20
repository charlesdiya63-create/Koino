'use client'

import Link from 'next/link'
import { Zap } from 'lucide-react'

/** Full-width gradient promo card — "Get the highest rate on Koino now" */
export default function PromoBanner() {
  return (
    <Link
      href="/swap"
      style={{
        display: 'block', textDecoration: 'none',
        borderRadius: 'var(--radius-lg)', overflow: 'hidden',
        background: 'linear-gradient(135deg, #E0E7FF 0%, #C7D2FE 50%, #A5B4FC 100%)',
        position: 'relative',
        minHeight: 140,
      }}
    >
      <div style={{
        position: 'relative', zIndex: 1,
        padding: '24px',
        display: 'flex', alignItems: 'center', gap: 20,
      }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            padding: '4px 10px', borderRadius: 'var(--radius-full)',
            backgroundColor: 'rgba(79, 99, 245, 0.12)',
            color: '#4F63F5', fontSize: 11, fontWeight: 700,
            marginBottom: 10,
          }}>
            <Zap size={12} strokeWidth={2.5} />
            ZERO FEES
          </div>
          <h3 style={{
            fontSize: 'var(--text-xl)', fontWeight: 800,
            color: '#1E1B4B', margin: '0 0 6px', lineHeight: 1.2,
          }}>
            Get the highest rate on Koino now
          </h3>
          <p style={{
            fontSize: 'var(--text-sm)', color: '#3730A3',
            margin: 0, lineHeight: 1.5, fontWeight: 500,
          }}>
            Swap between 5+ crypto assets instantly — great rates, any time.
          </p>
        </div>

        {/* Decorative coin stack */}
        <div style={{
          flexShrink: 0, position: 'relative', width: 120, height: 100,
          display: 'none',
        }}
        className="promo-coins"
        >
          {['#F7931A', '#627EEA', '#26A17B', '#F3BA2F'].map((c, i) => (
            <div key={i} style={{
              position: 'absolute',
              left: i * 22,
              top: i * 10,
              width: 58, height: 58, borderRadius: '50%',
              backgroundColor: c,
              border: '3px solid #fff',
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            }} />
          ))}
        </div>
      </div>

      <style jsx>{`
        @media (min-width: 640px) {
          .promo-coins {
            display: block !important;
          }
        }
      `}</style>
    </Link>
  )
}
