'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion, AnimatePresence } from 'framer-motion';
import { Link as LinkIcon, X, Plus } from 'lucide-react';
import { portfolioLinkSchema, PortfolioLinkInput } from '@/lib/validation/upload.schema';
import { createPortfolioLinkAction } from '@/actions/document.actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/toast';

export interface PortfolioModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const PortfolioModal: React.FC<PortfolioModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [serverError, setServerError] = React.useState<string | null>(null);
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PortfolioLinkInput>({
    resolver: zodResolver(portfolioLinkSchema),
    defaultValues: {
      url: '',
      title: '',
    },
  });

  const onSubmit = async (data: PortfolioLinkInput) => {
    setServerError(null);
    const res = await createPortfolioLinkAction(data);

    if (res.success) {
      toast({
        type: 'success',
        title: 'Portfolio Ingested',
        message: res.message || 'Portfolio link registered successfully.',
      });
      reset();
      onSuccess();
      onClose();
    } else {
      setServerError(res.error || 'Failed to add portfolio link');
      toast({
        type: 'error',
        title: 'Error',
        message: res.error || 'Failed to register portfolio link.',
      });
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="w-full max-w-md bg-surface border border-surface-border rounded-2xl p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-surface-border/60 pb-3">
              <div className="flex items-center gap-2">
                <LinkIcon className="w-5 h-5 text-green-400" />
                <h3 className="text-base font-bold text-foreground">Add Portfolio Link</h3>
              </div>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-white transition-colors"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {serverError && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs">
                  {serverError}
                </div>
              )}

              <div>
                <Label htmlFor="portfolio-title" required>
                  Project / Portfolio Title
                </Label>
                <Input
                  id="portfolio-title"
                  placeholder="e.g. GitHub Repository, Figma Portfolio, Personal Site"
                  error={errors.title?.message}
                  {...register('title')}
                />
              </div>

              <div>
                <Label htmlFor="portfolio-url" required>
                  Portfolio URL
                </Label>
                <Input
                  id="portfolio-url"
                  placeholder="https://github.com/username/project"
                  error={errors.url?.message}
                  {...register('url')}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <Button type="button" variant="ghost" size="sm" onClick={onClose}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={isSubmitting}
                  leftIcon={<Plus className="w-4 h-4" />}
                >
                  Register Portfolio Link
                </Button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
