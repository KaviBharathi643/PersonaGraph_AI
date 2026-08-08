'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Mail, Lock, LogIn } from 'lucide-react';
import { loginSchema, LoginInput } from '@/lib/validation/auth.schema';
import { loginAction } from '@/actions/auth.actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/toast';

export const LoginForm: React.FC = () => {
  const [serverError, setServerError] = React.useState<string | null>(null);
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (data: LoginInput) => {
    setServerError(null);
    const result = await loginAction(data);

    if (result && !result.success && result.error) {
      setServerError(result.error);
      toast({
        type: 'error',
        title: 'Sign In Failed',
        message: result.error,
      });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 w-full">
      {serverError && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs font-medium leading-relaxed">
          {serverError}
        </div>
      )}

      <div>
        <Label htmlFor="login-email" required>
          Email Address
        </Label>
        <Input
          id="login-email"
          type="email"
          placeholder="name@example.com"
          leftIcon={<Mail className="w-4 h-4" />}
          error={errors.email?.message}
          {...register('email')}
        />
      </div>

      <div>
        <Label htmlFor="login-password" required>
          Password
        </Label>
        <Input
          id="login-password"
          isPasswordToggleable
          placeholder="••••••••"
          leftIcon={<Lock className="w-4 h-4" />}
          error={errors.password?.message}
          {...register('password')}
        />
      </div>

      <Button
        type="submit"
        size="lg"
        className="w-full mt-2 font-semibold"
        isLoading={isSubmitting}
        rightIcon={<LogIn className="w-4 h-4" />}
      >
        Sign In to PersonaGraph
      </Button>
    </form>
  );
};
