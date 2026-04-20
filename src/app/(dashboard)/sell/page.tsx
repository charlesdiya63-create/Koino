'use client'

import FormPageShell from '@/components/layout/FormPageShell'
import SellForm from '@/components/features/trade/SellForm'

export default function SellPage() {
  return (
    <FormPageShell title="Sell crypto" subtitle="Convert your crypto to NGN and withdraw to your bank.">
      <SellForm />
    </FormPageShell>
  )
}
