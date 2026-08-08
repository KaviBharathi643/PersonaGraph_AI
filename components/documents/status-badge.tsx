'use client';

import * as React from 'react';
import { cn } from '@/lib/utils/cn';

export interface StatusBadgeProps {
  status: string;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className }) => {
  const styles: Record<string, string> = {
    pending: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30',
    parsed: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
    categorized: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
    embedded: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30',
    completed: 'bg-green-500/10 text-green-400 border-green-500/30',
    failed: 'bg-red-500/10 text-red-400 border-red-500/30',
    // Upload state machine
    UPLOADING: 'bg-brand-500/10 text-brand-400 border-brand-500/30 animate-pulse',
    OPTIMIZING: 'bg-purple-500/10 text-purple-400 border-purple-500/30 animate-pulse',
    STORING: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30 animate-pulse',
    COMPLETED: 'bg-green-500/10 text-green-400 border-green-500/30',
  };

  const formattedStatus = status.charAt(0).toUpperCase() + status.slice(1);

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold border tracking-wide uppercase',
        styles[status] || 'bg-gray-500/10 text-gray-400 border-gray-500/30',
        className
      )}
    >
      {formattedStatus}
    </span>
  );
};
