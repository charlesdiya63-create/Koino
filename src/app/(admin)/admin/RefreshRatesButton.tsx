'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'

export default function RefreshRatesButton() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [toast, setToast]     = useState<{ msg: string; type: 'success' | 'error' } | null>(null)

  async function refresh() {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/refresh-rates', { method: 'POST' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Refresh failed')
      setToast({ msg: `Refreshed ${data.inserted} rates from CoinGecko.`, type: 'success' })
      setTimeout(() => setToast(null), 4000)
      router.refresh()
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Refresh failed'
      setToast({ msg: message, type: 'error' })
      setTimeout(() => setToast(null), 5000)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {toast && (
        <div style={{
          position: 'fixed', top: 24, right: 24, zIndex: 300,
          padding: '12px 20px', borderRadius: 'var(--radius-md)',
          backgroundColor: toast.type === 'success' ? '#D1FAE5' : '#FEE2E2',
          color: toast.type === 'success' ? '#065F46' : '#991B1B',
          fontWeight: 600, fontSize: 'var(--text-sm)',
          boxShadow: 'var(--shadow-lg)',
          display: 'inline-flex', alignItems: 'center', gap: 8,
        }}>
          {toast.type === 'success' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
          {toast.msg}
        </div>
      )}
      <Button size="sm" variant="secondary" onClick={refresh} loading={loading}>
        <RefreshCw size={14} />
        Refresh market rates
      </Button>
    </>
  )
}
