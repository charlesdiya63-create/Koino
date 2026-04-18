import { redirect } from 'next/navigation'
import Link from 'next/link'
import { XCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'

export default async function KYCRejectedPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Get latest rejection reason
  const { data: submission } = await supabase
    .from('kyc_submissions')
    .select('rejection_reason, submitted_at')
    .eq('user_id', user.id)
    .order('submitted_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  return (
    <Card>
      <div style={{ textAlign: 'center', padding: '16px 0' }}>
        <div style={{
          width: 64, height: 64, borderRadius: '50%',
          backgroundColor: 'rgba(239,68,68,0.1)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 20px',
        }}>
          <XCircle size={28} style={{ color: 'var(--color-error)' }} />
        </div>

        <h1 style={{ fontSize: 'var(--text-xl)', fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 8 }}>
          Verification unsuccessful
        </h1>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', lineHeight: 1.7, marginBottom: 20 }}>
          We weren&apos;t able to verify your identity. Here&apos;s what happened:
        </p>

        {submission?.rejection_reason && (
          <div style={{
            backgroundColor: 'rgba(239,68,68,0.08)',
            border: '1px solid rgba(239,68,68,0.2)',
            borderRadius: 'var(--radius-md)',
            padding: '12px 16px',
            marginBottom: 24,
            textAlign: 'left',
          }}>
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-error)', margin: 0, lineHeight: 1.6 }}>
              {submission.rejection_reason}
            </p>
          </div>
        )}

        <p style={{ color: 'var(--color-text-tertiary)', fontSize: 'var(--text-xs)', marginBottom: 24, lineHeight: 1.6 }}>
          Common issues: blurry photos, expired documents, or name mismatch. Make sure your ID is current and your selfie is well-lit.
        </p>

        <Link href="/kyc">
          <Button fullWidth>
            Update and resubmit
          </Button>
        </Link>
      </div>
    </Card>
  )
}
