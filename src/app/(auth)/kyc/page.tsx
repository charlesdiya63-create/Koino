import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Card } from '@/components/ui/Card'
import KYCForm from '@/components/features/kyc/KYCForm'
import Logo from '@/components/layout/Logo'

export default async function KYCPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  return (
    <Card>
      <div style={{ marginBottom: 28, textAlign: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Logo size={40} href="/" />
        </div>
        <h1 style={{ fontSize: 'var(--text-xl)', fontWeight: 600, color: 'var(--color-text-primary)', margin: '12px 0 4px' }}>
          Verify your identity
        </h1>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', margin: 0 }}>
          We need to verify your identity — it takes 2 minutes and keeps everyone safe.
        </p>
      </div>
      <KYCForm userId={user.id} />
    </Card>
  )
}
