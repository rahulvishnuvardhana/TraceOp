import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'

const PROTECTED = ['/dashboard', '/jobs', '/faculty', '/research', '/professors', '/coop', '/resume', '/onboarding']
const AUTH_PAGES = ['/login', '/signup', '/forgot-password']

export async function middleware(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  // If Supabase is not configured, do not gate anything (local fallback).
  if (!url || !anon) return NextResponse.next()

  let response = NextResponse.next({ request })
  const supabase = createServerClient(url, anon, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })

  // IMPORTANT: getUser refreshes the session and revalidates the token.
  const { data: { user } } = await supabase.auth.getUser()
  const path = request.nextUrl.pathname
  const matches = (list: string[]) => list.some(p => path === p || path.startsWith(p + '/'))

  if (!user && matches(PROTECTED)) {
    const redirect = request.nextUrl.clone()
    redirect.pathname = '/login'
    redirect.search = `?redirect=${encodeURIComponent(path)}`
    return NextResponse.redirect(redirect)
  }

  if (user && matches(AUTH_PAGES)) {
    const redirect = request.nextUrl.clone()
    redirect.pathname = '/dashboard'
    redirect.search = ''
    return NextResponse.redirect(redirect)
  }

  return response
}

export const config = {
  // Run on pages only: skip api routes (they gate themselves) and static assets.
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png|robots.txt|sitemap.xml|manifest.webmanifest|sw.js|.*\\.(?:png|jpg|jpeg|svg|webp)).*)',
  ],
}
