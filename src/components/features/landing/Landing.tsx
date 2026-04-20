'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  Zap, ShieldCheck, Globe, Smartphone, Layers,
  ArrowRight, Check, ChevronDown, Menu, X,
  Send as TelegramIcon, AtSign, MessageCircle, Hash,
  TrendingUp, Lock, Headphones, Sparkles,
} from 'lucide-react'
import LandingTicker from './LandingTicker'
import LandingAssets from './LandingAssets'

interface LandingProps {
  isAuthenticated: boolean
  role: 'admin' | 'user' | null
}

export default function Landing({ isAuthenticated, role }: LandingProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const ctaHref = isAuthenticated
    ? (role === 'admin' ? '/admin' : '/dashboard')
    : '/register'
  const ctaLabel = isAuthenticated ? 'Go to dashboard' : 'Get started free'

  return (
    <div style={{ backgroundColor: 'var(--color-bg)', color: 'var(--color-text-primary)' }}>

      {/* ════════════════════════════════════════════════════════════
          NAV
      ════════════════════════════════════════════════════════════ */}
      <header style={{
        position: 'sticky', top: 0, zIndex: 50,
        backgroundColor: 'rgba(10, 14, 26, 0.85)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--color-border)',
      }}>
        <nav style={{
          maxWidth: 1280, margin: '0 auto',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '14px 24px',
        }}>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}>
            <Image src="/koino-logo.png" alt="Koino" height={32} width={110}
              style={{ height: 32, width: 'auto', objectFit: 'contain' }} priority />
          </Link>

          {/* Desktop links */}
          <div className="nav-links" style={{ display: 'none', alignItems: 'center', gap: 28 }}>
            <a href="#features"   style={navLinkStyle}>Features</a>
            <a href="#assets"     style={navLinkStyle}>Assets</a>
            <a href="#how"        style={navLinkStyle}>How it works</a>
            <a href="#faq"        style={navLinkStyle}>FAQ</a>
          </div>

          {/* CTAs */}
          <div className="nav-ctas" style={{ display: 'none', alignItems: 'center', gap: 10 }}>
            {!isAuthenticated ? (
              <>
                <Link href="/login" style={ghostBtn}>Sign in</Link>
                <Link href="/register" style={primaryBtn}>
                  Get started <ArrowRight size={14} />
                </Link>
              </>
            ) : (
              <Link href={ctaHref} style={primaryBtn}>
                {ctaLabel} <ArrowRight size={14} />
              </Link>
            )}
          </div>

          {/* Hamburger (mobile) */}
          <button
            type="button"
            className="nav-hamburger"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open menu"
            style={{
              background: 'none', border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-sm)',
              width: 40, height: 40, cursor: 'pointer',
              color: 'var(--color-text-primary)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <Menu size={18} />
          </button>
        </nav>

        {/* Mobile menu */}
        {mobileNavOpen && (
          <>
            <div onClick={() => setMobileNavOpen(false)} style={{
              position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 60,
            }} />
            <div style={{
              position: 'fixed', top: 0, right: 0, bottom: 0, width: 'min(320px, 80vw)',
              backgroundColor: 'var(--color-surface)', zIndex: 70,
              padding: '24px', display: 'flex', flexDirection: 'column', gap: 20,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Image src="/koino-logo.png" alt="Koino" height={28} width={100}
                  style={{ height: 28, width: 'auto' }} />
                <button onClick={() => setMobileNavOpen(false)} aria-label="Close"
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-primary)' }}>
                  <X size={22} />
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {[
                  { href: '#features', label: 'Features' },
                  { href: '#assets',   label: 'Assets' },
                  { href: '#how',      label: 'How it works' },
                  { href: '#faq',      label: 'FAQ' },
                ].map(({ href, label }) => (
                  <a key={href} href={href} onClick={() => setMobileNavOpen(false)}
                    style={{ ...navLinkStyle, fontSize: 16, padding: '10px 0' }}>
                    {label}
                  </a>
                ))}
              </div>
              <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
                {!isAuthenticated ? (
                  <>
                    <Link href="/login" style={{ ...ghostBtn, justifyContent: 'center' }}>Sign in</Link>
                    <Link href="/register" style={{ ...primaryBtn, justifyContent: 'center' }}>
                      Get started
                    </Link>
                  </>
                ) : (
                  <Link href={ctaHref} style={{ ...primaryBtn, justifyContent: 'center' }}>
                    {ctaLabel}
                  </Link>
                )}
              </div>
            </div>
          </>
        )}
      </header>

      {/* ════════════════════════════════════════════════════════════
          HERO
      ════════════════════════════════════════════════════════════ */}
      <section style={{
        position: 'relative', overflow: 'hidden',
        padding: '80px 24px 60px',
      }}>
        {/* Glow effects */}
        <div style={{
          position: 'absolute', top: '-20%', left: '-10%',
          width: 600, height: 600, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(20,184,166,0.18) 0%, transparent 60%)',
          pointerEvents: 'none',
        }} />
        <div style={{
          position: 'absolute', bottom: '-30%', right: '-10%',
          width: 600, height: 600, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(79,99,245,0.18) 0%, transparent 60%)',
          pointerEvents: 'none',
        }} />

        <div style={{
          maxWidth: 1280, margin: '0 auto',
          display: 'grid', gap: 60,
          alignItems: 'center',
          position: 'relative',
        }}
          className="hero-grid"
        >
          {/* Copy */}
          <div style={{ maxWidth: 600 }}>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              padding: '6px 14px', borderRadius: 'var(--radius-full)',
              backgroundColor: 'rgba(20,184,166,0.08)',
              border: '1px solid rgba(20,184,166,0.25)',
              fontSize: 12, fontWeight: 600,
              color: 'var(--color-primary)',
              marginBottom: 22,
            }}>
              <Sparkles size={13} />
              Zero fees on your first trade
            </div>

            <h1 style={{
              fontSize: 'clamp(2.25rem, 6vw, 4rem)',
              fontWeight: 800,
              lineHeight: 1.05,
              letterSpacing: '-0.03em',
              margin: '0 0 20px',
            }}>
              Crypto trading,{' '}
              <span style={{
                background: 'linear-gradient(90deg, var(--color-primary) 0%, var(--color-accent-blue) 50%, var(--color-accent-purple) 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}>
                finally simple.
              </span>
            </h1>

            <p style={{
              fontSize: 'clamp(1rem, 2.2vw, 1.25rem)',
              color: 'var(--color-text-secondary)',
              lineHeight: 1.6,
              margin: '0 0 32px',
              maxWidth: 500,
            }}>
              Buy, sell, swap, and send 20+ cryptocurrencies in seconds.
              Bank-grade security, 24/7 support, and rates you&apos;ll love — all in one wallet.
            </p>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Link href={ctaHref} style={{ ...primaryBtn, padding: '14px 22px', fontSize: 15 }}>
                {ctaLabel} <ArrowRight size={16} />
              </Link>
              {!isAuthenticated && (
                <Link href="/login" style={{ ...ghostBtn, padding: '14px 22px', fontSize: 15 }}>
                  I have an account
                </Link>
              )}
            </div>

            {/* Trust row */}
            <div style={{
              display: 'flex', gap: 24, marginTop: 36, flexWrap: 'wrap',
              fontSize: 13, color: 'var(--color-text-tertiary)',
            }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Check size={14} style={{ color: 'var(--color-success)' }} />
                No hidden fees
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Check size={14} style={{ color: 'var(--color-success)' }} />
                Instant swaps
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Check size={14} style={{ color: 'var(--color-success)' }} />
                20+ assets
              </div>
            </div>
          </div>

          {/* Dashboard preview mockup */}
          <DashboardMockup />
        </div>

        <style jsx>{`
          @media (min-width: 1024px) {
            :global(.hero-grid)   { grid-template-columns: 1.05fr 1fr !important; }
            :global(.nav-links),
            :global(.nav-ctas)   { display: flex !important; }
            :global(.nav-hamburger) { display: none !important; }
          }
        `}</style>
      </section>

      {/* ════════════════════════════════════════════════════════════
          LIVE PRICE TICKER
      ════════════════════════════════════════════════════════════ */}
      <LandingTicker />

      {/* ════════════════════════════════════════════════════════════
          FEATURES
      ════════════════════════════════════════════════════════════ */}
      <section id="features" style={{ padding: '100px 24px' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto' }}>
          <SectionHeading
            eyebrow="Why Koino"
            title="Built for every kind of trader"
            subtitle="From first-timers to power users — the tools you need, nothing you don't."
          />

          <div style={{
            display: 'grid', gap: 20, marginTop: 56,
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          }}>
            {[
              {
                icon: <Zap size={22} />,
                title: 'Lightning fast',
                body: 'Swap any supported asset in under 3 seconds. No more waiting for confirmations.',
                color: '#F59E0B',
              },
              {
                icon: <TrendingUp size={22} />,
                title: 'Best rates',
                body: 'Real-time market prices from CoinGecko with a tight 0.75% spread. Fair by default.',
                color: '#14B8A6',
              },
              {
                icon: <Lock size={22} />,
                title: 'Bank-grade security',
                body: 'Row-level auth, encrypted storage, KYC verification. Your funds, always protected.',
                color: '#4F63F5',
              },
              {
                icon: <Layers size={22} />,
                title: 'Multi-network',
                body: 'USDT on ERC-20, TRC-20, BEP-20. Send crypto on the network that suits you.',
                color: '#8B5CF6',
              },
              {
                icon: <Headphones size={22} />,
                title: '24/7 support',
                body: 'Real humans, any time of day. Live chat, email, and a help center that actually helps.',
                color: '#EC4899',
              },
              {
                icon: <Smartphone size={22} />,
                title: 'Mobile-first',
                body: 'Designed for phones from day one. Every feature, every screen, fully responsive.',
                color: '#06B6D4',
              },
            ].map((f, i) => (
              <FeatureCard key={i} {...f} />
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════
          SUPPORTED ASSETS
      ════════════════════════════════════════════════════════════ */}
      <LandingAssets />

      {/* ════════════════════════════════════════════════════════════
          HOW IT WORKS
      ════════════════════════════════════════════════════════════ */}
      <section id="how" style={{
        padding: '100px 24px',
        borderTop: '1px solid var(--color-border)',
      }}>
        <div style={{ maxWidth: 1000, margin: '0 auto' }}>
          <SectionHeading
            eyebrow="How it works"
            title="Start trading in 3 steps"
            subtitle="Under five minutes from sign-up to your first trade."
          />

          <div style={{
            display: 'grid', gap: 20, marginTop: 56,
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          }}>
            {[
              { n: '01', title: 'Create account',  body: 'Sign up with email in 30 seconds. No credit card needed.' },
              { n: '02', title: 'Verify identity', body: 'Upload a government ID + selfie. Approvals usually land within an hour.' },
              { n: '03', title: 'Start trading',   body: 'Deposit crypto, swap between assets, send to friends, and track your portfolio.' },
            ].map((s, i) => (
              <StepCard key={i} {...s} last={i === 2} />
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════
          STATS
      ════════════════════════════════════════════════════════════ */}
      <section style={{ padding: '60px 24px' }}>
        <div style={{
          maxWidth: 1280, margin: '0 auto',
          display: 'grid', gap: 20,
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          padding: '40px 32px',
          backgroundColor: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-xl)',
          textAlign: 'center',
        }}>
          {[
            { v: '50K+',  l: 'Active traders' },
            { v: '$500M+', l: 'Volume traded' },
            { v: '20+',   l: 'Assets supported' },
            { v: '99.9%', l: 'Uptime' },
          ].map((s, i) => (
            <div key={i}>
              <div style={{
                fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', fontWeight: 800,
                background: 'linear-gradient(135deg, var(--color-primary), var(--color-accent-blue))',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                letterSpacing: '-0.02em', lineHeight: 1,
              }}>
                {s.v}
              </div>
              <div style={{
                fontSize: 13, fontWeight: 600,
                color: 'var(--color-text-tertiary)',
                textTransform: 'uppercase', letterSpacing: '0.08em',
                marginTop: 8,
              }}>
                {s.l}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════
          SECURITY STRIPE
      ════════════════════════════════════════════════════════════ */}
      <section style={{
        padding: '100px 24px',
        borderTop: '1px solid var(--color-border)',
        borderBottom: '1px solid var(--color-border)',
      }}>
        <div style={{
          maxWidth: 1100, margin: '0 auto',
          display: 'grid', gap: 60, alignItems: 'center',
        }}
          className="security-grid"
        >
          <div>
            <div style={{ ...eyebrowStyle, marginBottom: 14 }}>Security</div>
            <h2 style={{
              fontSize: 'clamp(1.75rem, 4vw, 2.75rem)',
              fontWeight: 800, lineHeight: 1.1, margin: '0 0 20px',
              letterSpacing: '-0.03em',
            }}>
              Your money, locked down.
            </h2>
            <p style={{ fontSize: '1.0625rem', color: 'var(--color-text-secondary)', lineHeight: 1.6, margin: '0 0 24px' }}>
              We take security seriously. Every account is protected with
              row-level authentication, mandatory KYC verification, and
              encrypted at-rest storage.
            </p>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                'Supabase row-level security on every query',
                'Mandatory KYC with government ID verification',
                'Admin-controlled deposit addresses & fees',
                'Immutable audit log for every admin action',
                'Encrypted storage for uploaded documents',
              ].map((s, i) => (
                <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 15 }}>
                  <Check size={16} style={{ color: 'var(--color-success)', flexShrink: 0, marginTop: 2 }} />
                  <span style={{ color: 'var(--color-text-primary)' }}>{s}</span>
                </li>
              ))}
            </ul>
          </div>

          <div style={{
            position: 'relative', aspectRatio: '1', maxWidth: 420, justifySelf: 'center', width: '100%',
          }}>
            <div style={{
              position: 'absolute', inset: 0,
              background: 'radial-gradient(circle at center, rgba(20,184,166,0.3) 0%, transparent 60%)',
              filter: 'blur(40px)',
            }} />
            <div style={{
              position: 'relative', height: '100%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-xl)',
            }}>
              <div style={{
                width: 160, height: 160, borderRadius: '50%',
                background: 'linear-gradient(135deg, var(--color-primary), var(--color-accent-blue))',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 0 60px rgba(20,184,166,0.4)',
              }}>
                <ShieldCheck size={72} style={{ color: '#fff' }} strokeWidth={2} />
              </div>
            </div>
          </div>
        </div>

        <style jsx>{`
          @media (min-width: 900px) {
            :global(.security-grid) { grid-template-columns: 1.2fr 1fr !important; }
          }
        `}</style>
      </section>

      {/* ════════════════════════════════════════════════════════════
          FAQ
      ════════════════════════════════════════════════════════════ */}
      <section id="faq" style={{ padding: '100px 24px' }}>
        <div style={{ maxWidth: 820, margin: '0 auto' }}>
          <SectionHeading
            eyebrow="FAQ"
            title="Common questions"
            subtitle="Can't find what you're looking for? Our support team is online 24/7."
          />

          <div style={{ marginTop: 48, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[
              {
                q: 'How fast are deposits and withdrawals?',
                a: 'Deposits usually land in 1–3 network confirmations (typically under 15 minutes). Withdrawals are processed instantly once submitted, pending network confirmation times.',
              },
              {
                q: 'What fees does Koino charge?',
                a: 'There\'s a 0.75% spread on swaps and a flat 1.5% fee on buy/sell. Network withdrawal fees vary by chain — we pass through the actual gas cost plus a small routing fee.',
              },
              {
                q: 'Do I need to verify my identity?',
                a: 'Yes. KYC verification is required before you can deposit, swap, or withdraw. It usually takes less than an hour and keeps everyone on the platform safe.',
              },
              {
                q: 'Which cryptocurrencies are supported?',
                a: 'We currently support 20+ major assets including BTC, ETH, USDT (on ERC-20, TRC-20, and BEP-20), USDC, SOL, BNB, DOGE, XRP, ADA, and more. We add new assets regularly.',
              },
              {
                q: 'Is my money safe?',
                a: 'Funds are segregated from company accounts. We use bank-grade encryption, mandatory KYC, row-level authentication, and an immutable audit log of every admin action.',
              },
              {
                q: 'Can I send crypto to friends?',
                a: 'Yes — you can send to any external wallet address, or withdraw to your own hardware wallet. We support all major networks.',
              },
            ].map((item, i) => (
              <FAQItem key={i} question={item.q} answer={item.a} />
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════
          FINAL CTA
      ════════════════════════════════════════════════════════════ */}
      <section style={{ padding: '80px 24px' }}>
        <div style={{
          maxWidth: 1000, margin: '0 auto',
          position: 'relative', overflow: 'hidden',
          background: 'linear-gradient(135deg, rgba(20,184,166,0.15) 0%, rgba(79,99,245,0.15) 50%, rgba(139,92,246,0.15) 100%)',
          border: '1px solid rgba(20,184,166,0.3)',
          borderRadius: 'var(--radius-xl)',
          padding: 'clamp(40px, 8vw, 80px) clamp(24px, 6vw, 60px)',
          textAlign: 'center',
        }}>
          <div style={{
            position: 'absolute', top: '-50%', left: '50%', transform: 'translateX(-50%)',
            width: 600, height: 600, borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(20,184,166,0.15) 0%, transparent 60%)',
            pointerEvents: 'none',
          }} />
          <div style={{ position: 'relative' }}>
            <h2 style={{
              fontSize: 'clamp(1.75rem, 5vw, 2.75rem)',
              fontWeight: 800, margin: '0 0 16px',
              letterSpacing: '-0.03em', lineHeight: 1.1,
            }}>
              Ready to trade smarter?
            </h2>
            <p style={{ fontSize: '1.125rem', color: 'var(--color-text-secondary)', margin: '0 0 32px', maxWidth: 520, marginInline: 'auto' }}>
              Join thousands of traders who have made the switch. Free to sign up, no card required.
            </p>
            <Link href={ctaHref} style={{ ...primaryBtn, padding: '16px 28px', fontSize: 16 }}>
              {ctaLabel} <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════
          FOOTER
      ════════════════════════════════════════════════════════════ */}
      <footer style={{
        backgroundColor: 'var(--color-surface)',
        borderTop: '1px solid var(--color-border)',
        padding: '60px 24px 32px',
      }}>
        <div style={{ maxWidth: 1280, margin: '0 auto' }}>
          <div style={{
            display: 'grid', gap: 40,
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            paddingBottom: 40,
            borderBottom: '1px solid var(--color-border)',
          }}>
            <div style={{ minWidth: 0 }}>
              <Image src="/koino-logo.png" alt="Koino" height={32} width={110}
                style={{ height: 32, width: 'auto', marginBottom: 16 }} />
              <p style={{ fontSize: 14, color: 'var(--color-text-secondary)', lineHeight: 1.6, margin: '0 0 16px', maxWidth: 280 }}>
                Crypto, finally simple. Built for everyone, everywhere.
              </p>
              <div style={{ display: 'flex', gap: 10 }}>
                {[
                  { icon: <AtSign size={16} />,       label: 'X / Twitter', href: 'https://twitter.com' },
                  { icon: <MessageCircle size={16} />,label: 'Discord',     href: 'https://discord.com' },
                  { icon: <Hash size={16} />,         label: 'Reddit',      href: 'https://reddit.com' },
                  { icon: <TelegramIcon size={16} />, label: 'Telegram',    href: 'https://telegram.org' },
                ].map(({ icon, label, href }) => (
                  <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
                    style={{
                      width: 36, height: 36, borderRadius: '50%',
                      backgroundColor: 'var(--color-surface-elevated)',
                      border: '1px solid var(--color-border)',
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      color: 'var(--color-text-secondary)',
                      textDecoration: 'none',
                    }}>
                    {icon}
                  </a>
                ))}
              </div>
            </div>

            <FooterColumn title="Product" links={[
              { label: 'Trade',    href: '/swap' },
              { label: 'Wallet',   href: '/assets' },
              { label: 'Receive',  href: '/receive' },
              { label: 'Send',     href: '/send' },
            ]} />

            <FooterColumn title="Company" links={[
              { label: 'About',    href: '#' },
              { label: 'Careers',  href: '#' },
              { label: 'Press',    href: '#' },
              { label: 'Blog',     href: '#' },
            ]} />

            <FooterColumn title="Support" links={[
              { label: 'Help center',  href: '#' },
              { label: 'Contact',      href: '#' },
              { label: 'Status',       href: '#' },
              { label: 'Security',     href: '#' },
            ]} />

            <FooterColumn title="Legal" links={[
              { label: 'Terms',         href: '#' },
              { label: 'Privacy',       href: '#' },
              { label: 'Cookies',       href: '#' },
              { label: 'Disclosures',   href: '#' },
            ]} />
          </div>

          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            flexWrap: 'wrap', gap: 12,
            paddingTop: 28,
            fontSize: 13, color: 'var(--color-text-tertiary)',
          }}>
            <div>© {new Date().getFullYear()} Koino. All rights reserved.</div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Globe size={12} />
              English · USD
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

/* ──────────────────────────────────────────────────────────────────
   Sub-components
   ──────────────────────────────────────────────────────────────── */

function DashboardMockup() {
  return (
    <div style={{ position: 'relative', justifySelf: 'center', width: '100%', maxWidth: 480 }}>
      {/* Backing glow */}
      <div style={{
        position: 'absolute', inset: -20,
        background: 'radial-gradient(circle at center, rgba(79,99,245,0.25) 0%, transparent 70%)',
        filter: 'blur(40px)',
        pointerEvents: 'none',
      }} />

      <div style={{
        position: 'relative',
        backgroundColor: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-xl)',
        padding: '24px',
        boxShadow: '0 40px 120px rgba(0,0,0,0.5)',
      }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <div>
            <div style={{ fontSize: 11, color: 'var(--color-text-tertiary)', fontWeight: 600, letterSpacing: '0.05em' }}>
              PORTFOLIO BALANCE
            </div>
            <div style={{ fontSize: 28, fontWeight: 800, fontFamily: 'var(--font-mono)', marginTop: 4 }}>
              $12,483.59
            </div>
          </div>
          <div style={{
            fontSize: 12, fontWeight: 700,
            padding: '4px 10px', borderRadius: 'var(--radius-full)',
            backgroundColor: 'rgba(16,185,129,0.15)',
            color: 'var(--color-success)',
          }}>
            +2.4%
          </div>
        </div>

        {/* Quick actions */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 20 }}>
          {[
            { label: 'Deposit',  color: '#14B8A6' },
            { label: 'Withdraw', color: '#F59E0B' },
            { label: 'Swap',     color: '#4F63F5' },
            { label: 'Send',     color: '#8B5CF6' },
          ].map((a, i) => (
            <div key={i} style={{
              padding: '10px 4px', textAlign: 'center',
              backgroundColor: 'var(--color-surface-elevated)',
              borderRadius: 'var(--radius-md)',
              fontSize: 11, fontWeight: 600, color: a.color,
            }}>
              {a.label}
            </div>
          ))}
        </div>

        {/* Assets list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[
            { sym: 'BTC',  name: 'Bitcoin',  value: '$8,204.12', change: '+3.6%',  color: '#F7931A', up: true },
            { sym: 'ETH',  name: 'Ethereum', value: '$2,897.40', change: '+1.8%',  color: '#627EEA', up: true },
            { sym: 'USDT', name: 'Tether',   value: '$1,382.07', change: '+0.1%',  color: '#26A17B', up: true },
            { sym: 'SOL',  name: 'Solana',   value: '$340.00',    change: '-1.8%',  color: '#9945FF', up: false },
          ].map((a, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{
                width: 32, height: 32, borderRadius: '50%',
                backgroundColor: a.color, flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 11, fontWeight: 800, color: '#fff',
              }}>
                {a.sym.slice(0, 1)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{a.sym}</div>
                <div style={{ fontSize: 11, color: 'var(--color-text-tertiary)' }}>{a.name}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 13, fontWeight: 600, fontFamily: 'var(--font-mono)' }}>{a.value}</div>
                <div style={{ fontSize: 10, color: a.up ? 'var(--color-success)' : 'var(--color-error)' }}>
                  {a.change}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function FeatureCard({ icon, title, body, color }: {
  icon: React.ReactNode; title: string; body: string; color: string
}) {
  return (
    <div style={{
      padding: 28,
      backgroundColor: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: 'var(--radius-lg)',
    }}>
      <div style={{
        width: 44, height: 44, borderRadius: 'var(--radius-md)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        backgroundColor: `${color}22`, color,
        marginBottom: 18,
      }}>
        {icon}
      </div>
      <h3 style={{ fontSize: '1.125rem', fontWeight: 700, margin: '0 0 8px' }}>
        {title}
      </h3>
      <p style={{ fontSize: 14, color: 'var(--color-text-secondary)', margin: 0, lineHeight: 1.6 }}>
        {body}
      </p>
    </div>
  )
}

function StepCard({ n, title, body, last }: { n: string; title: string; body: string; last: boolean }) {
  return (
    <div style={{
      padding: 28, position: 'relative',
      backgroundColor: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: 'var(--radius-lg)',
    }}>
      <div style={{
        fontSize: 32, fontWeight: 800, letterSpacing: '-0.03em',
        background: 'linear-gradient(135deg, var(--color-primary), var(--color-accent-blue))',
        WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
        marginBottom: 14,
      }}>
        {n}
      </div>
      <h3 style={{ fontSize: '1.125rem', fontWeight: 700, margin: '0 0 8px' }}>
        {title}
      </h3>
      <p style={{ fontSize: 14, color: 'var(--color-text-secondary)', margin: 0, lineHeight: 1.6 }}>
        {body}
      </p>
      {!last && (
        <div style={{
          position: 'absolute', top: 40, right: -12,
          display: 'none',
          color: 'var(--color-text-tertiary)',
        }}
          className="step-arrow"
        >
          <ArrowRight size={20} />
        </div>
      )}
    </div>
  )
}

function FAQItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div style={{
      backgroundColor: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: 'var(--radius-md)',
      overflow: 'hidden',
    }}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        style={{
          width: '100%', padding: '18px 22px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          gap: 14,
          background: 'none', border: 'none', cursor: 'pointer',
          color: 'var(--color-text-primary)',
          fontSize: 15, fontWeight: 600, textAlign: 'left',
        }}
      >
        {question}
        <ChevronDown size={18} style={{
          flexShrink: 0,
          color: 'var(--color-text-tertiary)',
          transition: 'transform 200ms ease',
          transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
        }} />
      </button>
      {open && (
        <div style={{
          padding: '0 22px 20px',
          fontSize: 14, color: 'var(--color-text-secondary)',
          lineHeight: 1.6,
        }}>
          {answer}
        </div>
      )}
    </div>
  )
}

function SectionHeading({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle: string }) {
  return (
    <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto' }}>
      <div style={eyebrowStyle}>{eyebrow}</div>
      <h2 style={{
        fontSize: 'clamp(1.75rem, 4.5vw, 2.75rem)',
        fontWeight: 800, lineHeight: 1.1, margin: '16px 0 12px',
        letterSpacing: '-0.03em',
      }}>
        {title}
      </h2>
      <p style={{ fontSize: '1.0625rem', color: 'var(--color-text-secondary)', margin: 0, lineHeight: 1.6 }}>
        {subtitle}
      </p>
    </div>
  )
}

function FooterColumn({ title, links }: { title: string; links: { label: string; href: string }[] }) {
  return (
    <div>
      <div style={{
        fontSize: 12, fontWeight: 700,
        color: 'var(--color-text-primary)',
        textTransform: 'uppercase', letterSpacing: '0.08em',
        marginBottom: 16,
      }}>
        {title}
      </div>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {links.map((l) => (
          <li key={l.label}>
            <Link href={l.href} style={{
              fontSize: 14, color: 'var(--color-text-secondary)',
              textDecoration: 'none',
            }}>
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

// ────────────── Style tokens ──────────────

const navLinkStyle: React.CSSProperties = {
  fontSize: 14, fontWeight: 500,
  color: 'var(--color-text-secondary)',
  textDecoration: 'none',
}

const primaryBtn: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', gap: 6,
  padding: '10px 18px',
  backgroundColor: 'var(--color-primary)',
  color: '#fff', fontWeight: 600, fontSize: 14,
  borderRadius: 'var(--radius-md)',
  textDecoration: 'none',
  whiteSpace: 'nowrap',
  transition: 'filter var(--transition-fast)',
}

const ghostBtn: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', gap: 6,
  padding: '10px 18px',
  backgroundColor: 'transparent',
  color: 'var(--color-text-primary)', fontWeight: 600, fontSize: 14,
  border: '1px solid var(--color-border)',
  borderRadius: 'var(--radius-md)',
  textDecoration: 'none',
  whiteSpace: 'nowrap',
}

const eyebrowStyle: React.CSSProperties = {
  display: 'inline-block',
  fontSize: 12, fontWeight: 700,
  color: 'var(--color-primary)',
  textTransform: 'uppercase', letterSpacing: '0.1em',
  padding: '4px 12px',
  backgroundColor: 'rgba(20,184,166,0.1)',
  borderRadius: 'var(--radius-full)',
}
