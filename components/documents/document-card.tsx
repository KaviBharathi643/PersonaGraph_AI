'use client';

import * as React from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { ExternalLink, Trash2, Calendar, HardDrive, Eye, Cpu, X, CheckCircle, RefreshCw, Tag, AlertTriangle, Edit3, Layers } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from './status-badge';
import { FileIcon } from './file-icon';
import { DocumentRow, DocumentCategory } from '@/types/database';
import { formatDate, formatFileSize } from '@/lib/utils/format';
import { cn } from '@/lib/utils/cn';
import { deleteDocumentAction } from '@/actions/document.actions';
import { parseDocumentAction } from '@/actions/parse.actions';
import { overrideCategoryAction } from '@/actions/categorization.actions';
import { generateEmbeddingsAction } from '@/actions/embedding.actions';
import { SUPPORTED_CATEGORIES } from '@/lib/constants/categorization';
import { useToast } from '@/components/ui/toast';

export interface DocumentCardProps {
  document: DocumentRow & { signedUrl?: string };
  onDeleted?: () => void;
  onParsed?: () => void;
}

export const DocumentCard: React.FC<DocumentCardProps> = ({ document, onDeleted, onParsed }) => {
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [isParsing, setIsParsing] = React.useState(false);
  const [isEmbedding, setIsEmbedding] = React.useState(false);
  const [isOverriding, setIsOverriding] = React.useState(false);
  const [showPreview, setShowPreview] = React.useState(false);
  const [showFieldsModal, setShowFieldsModal] = React.useState(false);
  const [showOverrideModal, setShowOverrideModal] = React.useState(false);
  const [selectedCategory, setSelectedCategory] = React.useState<DocumentCategory>(document.category || 'Projects');
  const [overrideReason, setOverrideReason] = React.useState('');
  const { toast } = useToast();

  const isImage = ['png', 'jpg', 'jpeg', 'webp'].includes(
    ((document.extracted_fields as any)?.extension || '').toLowerCase()
  );

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to delete "${document.original_filename}"?`)) return;

    setIsDeleting(true);
    const res = await deleteDocumentAction(document.id);

    if (res.success) {
      toast({
        type: 'success',
        title: 'Document Deleted',
        message: `${document.original_filename} removed.`,
      });
      if (onDeleted) onDeleted();
    } else {
      setIsDeleting(false);
      toast({
        type: 'error',
        title: 'Delete Failed',
        message: res.error || 'Failed to delete document.',
      });
    }
  };

  const handleParseAI = async (force: boolean = false) => {
    setIsParsing(true);
    const res = await parseDocumentAction(document.id, force);
    setIsParsing(false);

    if (res.success) {
      toast({
        type: 'success',
        title: 'AI Processing Complete',
        message: res.message || 'Structured extraction complete.',
      });
      if (onParsed) onParsed();
    } else {
      toast({
        type: 'error',
        title: 'AI Error',
        message: res.error || 'Processing failed.',
      });
    }
  };

  const handleEmbeddingsAI = async (force: boolean = false) => {
    setIsEmbedding(true);
    const res = await generateEmbeddingsAction(document.id, force);
    setIsEmbedding(false);

    if (res.success) {
      toast({
        type: 'success',
        title: 'Vector Embeddings Complete',
        message: res.message || 'Vector embeddings generated.',
      });
      if (onParsed) onParsed();
    } else {
      toast({
        type: 'error',
        title: 'Embedding Error',
        message: res.error || 'Vector embedding generation failed.',
      });
    }
  };

  const handleOverrideCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsOverriding(true);

    const res = await overrideCategoryAction(document.id, selectedCategory, overrideReason);
    setIsOverriding(false);

    if (res.success) {
      toast({
        type: 'success',
        title: 'Category Updated',
        message: res.message || `Set to ${selectedCategory}.`,
      });
      setShowOverrideModal(false);
      if (onParsed) onParsed();
    } else {
      toast({
        type: 'error',
        title: 'Override Error',
        message: res.error || 'Failed to update category.',
      });
    }
  };

  const sizeBytes = (document.extracted_fields as any)?.size_bytes || 0;
  const fields = document.extracted_fields as Record<string, unknown> | null;
  const needsReview = fields?.needs_manual_review === true;
  const categorySource = (fields?.category_source as string) || 'AI';
  const reasoning = fields?.categorization_reasoning as string | undefined;
  const chunkCount = fields?.chunk_count as number | undefined;

  return (
    <Card hoverEffect className="flex flex-col justify-between h-full p-4 relative group">
      <div>
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-surface-hover/80 border border-surface-border shrink-0">
              <FileIcon type={document.file_type} />
            </div>
            <div className="min-w-0">
              <h4 className="text-xs font-semibold text-foreground truncate group-hover:text-brand-300 transition-colors">
                {document.original_filename || 'Untitled Document'}
              </h4>
              <span className="text-[11px] text-gray-500 font-mono capitalize">
                {document.file_type.replace('_', ' ')}
              </span>
            </div>
          </div>
          <StatusBadge status={document.status} />
        </div>

        {/* Category & Confidence & Embedding Badges */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 my-2.5 px-2.5 py-1.5 rounded-xl bg-surface-hover/50 border border-surface-border/80 text-[11px]">
          <div className="flex items-center gap-1.5 min-w-0">
            <Tag className="w-3.5 h-3.5 text-brand-400 shrink-0" />
            <span className="font-semibold text-foreground truncate">
              {document.category || 'Uncategorized'}
            </span>
            <span className="text-[9px] px-1.5 py-0.2 rounded bg-surface border text-gray-400 font-mono">
              {categorySource}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {document.status === 'embedded' && (
              <span className="inline-flex items-center gap-1 text-[10px] text-cyan-400 font-mono font-semibold bg-cyan-500/10 border border-cyan-500/30 px-1.5 py-0.5 rounded-full">
                <Layers className="w-3 h-3" /> {chunkCount ? `${chunkCount} Chunks (768d)` : '768d Vector'}
              </span>
            )}

            {needsReview ? (
              <button
                onClick={() => setShowOverrideModal(true)}
                className="inline-flex items-center gap-1 text-[10px] font-semibold text-yellow-400 bg-yellow-500/10 border border-yellow-500/30 px-2 py-0.5 rounded-full hover:bg-yellow-500/20"
              >
                <AlertTriangle className="w-3 h-3" /> Review
              </button>
            ) : document.category_confidence ? (
              <span className="text-[10px] font-mono text-green-400 font-semibold">
                {Math.round(document.category_confidence * 100)}%
              </span>
            ) : null}
          </div>
        </div>

        {/* Thumbnail Preview for Images */}
        {isImage && document.signedUrl ? (
          <div
            onClick={() => setShowPreview(true)}
            className="w-full h-28 relative rounded-xl overflow-hidden mb-3 border border-surface-border bg-black/40 cursor-pointer group/img"
          >
            <Image
              src={document.signedUrl}
              alt={document.original_filename || 'Preview'}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className="object-cover group-hover/img:scale-105 transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-medium gap-1.5">
              <Eye className="w-4 h-4" /> Preview
            </div>
          </div>
        ) : null}

        {/* Metadata Details */}
        <div className="grid grid-cols-2 gap-2 text-[11px] text-gray-400 my-2 pt-2 border-t border-surface-border/60">
          <div className="flex items-center gap-1.5 truncate">
            <Calendar className="w-3.5 h-3.5 text-gray-500 shrink-0" />
            <span>{document.event_date ? formatDate(document.event_date) : formatDate(document.created_at)}</span>
          </div>
          <div className="flex items-center gap-1.5 truncate justify-end">
            <HardDrive className="w-3.5 h-3.5 text-gray-500 shrink-0" />
            <span className="font-mono">{sizeBytes > 0 ? formatFileSize(sizeBytes) : 'URL'}</span>
          </div>
        </div>
      </div>

      <div className="space-y-2 pt-2 border-t border-surface-border/60">
        <div className="flex items-center justify-between">
          {document.status === 'parsed' || document.status === 'categorized' || document.status === 'embedded' ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowFieldsModal(true)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 transition-colors"
              >
                <Cpu className="w-3.5 h-3.5" />
                <span>Extracted Data</span>
              </button>

              <button
                onClick={() => setShowOverrideModal(true)}
                className="p-1 text-gray-400 hover:text-white transition-colors"
                title="Edit category"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <Button
              type="button"
              variant={document.status === 'failed' ? 'danger' : 'outline'}
              size="sm"
              isLoading={isParsing}
              onClick={() => handleParseAI(true)}
              className="text-[11px] py-1 px-2.5 h-auto border-brand-500/30"
              leftIcon={<RefreshCw className={cn('w-3.5 h-3.5', isParsing && 'animate-spin')} />}
            >
              {document.status === 'failed' ? 'Retry Parsing' : 'Process AI'}
            </Button>
          )}

          <div className="flex items-center gap-2">
            {document.status !== 'embedded' && document.status !== 'pending' && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                isLoading={isEmbedding}
                onClick={() => handleEmbeddingsAI(false)}
                className="text-[10px] py-0.5 px-2 text-cyan-300"
                leftIcon={<Layers className="w-3 h-3 text-cyan-400" />}
              >
                Embed
              </Button>
            )}

            {document.signedUrl && (
              <a
                href={document.signedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-surface-hover transition-colors"
                aria-label="View resource"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}

            <button
              onClick={handleDelete}
              disabled={isDeleting}
              className="p-1.5 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50"
              aria-label="Delete document"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Image Preview Modal */}
      {showPreview && document.signedUrl && (
        <div
          onClick={() => setShowPreview(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md cursor-pointer"
        >
          <div className="relative max-w-4xl max-h-[85vh] w-full h-full flex items-center justify-center">
            <Image
              src={document.signedUrl}
              alt={document.original_filename || 'Preview'}
              fill
              className="object-contain"
            />
          </div>
        </div>
      )}

      {/* Extracted Fields & Categorization Reasoning Modal */}
      <AnimatePresence>
        {showFieldsModal && fields && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-2xl bg-surface border border-surface-border rounded-2xl p-6 shadow-2xl space-y-4 max-h-[85vh] flex flex-col"
            >
              <div className="flex items-center justify-between border-b border-surface-border/60 pb-3">
                <div className="flex items-center gap-2">
                  <Cpu className="w-5 h-5 text-cyan-400" />
                  <h3 className="text-sm font-bold text-foreground truncate max-w-md">
                    Extracted Data & Embeddings — {document.original_filename}
                  </h3>
                </div>
                <button
                  onClick={() => setShowFieldsModal(false)}
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-4 text-xs">
                {reasoning && (
                  <div className="p-3 rounded-xl bg-brand-600/10 border border-brand-500/30 text-brand-300">
                    <strong className="block text-foreground mb-0.5">AI Classification Reasoning:</strong>
                    {reasoning}
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-xl bg-surface-hover/60 border border-surface-border">
                  <div>
                    <span className="text-gray-400 block text-[10px]">Category</span>
                    <span className="font-semibold text-foreground">{document.category || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[10px]">Embedding Model</span>
                    <span className="font-mono text-cyan-300 font-semibold">{(fields as any).embedding_model || 'text-embedding-004'}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[10px]">Vector Dimensions</span>
                    <span className="font-mono text-green-400 font-semibold">{(fields as any).embedding_dimension || 768}d</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[10px]">Chunks</span>
                    <span className="font-mono text-purple-300 font-semibold">{(fields as any).chunk_count || 0}</span>
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-gray-300 mb-1.5">Extracted Structured Fields (JSON)</h4>
                  <pre className="p-3.5 rounded-xl bg-black/60 border border-surface-border text-cyan-300 font-mono text-[11px] overflow-x-auto max-h-60">
                    {JSON.stringify(fields, null, 2)}
                  </pre>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-surface-border/60">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  isLoading={isEmbedding}
                  onClick={() => {
                    setShowFieldsModal(false);
                    handleEmbeddingsAI(true);
                  }}
                  leftIcon={<RefreshCw className="w-3.5 h-3.5 text-cyan-400" />}
                >
                  Re-embed Vectors
                </Button>
                <Button type="button" variant="secondary" size="sm" onClick={() => setShowFieldsModal(false)}>
                  Close
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Manual Category Override Modal */}
      <AnimatePresence>
        {showOverrideModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-surface border border-surface-border rounded-2xl p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-surface-border/60 pb-3">
                <div className="flex items-center gap-2">
                  <Tag className="w-5 h-5 text-brand-400" />
                  <h3 className="text-sm font-bold text-foreground">Manual Category Override</h3>
                </div>
                <button
                  onClick={() => setShowOverrideModal(false)}
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleOverrideCategory} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-gray-300 mb-1">Select New Category</label>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value as DocumentCategory)}
                    className="w-full bg-surface-hover text-foreground text-xs rounded-xl p-2.5 border border-surface-border focus:outline-none focus:ring-2 focus:ring-brand-500/50 font-medium"
                  >
                    {SUPPORTED_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-gray-300 mb-1">Reason for Override (Optional)</label>
                  <input
                    type="text"
                    value={overrideReason}
                    onChange={(e) => setOverrideReason(e.target.value)}
                    placeholder="e.g. Document is a project presentation, not a resume"
                    className="w-full bg-surface-hover text-foreground text-xs rounded-xl p-2.5 border border-surface-border focus:outline-none focus:ring-2 focus:ring-brand-500/50"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-border/60">
                  <Button type="button" variant="ghost" size="sm" onClick={() => setShowOverrideModal(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" size="sm" isLoading={isOverriding}>
                    Save Override & Record Audit
                  </Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Card>
  );
};
