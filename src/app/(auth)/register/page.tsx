import { Card } from '@/components/ui/Card'
import RegisterForm from '@/components/features/auth/RegisterForm'
import Logo from '@/components/layout/Logo'

export default function RegisterPage() {
  return (
    <Card>
      <div style={{ marginBottom: 32, textAlign: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Logo size={40} href="/" />
        </div>
        <h1
          style={{
            fontSize: 'var(--text-xl)',
            fontWeight: 600,
            color: 'var(--color-text-primary)',
            margin: '12px 0 4px',
          }}
        >
          Create your account
        </h1>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', margin: 0 }}>
          Let&apos;s get you set up. This takes about 4 minutes.
        </p>
      </div>
      <RegisterForm />
    </Card>
  )
}
