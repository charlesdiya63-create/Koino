import { type NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { updateSession } from '@/lib/supabase/middleware'

// Routes that never require auth
const PUBLIC_ROUTES = ['/', '/login', '/register']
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

  // Always allow webhooks
  if (pathname.startsWith('/api/webhooks')) return NextResponse.next()

  // Unauthenticated → login (except public routes)
  if (!user && !isPublic(pathname)) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  // Authenticated users away from public auth pages → dashboard
  if (user && (pathname === '/login' || pathname === '/register')) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  // For authenticated users on protected routes, check KYC state
  if (user && !isPublic(pathname) && !isKycRoute(pathname)) {
    const profile = await fetchProfile(user.id, request)

    if (profile) {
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

    // Admin-only routes
    if (pathname.startsWith('/admin')) {
      const profile = await fetchProfile(user.id, request)
      if (!profile || profile.role !== 'admin') {
        return redirectTo(request, '/dashboard')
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
