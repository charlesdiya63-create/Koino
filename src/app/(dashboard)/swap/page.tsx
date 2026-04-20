'use client'

import FormPageShell from '@/components/layout/FormPageShell'
import SwapForm from '@/components/features/trade/SwapForm'

export default function SwapPage() {
  return (
    <FormPageShell title="Swap" subtitle="Exchange between assets at the best available rate.">
      <SwapForm />
    </FormPageShell>
  )
}
