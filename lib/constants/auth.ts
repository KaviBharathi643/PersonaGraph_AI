/**
 * Authentication & Session Constants.
 */
export const AUTH_PROVIDERS = {
  GOOGLE: 'google',
} as const;

export const COOKIE_NAMES = {
  SUPABASE_AUTH_TOKEN: 'sb-auth-token',
} as const;

export const AUTH_MESSAGES = {
  SIGNUP_SUCCESS: 'Account created successfully! Welcome to PersonaGraph AI.',
  LOGIN_SUCCESS: 'Welcome back!',
  LOGOUT_SUCCESS: 'You have been logged out.',
} as const;
