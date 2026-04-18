'use client'

import { useState } from 'react'
import { CheckCircle2, XCircle, Loader2, ExternalLink, FileText, Camera } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import type { KYCSubmission } from '@/types'

interface KYCReviewCardProps {
  submission: KYCSubmission & { user_email?: string }
  onAction: (submissionId: string, action: 'approve' | 'reject', rejectionReason?: string) => Promise<void>
}

function useSignedUrl(rawUrl: string | null) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null)
  const [loading, setLoading]     = useState(false)

  async function load() {
    if (!rawUrl || signedUrl) return
    setLoading(true)
    try {
      // Extract path after the bucket name from the Supabase storage URL
      // URL format: .../storage/v1/object/public/<bucket>/<path>
      const match = rawUrl.match(/\/object\/(?:public|sign)\/[^/]+\/(.+)/)
      const path = match ? match[1] : rawUrl
      const res = await fetch(`/api/admin/signed-url?path=${encodeURIComponent(path)}&bucket=kyc-documents`)
      const data = await res.json()
      if (data.signedUrl) setSignedUrl(data.signedUrl)
      else setSignedUrl(rawUrl) // fallback
    } catch {
      setSignedUrl(rawUrl)
    } finally {
      setLoading(false)
    }
  }

  return { signedUrl, loading, load }
}

export default function KYCReviewCard({ submission, onAction }: KYCReviewCardProps) {
  const [acting, setActing]           = useState(false)
  const [rejectOpen, setRejectOpen]   = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [toast, setToast]             = useState<{ msg: string; type: 'success' | 'error' } | null>(null)

  const idUrl      = useSignedUrl(submission.id_document_url)
  const selfieUrl  = useSignedUrl(submission.selfie_url)

  // Load signed URLs on mount
  useState(() => {
    idUrl.load()
    selfieUrl.load()
  })

  function showToast(msg: string, type: 'success' | 'error') {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 4000)
  }

  async function handleApprove() {
    setActing(true)
    try {
      await onAction(submission.id, 'approve')
      showToast('KYC approved — wallets initialised.', 'success')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Action failed'
      showToast(message, 'error')
    } finally {
      setActing(false)
    }
  }

  async function handleRejectConfirm() {
    if (rejectReason.trim().length < 20) return
    setActing(true)
    try {
      await onAction(submission.id, 'reject', rejectReason.trim())
      setRejectOpen(false)
      showToast('KYC rejected.', 'success')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Action failed'
      showToast(message, 'error')
    } finally {
      setActing(false)
    }
  }

  const idTypeLabel: Record<string, string> = {
    national_id: 'National ID',
    passport: 'Passport',
    drivers_license: "Driver's License",
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', top: 24, right: 24, zIndex: 200,
          padding: '12px 20px', borderRadius: 'var(--radius-md)',
          backgroundColor: toast.type === 'success' ? '#D1FAE5' : '#FEE2E2',
          color: toast.type === 'success' ? '#065F46' : '#991B1B',
          fontWeight: 600, fontSize: 'var(--text-sm)',
          boxShadow: 'var(--shadow-lg)',
        }}>
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div>
        <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--color-text-primary)', margin: '0 0 4px' }}>
          {submission.full_name ?? 'Unknown'}
        </h2>
        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', margin: 0 }}>
          {submission.user_email ?? submission.user_id} ·{' '}
          Submitted {new Date(submission.submitted_at).toLocaleString()}
        </p>
      </div>

      {/* Document images — side by side */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <ImageFrame
          label="ID Document"
          icon={<FileText size={16} />}
          url={idUrl.signedUrl}
          loading={idUrl.loading}
          rawUrl={submission.id_document_url}
        />
        <ImageFrame
          label="Selfie"
          icon={<Camera size={16} />}
          url={selfieUrl.signedUrl}
          loading={selfieUrl.loading}
          rawUrl={submission.selfie_url}
        />
      </div>

      {/* Data fields */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
        gap: 12,
        backgroundColor: 'var(--color-surface-elevated)',
        borderRadius: 'var(--radius-md)', padding: '16px 20px',
      }}>
        <Field label="ID Type"         value={idTypeLabel[submission.id_type ?? ''] ?? submission.id_type ?? '—'} />
        <Field label="ID Number"       value={submission.id_number ?? '—'} />
        <Field label="Full Name"       value={submission.full_name ?? '—'} />
        <Field label="Date of Birth"   value={submission.date_of_birth ?? '—'} />
        <Field label="Submission ID"   value={submission.id.slice(0, 8) + '…'} />
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: 12 }}>
        <Button
          variant="primary"
          onClick={handleApprove}
          loading={acting}
          disabled={acting}
          style={{ flex: 1 }}
        >
          <CheckCircle2 size={16} />
          Approve
        </Button>
        <Button
          variant="destructive"
          onClick={() => setRejectOpen(true)}
          disabled={acting}
          style={{ flex: 1 }}
        >
          <XCircle size={16} />
          Reject
        </Button>
      </div>

      {/* Reject modal */}
      <Modal open={rejectOpen} onClose={() => setRejectOpen(false)} title="Reject KYC submission">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', margin: 0 }}>
            Provide a reason for rejection. The user will see this message and can resubmit.
          </p>
          <div>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Describe what was wrong — e.g. 'The ID document is blurry and unreadable. Please upload a clear photo.'"
              rows={4}
              style={{
                width: '100%', boxSizing: 'border-box',
                padding: '10px 12px',
                backgroundColor: 'var(--color-surface-elevated)',
                border: `1px solid ${rejectReason.trim().length > 0 && rejectReason.trim().length < 20 ? 'var(--color-error)' : 'var(--color-border)'}`,
                borderRadius: 'var(--radius-md)',
                color: 'var(--color-text-primary)',
                fontSize: 'var(--text-sm)',
                resize: 'vertical',
                outline: 'none',
              }}
            />
            <p style={{ fontSize: 'var(--text-xs)', color: rejectReason.trim().length < 20 ? 'var(--color-text-tertiary)' : 'var(--color-success)', margin: '4px 0 0' }}>
              {rejectReason.trim().length} / 20 characters minimum
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setRejectOpen(false)} size="sm">
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={rejectReason.trim().length < 20 || acting}
              loading={acting}
              onClick={handleRejectConfirm}
            >
              Confirm rejection
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

function ImageFrame({
  label, icon, url, loading, rawUrl,
}: {
  label: string
  icon: React.ReactNode
  url: string | null
  loading: boolean
  rawUrl: string
}) {
  return (
    <div>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 6,
        marginBottom: 8,
        fontSize: 'var(--text-xs)', fontWeight: 600,
        color: 'var(--color-text-tertiary)',
        textTransform: 'uppercase', letterSpacing: '0.05em',
      }}>
        {icon}
        {label}
      </div>
      <div style={{
        width: '100%', aspectRatio: '4/3',
        backgroundColor: 'var(--color-surface-elevated)',
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--color-border)',
        overflow: 'hidden', position: 'relative',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        {loading ? (
          <Loader2 size={24} style={{ color: 'var(--color-text-tertiary)', animation: 'spin 1s linear infinite' }} />
        ) : url ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt={label}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
            />
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                position: 'absolute', bottom: 8, right: 8,
                backgroundColor: 'rgba(0,0,0,0.6)',
                color: '#fff', borderRadius: 'var(--radius-sm)',
                padding: '4px 6px',
                display: 'flex', alignItems: 'center', gap: 4,
                fontSize: 11,
              }}
            >
              <ExternalLink size={11} />
              Open
            </a>
          </>
        ) : (
          <div style={{ textAlign: 'center', color: 'var(--color-text-tertiary)', fontSize: 'var(--text-xs)' }}>
            <div>No preview</div>
            <a href={rawUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-primary)' }}>
              Open link
            </a>
          </div>
        )}
      </div>
    </div>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', fontWeight: 600, marginBottom: 2 }}>
        {label}
      </div>
      <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)', fontWeight: 500 }}>
        {value}
      </div>
    </div>
  )
}
