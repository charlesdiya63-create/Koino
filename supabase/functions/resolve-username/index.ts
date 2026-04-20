// Deploy: supabase functions deploy resolve-username
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  const authHeader = req.headers.get('Authorization')
  if (!authHeader) return json({ error: 'Unauthorized' }, 401)

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader } } }
  )
  const { error: authError } = await supabase.auth.getUser()
  if (authError) return json({ error: 'Unauthorized' }, 401)

  const url = new URL(req.url)
  const username = url.searchParams.get('username')?.trim()
  if (!username) return json({ error: 'username param required' }, 400)

  const supabaseAdmin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  const { data } = await supabaseAdmin
    .from('profiles')
    .select('username, display_name, avatar_url')
    .ilike('username', username)
    .single()

  if (!data) return json({ error: 'User not found' }, 404)

  return json({ username: data.username, display_name: data.display_name, avatar_url: data.avatar_url })
})

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}
