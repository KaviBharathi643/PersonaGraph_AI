'use client';

import * as React from 'react';
import { Filter, ArrowUpDown, Tag, AlertTriangle } from 'lucide-react';
import { FILE_TYPES, DOCUMENT_STATUS } from '@/lib/constants/upload';
import { SUPPORTED_CATEGORIES } from '@/lib/constants/categorization';
import { cn } from '@/lib/utils/cn';

export interface DocumentFiltersProps {
  fileType: string;
  status: string;
  category: string;
  sortBy: 'newest' | 'oldest' | 'filename';
  onFileTypeChange: (val: string) => void;
  onStatusChange: (val: string) => void;
  onCategoryChange: (val: string) => void;
  onSortByChange: (val: 'newest' | 'oldest' | 'filename') => void;
}

export const DocumentFilters: React.FC<DocumentFiltersProps> = ({
  fileType,
  status,
  category,
  sortBy,
  onFileTypeChange,
  onStatusChange,
  onCategoryChange,
  onSortByChange,
}) => {
  return (
    <div className="space-y-3 mb-6">
      {/* Category Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-surface/80 border border-surface-border overflow-x-auto">
        <button
          onClick={() => onCategoryChange('all')}
          className={cn(
            'px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200 shrink-0',
            category === 'all'
              ? 'bg-brand-600/20 text-brand-300 border border-brand-500/40 shadow-sm'
              : 'text-gray-400 hover:text-white hover:bg-surface-hover'
          )}
        >
          All Categories
        </button>

        {SUPPORTED_CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => onCategoryChange(cat)}
            className={cn(
              'px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200 shrink-0',
              category === cat
                ? 'bg-brand-600/20 text-brand-300 border border-brand-500/40 shadow-sm'
                : 'text-gray-400 hover:text-white hover:bg-surface-hover'
            )}
          >
            {cat}
          </button>
        ))}

        <button
          onClick={() => onCategoryChange('needs_review')}
          className={cn(
            'px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200 shrink-0 flex items-center gap-1.5 ml-auto',
            category === 'needs_review'
              ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/50 shadow-sm'
              : 'text-yellow-400/80 hover:text-yellow-300 hover:bg-yellow-500/10'
          )}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Needs Review</span>
        </button>
      </div>

      {/* Filter & Sort Sub-bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-surface/40 border border-surface-border">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-400">
            <Filter className="w-3.5 h-3.5 text-brand-400" />
            <span>Filters:</span>
          </div>

          {/* File Type Filter */}
          <select
            value={fileType}
            onChange={(e) => onFileTypeChange(e.target.value)}
            className="bg-surface/90 text-foreground text-xs rounded-xl px-3 py-1 border border-surface-border focus:outline-none focus:ring-2 focus:ring-brand-500/50"
          >
            <option value="all">All Document Types</option>
            <option value={FILE_TYPES.CERTIFICATE}>Certifications</option>
            <option value={FILE_TYPES.RESUME}>Resumes</option>
            <option value={FILE_TYPES.PROJECT_REPORT}>Project Reports</option>
            <option value={FILE_TYPES.INTERNSHIP_LETTER}>Internship Letters</option>
            <option value={FILE_TYPES.PORTFOLIO_LINK}>Portfolio Links</option>
            <option value={FILE_TYPES.OTHER}>Other Files</option>
          </select>

          {/* Status Filter */}
          <select
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
            className="bg-surface/90 text-foreground text-xs rounded-xl px-3 py-1 border border-surface-border focus:outline-none focus:ring-2 focus:ring-brand-500/50"
          >
            <option value="all">All Statuses</option>
            <option value={DOCUMENT_STATUS.PENDING}>Pending</option>
            <option value={DOCUMENT_STATUS.PARSED}>Parsed</option>
            <option value={DOCUMENT_STATUS.CATEGORIZED}>Categorized</option>
            <option value={DOCUMENT_STATUS.FAILED}>Failed</option>
          </select>
        </div>

        {/* Sorting Dropdown */}
        <div className="flex items-center gap-2">
          <ArrowUpDown className="w-3.5 h-3.5 text-gray-400" />
          <select
            value={sortBy}
            onChange={(e) => onSortByChange(e.target.value as any)}
            className="bg-surface/90 text-foreground text-xs rounded-xl px-3 py-1 border border-surface-border focus:outline-none focus:ring-2 focus:ring-brand-500/50 font-medium"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="filename">Filename (A-Z)</option>
          </select>
        </div>
      </div>
    </div>
  );
};
