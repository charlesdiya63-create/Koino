// Deploy: supabase functions deploy admin-user-action
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

type UserAction = 'freeze' | 'unfreeze' | 'reset_kyc'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    // ── 1. Authenticate ───────────────────────────────────────────
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return json({ error: 'Unauthorized' }, 401)

    const supabaseUser = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    )
    const { data: { user }, error: authError } = await supabaseUser.auth.getUser()
    if (authError || !user) return json({ error: 'Unauthorized' }, 401)

    // ── 2. Verify admin role ──────────────────────────────────────
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    const { data: callerProfile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (!callerProfile || callerProfile.role !== 'admin') {
      return json({ error: 'Forbidden' }, 403)
    }

    // ── 3. Parse body ─────────────────────────────────────────────
    const { user_id, action }: { user_id: string; action: UserAction } = await req.json()

    if (!user_id || !action) {
      return json({ error: 'Missing required fields: user_id, action' }, 400)
    }
    const VALID_ACTIONS: UserAction[] = ['freeze', 'unfreeze', 'reset_kyc']
    if (!VALID_ACTIONS.includes(action)) {
      return json({ error: `action must be one of: ${VALID_ACTIONS.join(', ')}` }, 400)
    }

    // Prevent admin from acting on themselves
    if (user_id === user.id) {
      return json({ error: 'Cannot perform this action on your own account' }, 400)
    }

    // ── 4. Fetch target profile ───────────────────────────────────
    const { data: targetProfile, error: profileFetchErr } = await supabase
      .from('profiles')
      .select('id, role, is_active, kyc_status')
      .eq('id', user_id)
      .single()

    if (profileFetchErr || !targetProfile) return json({ error: 'User not found' }, 404)

    // Prevent acting on other admins
    if (targetProfile.role === 'admin') {
      return json({ error: 'Cannot perform this action on an admin account' }, 403)
    }

    const now = new Date().toISOString()
    let logAction = ''
    let logDetails: Record<string, unknown> = {}

    // ── 5. Execute action ─────────────────────────────────────────
    if (action === 'freeze') {
      const { error } = await supabase
        .from('profiles')
        .update({ is_active: false, updated_at: now })
        .eq('id', user_id)
      if (error) throw error
      logAction = 'user_freeze'
      logDetails = { previous_status: targetProfile.is_active }
    }

    else if (action === 'unfreeze') {
      const { error } = await supabase
        .from('profiles')
        .update({ is_active: true, updated_at: now })
        .eq('id', user_id)
      if (error) throw error
      logAction = 'user_unfreeze'
      logDetails = { previous_status: targetProfile.is_active }
    }

    else if (action === 'reset_kyc') {
      // Delete the most recent KYC submission
      const { data: latestSub } = await supabase
        .from('kyc_submissions')
        .select('id')
        .eq('user_id', user_id)
        .order('submitted_at', { ascending: false })
        .limit(1)
        .single()

      if (latestSub) {
        const { error: deleteErr } = await supabase
          .from('kyc_submissions')
          .delete()
          .eq('id', latestSub.id)
        if (deleteErr) throw deleteErr
      }

      // Reset profile KYC status
      const { error } = await supabase
        .from('profiles')
        .update({
          kyc_status: 'pending',
          kyc_rejection_reason: null,
          updated_at: now,
        })
        .eq('id', user_id)
      if (error) throw error

      logAction = 'kyc_reset'
      logDetails = {
        previous_kyc_status: targetProfile.kyc_status,
        deleted_submission_id: latestSub?.id ?? null,
      }
    }

    // ── 6. Log action ─────────────────────────────────────────────
    await supabase.from('admin_logs').insert({
      admin_id: user.id,
      action: logAction,
      target_user_id: user_id,
      details: logDetails,
    })

    return json({ success: true, action })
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
