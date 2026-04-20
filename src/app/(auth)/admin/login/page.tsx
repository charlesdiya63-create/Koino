import { ShieldCheck } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import AdminLoginForm from '@/components/features/auth/AdminLoginForm'
import Logo from '@/components/layout/Logo'

export default function AdminLoginPage() {
  return (
    <Card>
      <div style={{ marginBottom: 28, textAlign: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Logo size={40} href="/" />
        </div>

        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          marginTop: 14, padding: '4px 12px',
          borderRadius: 'var(--radius-full)',
          backgroundColor: 'rgba(20,184,166,0.12)',
          color: 'var(--color-primary)',
          fontSize: 11, fontWeight: 700, letterSpacing: '0.05em',
        }}>
          <ShieldCheck size={12} strokeWidth={2.5} />
          ADMIN CONSOLE
        </div>

        <h1 style={{
          fontSize: 'var(--text-xl)',
          fontWeight: 600,
          color: 'var(--color-text-primary)',
          margin: '16px 0 4px',
        }}>
          Admin sign in
        </h1>
        <p style={{
          color: 'var(--color-text-secondary)',
          fontSize: 'var(--text-sm)',
          margin: 0,
        }}>
          Restricted access. Authorised personnel only.
        </p>
      </div>
      <AdminLoginForm />
    </Card>
  )
}
