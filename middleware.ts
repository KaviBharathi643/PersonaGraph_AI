import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { env } from '@/lib/config/env';
import { ROUTES } from '@/lib/constants/routes';

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({ name, value, ...options });
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          response.cookies.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({ name, value: '', ...options });
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          response.cookies.set({ name, value: '', ...options });
        },
      },
    }
  );

  const {
    data: { session },
  } = await supabase.auth.getSession();

  const pathname = request.nextUrl.pathname;

  const isAuthRoute =
    pathname.startsWith(ROUTES.AUTH.LOGIN) ||
    pathname.startsWith(ROUTES.AUTH.SIGNUP);

  const isAppRoute =
    pathname.startsWith(ROUTES.APP.DASHBOARD) ||
    pathname.startsWith(ROUTES.APP.DOCUMENTS) ||
    pathname.startsWith(ROUTES.APP.TIMELINE) ||
    pathname.startsWith(ROUTES.APP.SEARCH) ||
    pathname.startsWith(ROUTES.APP.CHAT) ||
    pathname.startsWith(ROUTES.APP.PROFILE);

  if (pathname === '/') {
    return session
      ? NextResponse.redirect(new URL(ROUTES.APP.DASHBOARD, request.url))
      : NextResponse.redirect(new URL(ROUTES.AUTH.LOGIN, request.url));
  }

  if (session && isAuthRoute) {
    return NextResponse.redirect(new URL(ROUTES.APP.DASHBOARD, request.url));
  }

  if (!session && isAppRoute) {
    return NextResponse.redirect(new URL(ROUTES.AUTH.LOGIN, request.url));
  }

  return response;
}

export const config = {
  matcher: [
    '/',
    '/login',
    '/signup',
    '/dashboard/:path*',
    '/documents/:path*',
    '/timeline/:path*',
    '/search/:path*',
    '/chat/:path*',
    '/profile/:path*',
  ],
};
