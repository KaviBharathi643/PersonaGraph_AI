'use client';

import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileQuestion } from 'lucide-react';
import { DocumentCard } from './document-card';
import { DocumentRow } from '@/types/database';

export interface DocumentGridProps {
  documents: (DocumentRow & { signedUrl?: string })[];
  isLoading: boolean;
  onRefresh: () => void;
}

export const DocumentGrid: React.FC<DocumentGridProps> = ({
  documents,
  isLoading,
  onRefresh,
}) => {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div
            key={n}
            className="h-44 rounded-2xl bg-surface/50 border border-surface-border animate-pulse p-4"
          />
        ))}
      </div>
    );
  }

  if (documents.length === 0) {
    return (
      <div className="text-center py-16 p-6 rounded-2xl bg-surface/40 border border-dashed border-surface-border">
        <FileQuestion className="w-10 h-10 mx-auto mb-3 text-brand-400 opacity-60" />
        <h3 className="text-sm font-semibold text-foreground">No documents ingested yet</h3>
        <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
          Upload certificates, resumes, or project reports using the dropzone above to begin building your PersonaGraph.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <AnimatePresence mode="popLayout">
        {documents.map((doc) => (
          <motion.div
            key={doc.id}
            layout
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.2 }}
          >
            <DocumentCard document={doc} onDeleted={onRefresh} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
