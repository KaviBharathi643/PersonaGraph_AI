import * as React from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { SignupForm } from '@/components/auth/signup-form';
import { OAuthButtons } from '@/components/auth/oauth-buttons';
import { ROUTES } from '@/lib/constants/routes';

export const metadata = {
  title: 'Create Account | PersonaGraph AI',
  description: 'Create your account to start building your PersonaGraph knowledge system.',
};

export default function SignupPage() {
  return (
    <Card className="shadow-2xl border-surface-border/80">
      <div className="text-center mb-6">
        <h1 className="text-2xl font-bold text-foreground tracking-tight">Create Account</h1>
        <p className="text-xs text-gray-400 mt-1">
          Start structuring your career artifacts into an AI knowledge graph
        </p>
      </div>

      <OAuthButtons />

      <div className="relative my-6 flex items-center justify-center">
        <div className="border-t border-surface-border w-full" />
        <span className="bg-surface px-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider absolute">
          Or register with email
        </span>
      </div>

      <SignupForm />

      <div className="mt-6 text-center text-xs text-gray-400">
        Already have an account?{' '}
        <Link
          href={ROUTES.AUTH.LOGIN}
          className="text-brand-400 hover:text-brand-300 font-semibold underline underline-offset-4 transition-colors"
        >
          Sign In
        </Link>
      </div>
    </Card>
  );
}
