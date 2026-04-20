import { type NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { updateSession } from '@/lib/supabase/middleware'

// Routes that never require auth
const PUBLIC_ROUTES = ['/', '/login', '/register', '/admin/login']
// KYC sub-routes — auth required but no KYC guard applied here (guards applied per-destination below)
const KYC_ROUTES = ['/kyc', '/kyc/pending', '/kyc/rejected', '/kyc/username']

function isPublic(pathname: string) {
  return PUBLIC_ROUTES.some((r) => pathname === r)
}

function isKycRoute(pathname: string) {
  return KYC_ROUTES.some((r) => pathname === r || pathname.startsWith(r + '/'))
}

export async function middleware(request: NextRequest) {
  const { supabaseResponse, user } = await updateSession(request)
  const pathname = request.nextUrl.pathname

  // Always allow webhooks and auth callbacks
  if (pathname.startsWith('/api/webhooks')) return NextResponse.next()
  if (pathname.startsWith('/auth/')) return NextResponse.next()

  // Unauthenticated → login (admin routes go to admin login, others to user login)
  if (!user && !isPublic(pathname)) {
    const url = request.nextUrl.clone()
    url.pathname = pathname.startsWith('/admin') ? '/admin/login' : '/login'
    return NextResponse.redirect(url)
  }

  // Authenticated users away from public auth pages → dashboard
  if (user && (pathname === '/login' || pathname === '/register')) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  // Authenticated users on admin login → bounce to /admin if admin, /dashboard otherwise
  if (user && pathname === '/admin/login') {
    const profile = await fetchProfile(user.id, request)
    const url = request.nextUrl.clone()
    url.pathname = profile?.role === 'admin' ? '/admin' : '/dashboard'
    return NextResponse.redirect(url)
  }

  // For authenticated users on protected routes, check role + KYC state
  if (user && !isPublic(pathname) && !isKycRoute(pathname)) {
    const profile = await fetchProfile(user.id, request)

    // ── Admin users ───────────────────────────────────────────────
    // Admins skip all KYC checks. Non-admins are forced to re-auth at /admin/login.
    if (pathname.startsWith('/admin')) {
      if (!profile || profile.role !== 'admin') {
        // Sign them out of the non-admin session and send to admin login
        return redirectTo(request, '/admin/login')
      }
      // Admin is verified — allow through without any KYC gate
      return supabaseResponse
    }

    // ── Regular users — enforce KYC gate ─────────────────────────
    if (profile && profile.role !== 'admin') {
      const { kyc_status, username } = profile

      // Not yet submitted → start KYC
      if (!kyc_status || kyc_status === 'pending') {
        return redirectTo(request, '/kyc')
      }
      // Submitted, waiting for review
      if (kyc_status === 'submitted') {
        return redirectTo(request, '/kyc/pending')
      }
      // Rejected → let them resubmit
      if (kyc_status === 'rejected') {
        return redirectTo(request, '/kyc/rejected')
      }
      // Approved but no username yet
      if (kyc_status === 'approved' && !username) {
        return redirectTo(request, '/kyc/username')
      }
    }
  }

  return supabaseResponse
}

function redirectTo(request: NextRequest, pathname: string) {
  const url = request.nextUrl.clone()
  url.pathname = pathname
  return NextResponse.redirect(url)
}

async function fetchProfile(userId: string, request: NextRequest) {
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: () => {},
      },
    }
  )

  const { data } = await supabase
    .from('profiles')
    .select('kyc_status, username, role')
    .eq('id', userId)
    .single()

  return data
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
