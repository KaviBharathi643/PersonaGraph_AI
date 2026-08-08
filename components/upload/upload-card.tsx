'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { X, CheckCircle2, AlertCircle } from 'lucide-react';
import { Spinner } from '@/components/ui/spinner';
import { StatusBadge } from '@/components/documents/status-badge';
import { formatFileSize } from '@/lib/utils/format';
import { UploadStatus } from '@/lib/constants/upload';

export interface ActiveUploadItem {
  id: string;
  filename: string;
  sizeBytes: number;
  status: UploadStatus;
  progressPercent: number;
  error?: string;
  compressionRatio?: number;
}

export interface UploadCardProps {
  item: ActiveUploadItem;
  onCancel?: (id: string) => void;
}

export const UploadCard: React.FC<UploadCardProps> = ({ item, onCancel }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="p-3.5 rounded-xl bg-surface border border-surface-border space-y-2 text-xs"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-semibold text-foreground truncate max-w-[200px]">
            {item.filename}
          </span>
          <span className="text-gray-500 font-mono">({formatFileSize(item.sizeBytes)})</span>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={item.status} />
          {item.status !== 'COMPLETED' && item.status !== 'FAILED' && onCancel && (
            <button
              onClick={() => onCancel(item.id)}
              className="text-gray-400 hover:text-white transition-colors"
              aria-label="Cancel upload"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {item.status === 'OPTIMIZING' && (
        <p className="text-[11px] text-purple-300 animate-pulse">
          Optimizing Image to &lt;300KB...
        </p>
      )}

      {item.error ? (
        <div className="flex items-center gap-1.5 text-red-400 text-[11px]">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{item.error}</span>
        </div>
      ) : item.status === 'COMPLETED' ? (
        <div className="flex items-center gap-1.5 text-green-400 text-[11px]">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>Upload & Ingestion Complete</span>
          {item.compressionRatio && item.compressionRatio > 0 ? (
            <span className="text-purple-300 font-mono">(-{item.compressionRatio}%)</span>
          ) : null}
        </div>
      ) : (
        <div className="w-full bg-surface-hover rounded-full h-1.5 overflow-hidden">
          <motion.div
            className="bg-gradient-to-r from-brand-500 to-cyan-400 h-full"
            initial={{ width: 0 }}
            animate={{ width: `${item.progressPercent}%` }}
            transition={{ duration: 0.2 }}
          />
        </div>
      )}
    </motion.div>
  );
};
