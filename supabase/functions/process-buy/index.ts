// Deploy: supabase functions deploy process-buy
// Called by the Stripe webhook after payment_intent.succeeded
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  // Internal call — must supply service role key as bearer
  const authHeader = req.headers.get('Authorization')
  if (authHeader !== `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`) {
    return json({ error: 'Unauthorized' }, 401)
  }

  try {
    const { user_id, asset, crypto_amount, payment_intent_id } = await req.json()
    if (!user_id || !asset || !crypto_amount || !payment_intent_id) {
      return json({ error: 'Missing required fields' }, 400)
    }

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    await supabaseAdmin.rpc('credit_wallet', {
      p_user_id:      user_id,
      p_asset:        asset.toUpperCase(),
      p_amount:       crypto_amount,
      p_reference_id: payment_intent_id,
    })

    return json({ success: true })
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
