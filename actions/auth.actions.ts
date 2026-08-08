'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { loginSchema, signupSchema, LoginInput, SignupInput } from '@/lib/validation/auth.schema';
import { getServerContainer } from '@/services/container';
import { AuthActionResult } from '@/types/auth';
import { ROUTES } from '@/lib/constants/routes';

/**
 * Server Action for User Login.
 */
export async function loginAction(formData: LoginInput): Promise<AuthActionResult> {
  const validation = loginSchema.safeParse(formData);
  if (!validation.success) {
    return {
      success: false,
      error: validation.error.errors[0]?.message || 'Invalid input details.',
    };
  }

  try {
    const container = getServerContainer();
    const authService = container.getAuthService();
    await authService.signInWithPassword(validation.data);
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Login failed';
    return { success: false, error: errorMessage };
  }

  redirect(ROUTES.APP.DASHBOARD);
}

/**
 * Server Action for User Registration.
 */
export async function signupAction(formData: SignupInput): Promise<AuthActionResult> {
  const validation = signupSchema.safeParse(formData);
  if (!validation.success) {
    return {
      success: false,
      error: validation.error.errors[0]?.message || 'Invalid registration details.',
    };
  }

  try {
    const headerList = headers();
    const host = headerList.get('host') || 'localhost:3000';
    const protocol = headerList.get('x-forwarded-proto') || 'http';
    const origin = `${protocol}://${host}`;

    const container = getServerContainer();
    const authService = container.getAuthService();
    await authService.signUp(validation.data, origin);
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Registration failed';
    return { success: false, error: errorMessage };
  }

  redirect(ROUTES.APP.DASHBOARD);
}

/**
 * Server Action for Google OAuth Sign-In.
 */
export async function signInWithGoogleAction(): Promise<AuthActionResult> {
  let authUrl: string | null = null;
  try {
    const headerList = headers();
    const host = headerList.get('host') || 'localhost:3000';
    const protocol = headerList.get('x-forwarded-proto') || 'http';
    const origin = `${protocol}://${host}`;

    const container = getServerContainer();
    const authService = container.getAuthService();
    const { url } = await authService.signInWithGoogle(origin);
    authUrl = url;
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Google OAuth failed';
    return { success: false, error: errorMessage };
  }

  if (authUrl) {
    redirect(authUrl);
  }

  return { success: false, error: 'Could not generate OAuth URL.' };
}

/**
 * Server Action for User Logout.
 */
export async function logoutAction(): Promise<void> {
  try {
    const container = getServerContainer();
    const authService = container.getAuthService();
    await authService.signOut();
  } catch {
    // Continue to redirect regardless
  }

  redirect(ROUTES.AUTH.LOGIN);
}
