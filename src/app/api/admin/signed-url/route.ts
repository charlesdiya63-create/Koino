import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

/**
 * GET /api/admin/signed-url?path=<storage-path>&bucket=<bucket>
 * Returns a 1-hour signed URL for the given storage path.
 * Only accessible by admin users.
 */
export async function GET(request: NextRequest) {
  // Verify caller is authenticated admin
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (!profile || profile.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const path   = searchParams.get('path')
  const bucket = searchParams.get('bucket') ?? 'kyc-documents'

  if (!path) {
    return NextResponse.json({ error: 'path is required' }, { status: 400 })
  }

  const admin = createAdminClient()
  const { data, error } = await admin.storage
    .from(bucket)
    .createSignedUrl(path, 3600) // 1 hour

  if (error || !data) {
    return NextResponse.json({ error: 'Failed to create signed URL' }, { status: 500 })
  }

  return NextResponse.json({ signedUrl: data.signedUrl })
}
