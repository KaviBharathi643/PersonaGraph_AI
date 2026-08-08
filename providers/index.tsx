'use client';

import * as React from 'react';
import { ToastProvider } from '@/components/ui/toast';

export interface ProvidersProps {
  children: React.ReactNode;
}

/**
 * Centralized Application Providers.
 * Hierarchy configured for minimal refactoring when adding future providers (React Query, Analytics, etc.).
 */
export const Providers: React.FC<ProvidersProps> = ({ children }) => {
  return <ToastProvider>{children}</ToastProvider>;
};
