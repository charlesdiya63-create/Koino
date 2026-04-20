// Deploy: supabase functions deploy process-sell
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return json({ error: 'Unauthorized' }, 401)

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    )
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return json({ error: 'Unauthorized' }, 401)

    const { asset, crypto_amount } = await req.json()
    if (!asset || !crypto_amount || crypto_amount <= 0) return json({ error: 'Invalid parameters' }, 400)

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Get NGN rate
    const { data: rateRow } = await supabaseAdmin
      .from('exchange_rates')
      .select('rate')
      .eq('base_asset', asset.toUpperCase())
      .eq('quote_asset', 'NGN')
      .single()

    if (!rateRow) return json({ error: 'Exchange rate unavailable' }, 503)

    const fiat_amount = crypto_amount * Number(rateRow.rate)

    // Debit wallet and create pending sell transaction
    const { data: txId, error: txError } = await supabaseAdmin.rpc('debit_wallet_for_sell', {
      p_user_id:     user.id,
      p_asset:       asset.toUpperCase(),
      p_amount:      crypto_amount,
      p_fiat_amount: fiat_amount,
    })

    if (txError) {
      if (txError.message.includes('insufficient_balance')) return json({ error: 'Insufficient balance' }, 400)
      throw txError
    }

    // TODO: Initiate payout via Paystack / bank transfer API
    // await initiatePayout({ user_id: user.id, amount: fiat_amount, transaction_id: txId })

    return json({ transaction_id: txId, fiat_amount, exchange_rate: Number(rateRow.rate) })
  } catch (err) {
    console.error(err)
    return json({ error: 'Internal server error' }, 500)
  }
})

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}
