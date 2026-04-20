'use client'

import FormPageShell from '@/components/layout/FormPageShell'
import SendForm from '@/components/features/trade/SendForm'

export default function SendPage() {
  return (
    <FormPageShell title="Send" subtitle="Withdraw crypto to an external wallet address.">
      <SendForm />
    </FormPageShell>
  )
}
