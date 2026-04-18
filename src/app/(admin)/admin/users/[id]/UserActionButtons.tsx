'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ShieldOff, ShieldCheck, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { createClient } from '@/lib/supabase/client'
import type { KYCStatus } from '@/types'

interface UserActionButtonsProps {
  userId: string
  isActive: boolean
  kycStatus: KYCStatus
}

type ActionType = 'freeze' | 'unfreeze' | 'reset_kyc'

const ACTION_META: Record<ActionType, { label: string; confirmLabel: string; description: string; variant: 'destructive' | 'secondary' }> = {
  freeze: {
    label: 'Freeze account',
    confirmLabel: 'Freeze',
    description: 'This will prevent the user from logging in or making transactions. You can unfreeze them at any time.',
    variant: 'destructive',
  },
  unfreeze: {
    label: 'Unfreeze account',
    confirmLabel: 'Unfreeze',
    description: 'This will restore the user\'s access to the platform.',
    variant: 'secondary',
  },
  reset_kyc: {
    label: 'Reset KYC',
    confirmLabel: 'Reset KYC',
    description: 'This will delete the user\'s latest KYC submission and reset their status to pending, forcing them to resubmit.',
    variant: 'destructive',
  },
}

export default function UserActionButtons({ userId, isActive, kycStatus }: UserActionButtonsProps) {
  const router = useRouter()
  const [pendingAction, setPendingAction] = useState<ActionType | null>(null)
  const [loading, setLoading]             = useState(false)
  const [toast, setToast]                 = useState<string | null>(null)

  function showToast(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(null), 4000)
  }

  async function executeAction(action: ActionType) {
    setLoading(true)
    try {
      const supabase = createClient()
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) throw new Error('Not authenticated')

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/admin-user-action`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ user_id: userId, action }),
        }
      )
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Action failed')

      showToast(`Action "${action}" applied successfully.`)
      setPendingAction(null)
      router.refresh()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Something went wrong'
      showToast(`Error: ${message}`)
    } finally {
      setLoading(false)
    }
  }

  const meta = pendingAction ? ACTION_META[pendingAction] : null

  return (
    <>
      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', top: 24, right: 24, zIndex: 200,
          padding: '12px 20px', borderRadius: 'var(--radius-md)',
          backgroundColor: toast.startsWith('Error') ? '#FEE2E2' : '#D1FAE5',
          color: toast.startsWith('Error') ? '#991B1B' : '#065F46',
          fontWeight: 600, fontSize: 'var(--text-sm)',
          boxShadow: 'var(--shadow-lg)',
        }}>
          {toast}
        </div>
      )}

      {/* Buttons */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        {isActive ? (
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setPendingAction('freeze')}
          >
            <ShieldOff size={14} />
            Freeze
          </Button>
        ) : (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setPendingAction('unfreeze')}
          >
            <ShieldCheck size={14} />
            Unfreeze
          </Button>
        )}

        {['submitted', 'approved', 'rejected'].includes(kycStatus) && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setPendingAction('reset_kyc')}
          >
            <RotateCcw size={14} />
            Reset KYC
          </Button>
        )}
      </div>

      {/* Confirm modal */}
      {meta && (
        <Modal
          open={!!pendingAction}
          onClose={() => !loading && setPendingAction(null)}
          title={meta.label}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', margin: 0 }}>
              {meta.description}
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPendingAction(null)}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                variant={meta.variant}
                size="sm"
                loading={loading}
                onClick={() => pendingAction && executeAction(pendingAction)}
              >
                {meta.confirmLabel}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}
