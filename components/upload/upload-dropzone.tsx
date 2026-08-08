'use client';

import * as React from 'react';
import { Upload, FileUp, Link as LinkIcon, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { validateFileConstraints } from '@/lib/upload/validate-file';
import { compressImageIfRequired } from '@/lib/upload/compress-image';
import { uploadDocumentAction } from '@/actions/document.actions';
import { useToast } from '@/components/ui/toast';
import { ActiveUploadItem, UploadCard } from './upload-card';
import { UPLOAD_LIMITS } from '@/lib/constants/upload';

export interface UploadDropzoneProps {
  onOpenPortfolioModal: () => void;
  onUploadSuccess: () => void;
}

export const UploadDropzone: React.FC<UploadDropzoneProps> = ({
  onOpenPortfolioModal,
  onUploadSuccess,
}) => {
  const [isDragging, setIsDragging] = React.useState(false);
  const [activeUploads, setActiveUploads] = React.useState<ActiveUploadItem[]>([]);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(Array.from(e.target.files));
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const processFiles = async (files: File[]) => {
    if (files.length > UPLOAD_LIMITS.MAX_FILES_PER_BATCH) {
      toast({
        type: 'warning',
        title: 'Batch Size Exceeded',
        message: `Please upload up to ${UPLOAD_LIMITS.MAX_FILES_PER_BATCH} files at a time.`,
      });
      files = files.slice(0, UPLOAD_LIMITS.MAX_FILES_PER_BATCH);
    }

    for (const file of files) {
      const validation = validateFileConstraints(file);
      if (!validation.isValid) {
        toast({
          type: 'error',
          title: `Validation Error (${file.name})`,
          message: validation.error || 'Invalid file format.',
        });
        continue;
      }

      const uploadId = Math.random().toString(36).substring(2, 9);
      const newItem: ActiveUploadItem = {
        id: uploadId,
        filename: file.name,
        sizeBytes: file.size,
        status: 'UPLOADING',
        progressPercent: 20,
      };

      setActiveUploads((prev) => [newItem, ...prev]);

      try {
        // Step 1: Compress if image
        setActiveUploads((prev) =>
          prev.map((u) => (u.id === uploadId ? { ...u, status: 'OPTIMIZING', progressPercent: 40 } : u))
        );

        const compressionResult = await compressImageIfRequired(file);

        // Step 2: Upload via Server Action
        setActiveUploads((prev) =>
          prev.map((u) => (u.id === uploadId ? { ...u, status: 'STORING', progressPercent: 75 } : u))
        );

        const formData = new FormData();
        formData.append('file', compressionResult.file);

        const res = await uploadDocumentAction(formData);

        if (res.success) {
          setActiveUploads((prev) =>
            prev.map((u) =>
              u.id === uploadId
                ? {
                    ...u,
                    status: 'COMPLETED',
                    progressPercent: 100,
                    compressionRatio: compressionResult.compressionRatioPercent,
                  }
                : u
            )
          );
          toast({
            type: 'success',
            title: 'Ingestion Success',
            message: res.message || `${file.name} ingested successfully.`,
          });
          onUploadSuccess();
        } else {
          setActiveUploads((prev) =>
            prev.map((u) =>
              u.id === uploadId ? { ...u, status: 'FAILED', error: res.error || 'Upload failed' } : u
            )
          );
          toast({
            type: 'error',
            title: 'Upload Failed',
            message: res.error || `Failed to upload ${file.name}.`,
          });
        }
      } catch (err: unknown) {
        const errorMsg = err instanceof Error ? err.message : 'Unexpected upload failure.';
        setActiveUploads((prev) =>
          prev.map((u) => (u.id === uploadId ? { ...u, status: 'FAILED', error: errorMsg } : u))
        );
      }
    }
  };

  const removeUploadCard = (id: string) => {
    setActiveUploads((prev) => prev.filter((u) => u.id !== id));
  };

  return (
    <div className="space-y-4 w-full">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".pdf,.png,.jpg,.jpeg,.webp"
        onChange={handleFileSelect}
        className="hidden"
        id="file-upload-input"
      />

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            fileInputRef.current?.click();
          }
        }}
        className={`relative flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-2xl transition-all duration-300 cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-500 ${
          isDragging
            ? 'border-brand-400 bg-brand-600/10 scale-[1.01]'
            : 'border-surface-border bg-surface/40 hover:bg-surface/80 hover:border-brand-500/50'
        }`}
      >
        <div className="p-3.5 rounded-full bg-brand-600/10 border border-brand-500/30 text-brand-400 mb-3">
          <Upload className="w-6 h-6" />
        </div>

        <h3 className="text-sm font-semibold text-foreground mb-1">
          Drag & drop certificates, resumes, or reports
        </h3>

        <p className="text-xs text-gray-400 mb-4 text-center max-w-sm">
          Supports PDF, PNG, JPG, JPEG, WEBP up to 10MB. Images are automatically optimized to &lt;300KB.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            leftIcon={<FileUp className="w-4 h-4" />}
          >
            Browse Files
          </Button>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onOpenPortfolioModal}
            leftIcon={<LinkIcon className="w-4 h-4 text-green-400" />}
          >
            Add Portfolio Link
          </Button>
        </div>
      </div>

      {activeUploads.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
            Upload Queue ({activeUploads.length})
          </h4>
          <div className="space-y-2">
            {activeUploads.map((item) => (
              <UploadCard key={item.id} item={item} onCancel={removeUploadCard} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
