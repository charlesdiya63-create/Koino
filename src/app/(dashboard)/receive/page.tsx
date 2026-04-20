'use client'

import FormPageShell from '@/components/layout/FormPageShell'
import ReceiveCard from '@/components/features/wallet/ReceiveCard'

export default function ReceivePage() {
  return (
    <FormPageShell title="Receive" subtitle="Share your deposit address to receive crypto.">
      <ReceiveCard />
    </FormPageShell>
  )
}
