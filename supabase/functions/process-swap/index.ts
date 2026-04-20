// Deploy: supabase functions deploy process-swap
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

    // Authenticate user
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    )
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return json({ error: 'Unauthorized' }, 401)

    const { from_asset, from_amount, to_asset } = await req.json()

    if (!from_asset || !to_asset || !from_amount || from_amount <= 0) {
      return json({ error: 'Invalid parameters' }, 400)
    }
    if (from_asset === to_asset) return json({ error: 'Cannot swap same asset' }, 400)

    // Fetch exchange rate
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    const { data: fromRate } = await supabaseAdmin
      .from('exchange_rates')
      .select('rate')
      .eq('base_asset', from_asset.toUpperCase())
      .eq('quote_asset', 'USD')
      .single()

    const { data: toRate } = await supabaseAdmin
      .from('exchange_rates')
      .select('rate')
      .eq('base_asset', to_asset.toUpperCase())
      .eq('quote_asset', 'USD')
      .single()

    if (!fromRate || !toRate) return json({ error: 'Exchange rate unavailable' }, 503)

    const exchangeRate = Number(fromRate.rate) / Number(toRate.rate)
    const to_amount = from_amount * exchangeRate

    // Execute atomic swap via stored procedure
    const { data: txId, error: swapError } = await supabaseAdmin
      .rpc('perform_swap', {
        p_user_id: user.id,
        p_from_asset: from_asset.toUpperCase(),
        p_from_amount: from_amount,
        p_to_asset: to_asset.toUpperCase(),
        p_to_amount: to_amount,
        p_exchange_rate: exchangeRate,
      })

    if (swapError) {
      const msg = swapError.message
      if (msg.includes('insufficient_balance')) return json({ error: 'Insufficient balance' }, 400)
      if (msg.includes('wallet_not_found'))     return json({ error: 'Wallet not found' }, 400)
      throw swapError
    }

    return json({ transaction_id: txId, to_amount, exchange_rate: exchangeRate })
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
