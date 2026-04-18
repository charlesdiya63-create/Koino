'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { Clock } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Card } from '@/components/ui/Card'

async function fetchKYCStatus(userId: string) {
  const supabase = createClient()
  const { data } = await supabase
    .from('profiles')
    .select('kyc_status, username')
    .eq('id', userId)
    .single()
  return data
}

export default function KYCPendingPage() {
  const router = useRouter()

  // Get current user id
  const { data: userInfo } = useQuery({
    queryKey: ['current-user'],
    queryFn: async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      return user
    },
  })

  const { data: profile } = useQuery({
    queryKey: ['kyc-status', userInfo?.id],
    queryFn: () => fetchKYCStatus(userInfo!.id),
    enabled: !!userInfo?.id,
    refetchInterval: 30_000, // poll every 30 seconds
  })

  useEffect(() => {
    if (!profile) return
    if (profile.kyc_status === 'approved') {
      router.push(profile.username ? '/' : '/kyc/username')
    }
    if (profile.kyc_status === 'rejected') {
      router.push('/kyc/rejected')
    }
  }, [profile, router])

  return (
    <Card>
      <div style={{ textAlign: 'center', padding: '16px 0' }}>
        <div style={{
          width: 64, height: 64, borderRadius: '50%',
          backgroundColor: 'rgba(245,158,11,0.1)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 20px',
        }}>
          <Clock size={28} style={{ color: 'var(--color-warning)' }} />
        </div>

        <h1 style={{ fontSize: 'var(--text-xl)', fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 8 }}>
          Verification in progress
        </h1>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', lineHeight: 1.7, marginBottom: 24, maxWidth: 320, margin: '0 auto 24px' }}>
          Your identity verification is in review. We typically respond within 30 minutes during business hours.
          You&apos;ll get an email once it&apos;s done.
        </p>

        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          justifyContent: 'center',
          backgroundColor: 'var(--color-surface-elevated)',
          borderRadius: 'var(--radius-md)',
          padding: '10px 16px',
          fontSize: 'var(--text-xs)',
          color: 'var(--color-text-tertiary)',
        }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'var(--color-warning)', display: 'inline-block' }} />
          Checking for updates every 30 seconds…
        </div>
      </div>
    </Card>
  )
}
