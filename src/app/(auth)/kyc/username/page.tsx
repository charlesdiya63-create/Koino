import { redirect } from 'next/navigation'
import { AtSign } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { Card } from '@/components/ui/Card'
import UsernameForm from '@/components/features/auth/UsernameForm'

export default async function UsernamePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Already has a username — nothing to do here
  const { data: profile } = await supabase
    .from('profiles')
    .select('username, kyc_status')
    .eq('id', user.id)
    .single()

  if (profile?.username) redirect('/')
  if (profile?.kyc_status !== 'approved') redirect('/kyc/pending')

  return (
    <Card>
      <div style={{ marginBottom: 28, textAlign: 'center' }}>
        <div style={{
          width: 56, height: 56, borderRadius: '50%',
          backgroundColor: 'rgba(20,184,166,0.1)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 16px',
        }}>
          <AtSign size={24} style={{ color: 'var(--color-primary)' }} />
        </div>
        <h1 style={{ fontSize: 'var(--text-xl)', fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 8 }}>
          You&apos;re verified 🎉
        </h1>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', margin: 0, lineHeight: 1.6 }}>
          One last thing — choose a @username so friends can send you crypto instantly.
        </p>
      </div>
      <UsernameForm />
    </Card>
  )
}
