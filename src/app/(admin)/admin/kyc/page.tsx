'use client'

import { useState, useEffect, useCallback } from 'react'
import { Clock, CheckCircle2, Inbox } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import KYCReviewCard from '@/components/features/admin/KYCReviewCard'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import type { KYCSubmission } from '@/types'

type SubmissionWithEmail = KYCSubmission & { user_email?: string }

export default function AdminKYCPage() {
  const [submissions, setSubmissions]     = useState<SubmissionWithEmail[]>([])
  const [selected, setSelected]           = useState<SubmissionWithEmail | null>(null)
  const [loading, setLoading]             = useState(true)
  const [removingId, setRemovingId]       = useState<string | null>(null)

  const fetchSubmissions = useCallback(async () => {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('kyc_submissions')
      .select('*')
      .eq('status', 'pending')
      .order('submitted_at', { ascending: true })

    if (error) { console.error(error); return }

    // Enrich with user emails via profiles (admins can read all via RLS policy)
    const enriched = await Promise.all(
      (data ?? []).map(async (sub) => {
        const { data: p } = await supabase
          .from('profiles')
          .select('username, display_name')
          .eq('id', sub.user_id)
          .single()
        return {
          ...sub,
          user_email: p?.display_name ?? p?.username ?? sub.user_id.slice(0, 8),
        } as SubmissionWithEmail
      })
    )

    setSubmissions(enriched)
    // Auto-select first if none selected
    if (!selected && enriched.length > 0) setSelected(enriched[0])
    setLoading(false)
  }, [selected])

  useEffect(() => { fetchSubmissions() }, [fetchSubmissions])

  async function handleAction(
    submissionId: string,
    action: 'approve' | 'reject',
    rejectionReason?: string
  ) {
    const supabase = createClient()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) throw new Error('Not authenticated')

    const res = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/admin-kyc-action`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          submission_id: submissionId,
          action,
          rejection_reason: rejectionReason,
        }),
      }
    )

    const data = await res.json()
    if (!res.ok) throw new Error(data.error ?? 'Action failed')

    // Slide the submission out of the list
    setRemovingId(submissionId)
    await new Promise((r) => setTimeout(r, 300))
    setSubmissions((prev) => {
      const remaining = prev.filter((s) => s.id !== submissionId)
      setSelected(remaining[0] ?? null)
      return remaining
    })
    setRemovingId(null)
  }

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--color-text-primary)', margin: '0 0 6px' }}>
          KYC Queue
        </h1>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', margin: 0 }}>
          Review pending identity verifications — oldest first
        </p>
      </div>

      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 24 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[1, 2, 3].map((i) => <Skeleton key={i} style={{ height: 80, borderRadius: 'var(--radius-md)' }} />)}
          </div>
          <Skeleton style={{ height: 500, borderRadius: 'var(--radius-lg)' }} />
        </div>
      ) : submissions.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: '80px 24px',
          backgroundColor: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-lg)',
        }}>
          <div style={{
            width: 64, height: 64, borderRadius: '50%',
            backgroundColor: 'rgba(20,184,166,0.1)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 16px',
          }}>
            <CheckCircle2 size={28} style={{ color: 'var(--color-primary)' }} />
          </div>
          <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--color-text-primary)', margin: '0 0 8px' }}>
            All clear!
          </h2>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', margin: 0 }}>
            No pending KYC submissions to review.
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 24, alignItems: 'start' }}>
          {/* Left panel — submission list */}
          <div style={{
            backgroundColor: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-lg)',
            overflow: 'hidden',
          }}>
            <div style={{
              padding: '14px 16px',
              borderBottom: '1px solid var(--color-border)',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            }}>
              <span style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--color-text-primary)' }}>
                Pending
              </span>
              <Badge variant="warning">{submissions.length}</Badge>
            </div>
            <div>
              {submissions.map((sub) => {
                const isSelected = selected?.id === sub.id
                const isRemoving = removingId === sub.id
                return (
                  <button
                    key={sub.id}
                    onClick={() => setSelected(sub)}
                    style={{
                      display: 'block', width: '100%', textAlign: 'left',
                      padding: '14px 16px',
                      borderBottom: '1px solid var(--color-border)',
                      backgroundColor: isSelected ? 'var(--color-primary-light)' : 'transparent',
                      border: 'none', cursor: 'pointer',
                      opacity: isRemoving ? 0 : 1,
                      transform: isRemoving ? 'translateX(-20px)' : 'none',
                      transition: 'opacity 0.3s ease, transform 0.3s ease, background-color var(--transition-fast)',
                    }}
                  >
                    <div style={{
                      fontWeight: 600, fontSize: 'var(--text-sm)',
                      color: isSelected ? 'var(--color-primary)' : 'var(--color-text-primary)',
                      marginBottom: 4,
                    }}>
                      {sub.full_name ?? sub.user_email ?? 'Unknown'}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Badge variant="neutral">
                        {sub.id_type?.replace('_', ' ') ?? 'ID'}
                      </Badge>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)' }}>
                        <Clock size={10} />
                        {new Date(sub.submitted_at).toLocaleDateString()}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Right panel — review card */}
          {selected ? (
            <div style={{
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-lg)',
              padding: '28px',
            }}>
              <KYCReviewCard
                key={selected.id}
                submission={selected}
                onAction={handleAction}
              />
            </div>
          ) : (
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              minHeight: 300,
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-lg)',
              color: 'var(--color-text-tertiary)',
              flexDirection: 'column', gap: 12,
            }}>
              <Inbox size={32} />
              <span style={{ fontSize: 'var(--text-sm)' }}>Select a submission</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
