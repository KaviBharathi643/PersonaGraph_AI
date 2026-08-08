import * as React from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { LoginForm } from '@/components/auth/login-form';
import { OAuthButtons } from '@/components/auth/oauth-buttons';
import { ROUTES } from '@/lib/constants/routes';

export const metadata = {
  title: 'Sign In | PersonaGraph AI',
  description: 'Sign in to access your digital identity knowledge graph.',
};

export default function LoginPage() {
  return (
    <Card className="shadow-2xl border-surface-border/80">
      <div className="text-center mb-6">
        <h1 className="text-2xl font-bold text-foreground tracking-tight">Welcome Back</h1>
        <p className="text-xs text-gray-400 mt-1">
          Access your unified career & knowledge graph
        </p>
      </div>

      <OAuthButtons />

      <div className="relative my-6 flex items-center justify-center">
        <div className="border-t border-surface-border w-full" />
        <span className="bg-surface px-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider absolute">
          Or with email
        </span>
      </div>

      <LoginForm />

      <div className="mt-6 text-center text-xs text-gray-400">
        Don&apos;t have an account?{' '}
        <Link
          href={ROUTES.AUTH.SIGNUP}
          className="text-brand-400 hover:text-brand-300 font-semibold underline underline-offset-4 transition-colors"
        >
          Create Account
        </Link>
      </div>
    </Card>
  );
}
