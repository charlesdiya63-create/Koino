import { Card } from '@/components/ui/Card'
import LoginForm from '@/components/features/auth/LoginForm'
import Logo from '@/components/layout/Logo'

export default function LoginPage() {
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
          Welcome back
        </h1>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', margin: 0 }}>
          Sign in to your Koino account
        </p>
      </div>
      <LoginForm />
    </Card>
  )
}
