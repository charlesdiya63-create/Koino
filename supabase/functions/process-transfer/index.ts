// Deploy: supabase functions deploy process-transfer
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

    const { recipient_username, asset, amount } = await req.json()
    if (!recipient_username || !asset || !amount || amount <= 0) {
      return json({ error: 'Invalid parameters' }, 400)
    }

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Resolve recipient
    const { data: recipient } = await supabaseAdmin
      .from('profiles')
      .select('id, display_name, avatar_url, is_active')
      .ilike('username', recipient_username)
      .single()

    if (!recipient) return json({ error: 'User not found', code: 'RECIPIENT_NOT_FOUND' }, 404)
    if (!recipient.is_active) return json({ error: 'This user cannot receive transfers at this time' }, 400)
    if (recipient.id === user.id) return json({ error: "You can't send to yourself" }, 400)

    // Execute atomic transfer
    const { data: txId, error: txError } = await supabaseAdmin.rpc('perform_transfer', {
      p_sender_id:    user.id,
      p_recipient_id: recipient.id,
      p_asset:        asset.toUpperCase(),
      p_amount:       amount,
    })

    if (txError) {
      const msg = txError.message
      if (msg.includes('insufficient_balance'))      return json({ error: 'Insufficient balance' }, 400)
      if (msg.includes('recipient_wallet_not_found')) return json({ error: 'Recipient has no wallet for this asset' }, 400)
      if (msg.includes('cannot_send_to_self'))        return json({ error: "You can't send to yourself" }, 400)
      throw txError
    }

    return json({
      transaction_id:       txId,
      recipient_display_name: recipient.display_name ?? recipient_username,
      recipient_avatar_url:   recipient.avatar_url,
    })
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
