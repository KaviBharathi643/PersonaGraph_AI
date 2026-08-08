'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { signInWithGoogleAction } from '@/actions/auth.actions';
import { useToast } from '@/components/ui/toast';

export const OAuthButtons: React.FC = () => {
  const [isLoading, setIsLoading] = React.useState(false);
  const { toast } = useToast();

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    try {
      const res = await signInWithGoogleAction();
      if (res && !res.success && res.error) {
        toast({ type: 'error', title: 'OAuth Error', message: res.error });
        setIsLoading(false);
      }
    } catch {
      toast({
        type: 'error',
        title: 'Authentication Error',
        message: 'Failed to initiate Google OAuth login.',
      });
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full">
      <Button
        type="button"
        variant="secondary"
        size="lg"
        className="w-full font-medium border-surface-border text-foreground hover:bg-gray-800/80"
        isLoading={isLoading}
        onClick={handleGoogleSignIn}
        leftIcon={
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path
              fill="#EA4335"
              d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.2 9 5 12 5z"
            />
            <path
              fill="#4285F4"
              d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"
            />
            <path
              fill="#FBBC05"
              d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.9 7.3C.7 9.7 0 12.3 0 15s.7 5.3 1.9 7.7l3.7-2.9z"
            />
            <path
              fill="#34A853"
              d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.2-6.4-5.2L1.9 16C3.7 19.7 7.5 23 12 23z"
            />
          </svg>
        }
      >
        Continue with Google
      </Button>
    </div>
  );
};
