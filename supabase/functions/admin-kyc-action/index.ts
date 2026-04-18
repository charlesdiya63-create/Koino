// Deploy: supabase functions deploy admin-kyc-action
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    // ── 1. Authenticate calling user ─────────────────────────────
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return json({ error: 'Unauthorized' }, 401)

    const supabaseUser = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    )
    const { data: { user }, error: authError } = await supabaseUser.auth.getUser()
    if (authError || !user) return json({ error: 'Unauthorized' }, 401)

    // ── 2. Verify caller is admin ─────────────────────────────────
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

    // ── 3. Parse request body ─────────────────────────────────────
    const { submission_id, action, rejection_reason } = await req.json()

    if (!submission_id || !action) {
      return json({ error: 'Missing required fields: submission_id, action' }, 400)
    }
    if (!['approve', 'reject'].includes(action)) {
      return json({ error: 'action must be "approve" or "reject"' }, 400)
    }
    if (action === 'reject' && (!rejection_reason || rejection_reason.trim().length < 20)) {
      return json({ error: 'rejection_reason must be at least 20 characters' }, 400)
    }

    // ── 4. Fetch the submission ───────────────────────────────────
    const { data: submission, error: fetchErr } = await supabase
      .from('kyc_submissions')
      .select('id, user_id, status')
      .eq('id', submission_id)
      .single()

    if (fetchErr || !submission) return json({ error: 'Submission not found' }, 404)
    if (submission.status !== 'pending') {
      return json({ error: `Submission is already ${submission.status}` }, 409)
    }

    const newStatus = action === 'approve' ? 'approved' : 'rejected'
    const now = new Date().toISOString()

    // ── 5. Update kyc_submissions ─────────────────────────────────
    const { error: submissionErr } = await supabase
      .from('kyc_submissions')
      .update({
        status: newStatus,
        reviewed_by: user.id,
        reviewed_at: now,
        ...(action === 'reject' ? { rejection_reason: rejection_reason.trim() } : {}),
      })
      .eq('id', submission_id)

    if (submissionErr) throw submissionErr

    // ── 6. Update profiles.kyc_status ────────────────────────────
    // The DB trigger on_kyc_approved will automatically call init_user_wallets
    // when kyc_status transitions to 'approved'.
    const { error: profileErr } = await supabase
      .from('profiles')
      .update({
        kyc_status: newStatus,
        ...(action === 'reject' ? { kyc_rejection_reason: rejection_reason.trim() } : {}),
        updated_at: now,
      })
      .eq('id', submission.user_id)

    if (profileErr) throw profileErr

    // ── 7. Insert admin log ───────────────────────────────────────
    await supabase.from('admin_logs').insert({
      admin_id: user.id,
      action: `kyc_${action}`,
      target_user_id: submission.user_id,
      details: {
        submission_id,
        ...(action === 'reject' ? { rejection_reason: rejection_reason.trim() } : {}),
      },
    })

    return json({ success: true, status: newStatus })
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
