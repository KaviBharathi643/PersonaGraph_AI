'use client';

import * as React from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { UploadDropzone } from '@/components/upload/upload-dropzone';
import { PortfolioModal } from '@/components/upload/portfolio-modal';
import { DocumentFilters } from '@/components/documents/document-filters';
import { DocumentGrid } from '@/components/documents/document-grid';
import { DocumentPagination } from '@/components/documents/document-pagination';
import { getDocumentsAction } from '@/actions/document.actions';
import { createClient } from '@/lib/supabase/client';
import { DocumentRow } from '@/types/database';
import { useToast } from '@/components/ui/toast';

export default function DocumentsPage() {
  const [documents, setDocuments] = React.useState<(DocumentRow & { signedUrl?: string })[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isPortfolioModalOpen, setIsPortfolioModalOpen] = React.useState(false);
  const [fileType, setFileType] = React.useState<string>('all');
  const [status, setStatus] = React.useState<string>('all');
  const [category, setCategory] = React.useState<string>('all');
  const [sortBy, setSortBy] = React.useState<'newest' | 'oldest' | 'filename'>('newest');
  const [currentPage, setCurrentPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [totalCount, setTotalCount] = React.useState(0);
  const { toast } = useToast();

  const fetchDocuments = React.useCallback(async () => {
    setIsLoading(true);
    const res = await getDocumentsAction({
      fileType: fileType as any,
      status: status as any,
      category,
      sortBy,
      page: currentPage,
      pageSize: 9,
    });

    if (res.success && res.data) {
      setDocuments(res.data.documents);
      setTotalPages(res.data.totalPages);
      setTotalCount(res.data.totalCount);
    } else if (res.error) {
      toast({
        type: 'error',
        title: 'Error Fetching Documents',
        message: res.error,
      });
    }
    setIsLoading(false);
  }, [fileType, status, category, sortBy, currentPage, toast]);

  React.useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  // Scoped Supabase Realtime subscription for authenticated user's documents
  React.useEffect(() => {
    const supabase = createClient();
    let channel: ReturnType<typeof supabase.channel> | null = null;

    const setupSubscription = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const channelName = `user-documents-${user.id}-${Math.random().toString(36).substring(2, 9)}`;
      channel = supabase
        .channel(channelName)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'documents',
            filter: `user_id=eq.${user.id}`,
          },
          () => {
            fetchDocuments();
          }
        );

      channel.subscribe();
    };

    setupSubscription();

    return () => {
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [fetchDocuments]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Document Ingestion & Categorization Hub"
        description="Modules 2, 3 & 4: Upload, AI Parsing, Categorization, and Entity Extraction Hub"
      />

      {/* Upload Dropzone */}
      <UploadDropzone
        onOpenPortfolioModal={() => setIsPortfolioModalOpen(true)}
        onUploadSuccess={fetchDocuments}
      />

      {/* Portfolio Link Registration Modal */}
      <PortfolioModal
        isOpen={isPortfolioModalOpen}
        onClose={() => setIsPortfolioModalOpen(false)}
        onSuccess={fetchDocuments}
      />

      {/* Filter & Sort Bar with Category Navigation Tabs */}
      <DocumentFilters
        fileType={fileType}
        status={status}
        category={category}
        sortBy={sortBy}
        onFileTypeChange={(val) => {
          setFileType(val);
          setCurrentPage(1);
        }}
        onStatusChange={(val) => {
          setStatus(val);
          setCurrentPage(1);
        }}
        onCategoryChange={(val) => {
          setCategory(val);
          setCurrentPage(1);
        }}
        onSortByChange={(val) => {
          setSortBy(val);
          setCurrentPage(1);
        }}
      />

      {/* Document Grid */}
      <DocumentGrid
        documents={documents}
        isLoading={isLoading}
        onRefresh={fetchDocuments}
      />

      {/* Pagination Controls */}
      <DocumentPagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalCount={totalCount}
        onPageChange={(page) => setCurrentPage(page)}
      />
    </div>
  );
}
