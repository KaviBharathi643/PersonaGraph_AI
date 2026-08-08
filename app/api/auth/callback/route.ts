import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { ROUTES } from '@/lib/constants/routes';
import { logger } from '@/lib/logger/logger';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next') ?? ROUTES.APP.DASHBOARD;

  if (code) {
    const supabase = createServerSupabaseClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      logger.info('OAuth exchange successful', { module: 'AuthCallback' });
      return NextResponse.redirect(`${origin}${next}`);
    }

    logger.error('OAuth exchange failed', {
      module: 'AuthCallback',
      errorCode: error.code,
    });
  }

  return NextResponse.redirect(`${origin}${ROUTES.AUTH.LOGIN}?error=auth_failed`);
}
