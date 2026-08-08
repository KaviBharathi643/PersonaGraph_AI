import * as React from 'react';
import { Spinner } from '@/components/ui/spinner';

export default function Loading() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center space-y-4">
      <Spinner size="lg" />
      <p className="text-xs font-semibold text-gray-400 tracking-wider uppercase animate-pulse">
        Initializing PersonaGraph AI...
      </p>
    </div>
  );
}
