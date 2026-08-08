import { z } from 'zod';
import { FILE_TYPES, DOCUMENT_STATUS } from '@/lib/constants/upload';
import { SUPPORTED_CATEGORIES } from '@/lib/constants/categorization';

export const portfolioLinkSchema = z.object({
  url: z.string().trim().url('Please enter a valid portfolio URL'),
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(100),
});

export const documentFilterSchema = z.object({
  fileType: z.enum([
    FILE_TYPES.CERTIFICATE,
    FILE_TYPES.RESUME,
    FILE_TYPES.PROJECT_REPORT,
    FILE_TYPES.INTERNSHIP_LETTER,
    FILE_TYPES.PORTFOLIO_LINK,
    FILE_TYPES.OTHER,
    'all',
  ]).optional().default('all'),
  status: z.enum([
    DOCUMENT_STATUS.PENDING,
    DOCUMENT_STATUS.PARSED,
    DOCUMENT_STATUS.CATEGORIZED,
    DOCUMENT_STATUS.EMBEDDED,
    DOCUMENT_STATUS.FAILED,
    'all',
  ]).optional().default('all'),
  category: z.string().optional().default('all'),
  sortBy: z.enum(['newest', 'oldest', 'filename']).optional().default('newest'),
  page: z.number().int().positive().optional().default(1),
  pageSize: z.number().int().positive().max(50).optional().default(9),
});

export type PortfolioLinkInput = z.infer<typeof portfolioLinkSchema>;
export type DocumentFilterInput = z.infer<typeof documentFilterSchema>;
