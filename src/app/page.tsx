import { createClient } from '@/lib/supabase/server'
import Landing from '@/components/features/landing/Landing'

export const dynamic = 'force-dynamic'

export default async function RootPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // If authenticated, still show the landing page but with a
  // "Go to dashboard" CTA instead of "Sign in / Get started".
  let role: 'admin' | 'user' | null = null
  if (user) {
    const { data: profile } = await supabase
      .from('profiles').select('role').eq('id', user.id).single()
    role = (profile?.role as 'admin' | 'user' | null) ?? 'user'
  }

  return <Landing isAuthenticated={!!user} role={role} />
}
