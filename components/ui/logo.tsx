'use client';

import * as React from 'react';
import Link from 'next/link';
import { Network } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import { ROUTES } from '@/lib/constants/routes';

export interface LogoProps {
  className?: string;
  showText?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const Logo: React.FC<LogoProps> = ({
  className,
  showText = true,
  size = 'md',
}) => {
  const iconSizes = {
    sm: 'w-5 h-5',
    md: 'w-6 h-6',
    lg: 'w-8 h-8',
  };

  const textSizes = {
    sm: 'text-base',
    md: 'text-lg',
    lg: 'text-2xl',
  };

  return (
    <Link
      href={ROUTES.APP.DASHBOARD}
      className={cn('inline-flex items-center gap-2.5 group select-none', className)}
    >
      <div className="relative flex items-center justify-center p-2 rounded-xl bg-gradient-to-tr from-brand-600 to-cyan-500 text-white shadow-lg shadow-brand-glow group-hover:scale-105 transition-transform duration-200">
        <Network className={iconSizes[size]} />
      </div>
      {showText && (
        <div className="flex flex-col">
          <span
            className={cn(
              'font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-gray-200 to-brand-400',
              textSizes[size]
            )}
          >
            PersonaGraph <span className="text-cyan-400">AI</span>
          </span>
        </div>
      )}
    </Link>
  );
};
