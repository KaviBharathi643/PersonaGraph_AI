import { User, Session } from '@supabase/supabase-js';

export interface AuthState {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
}

export interface AuthActionResult {
  success: boolean;
  error?: string;
  message?: string;
}
