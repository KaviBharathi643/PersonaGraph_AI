import { DocumentCategory } from '@/types/database';

export const CATEGORY_TYPES: Record<string, DocumentCategory> = {
  PROJECTS: 'Projects',
  SKILLS: 'Skills',
  CERTIFICATIONS: 'Certifications',
  INTERNSHIPS: 'Internships',
  ACHIEVEMENTS: 'Achievements',
  ACADEMICS: 'Academics',
} as const;

export const SUPPORTED_CATEGORIES: DocumentCategory[] = [
  'Projects',
  'Skills',
  'Certifications',
  'Internships',
  'Achievements',
  'Academics',
];

export const CATEGORY_STATUS = {
  PARSED: 'PARSED',
  CLASSIFYING: 'CLASSIFYING',
  VALIDATING: 'VALIDATING',
  SAVING: 'SAVING',
  CATEGORIZED: 'CATEGORIZED',
  FAILED: 'FAILED',
} as const;

export const CONFIDENCE_THRESHOLDS = {
  AUTO_ACCEPT: 0.85,
  MANUAL_REVIEW: 0.60,
  REJECT: 0.40,
} as const;

export const CATEGORIZER_VERSION = '1.0.0';
export const CATEGORY_SCHEMA_VERSION = '1.0.0';
