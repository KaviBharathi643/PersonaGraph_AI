'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { User, Mail, Lock, Briefcase, UserPlus } from 'lucide-react';
import { signupSchema, SignupInput } from '@/lib/validation/auth.schema';
import { signupAction } from '@/actions/auth.actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/toast';

export const SignupForm: React.FC = () => {
  const [serverError, setServerError] = React.useState<string | null>(null);
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupInput>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      headline: '',
    },
  });

  const onSubmit = async (data: SignupInput) => {
    setServerError(null);
    const result = await signupAction(data);

    if (result && !result.success && result.error) {
      setServerError(result.error);
      toast({
        type: 'error',
        title: 'Registration Failed',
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
        <Label htmlFor="signup-name" required>
          Full Name
        </Label>
        <Input
          id="signup-name"
          placeholder="Alex Mercer"
          leftIcon={<User className="w-4 h-4" />}
          error={errors.fullName?.message}
          {...register('fullName')}
        />
      </div>

      <div>
        <Label htmlFor="signup-email" required>
          Email Address
        </Label>
        <Input
          id="signup-email"
          type="email"
          placeholder="alex@example.com"
          leftIcon={<Mail className="w-4 h-4" />}
          error={errors.email?.message}
          {...register('email')}
        />
      </div>

      <div>
        <Label htmlFor="signup-headline">Headline / Professional Title</Label>
        <Input
          id="signup-headline"
          placeholder="Senior AI Research Engineer"
          leftIcon={<Briefcase className="w-4 h-4" />}
          error={errors.headline?.message}
          {...register('headline')}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="signup-password" required>
            Password
          </Label>
          <Input
            id="signup-password"
            isPasswordToggleable
            placeholder="••••••••"
            leftIcon={<Lock className="w-4 h-4" />}
            error={errors.password?.message}
            {...register('password')}
          />
        </div>

        <div>
          <Label htmlFor="signup-confirm-password" required>
            Confirm Password
          </Label>
          <Input
            id="signup-confirm-password"
            isPasswordToggleable
            placeholder="••••••••"
            leftIcon={<Lock className="w-4 h-4" />}
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />
        </div>
      </div>

      <Button
        type="submit"
        size="lg"
        className="w-full mt-3 font-semibold"
        isLoading={isSubmitting}
        rightIcon={<UserPlus className="w-4 h-4" />}
      >
        Create PersonaGraph Account
      </Button>
    </form>
  );
};
