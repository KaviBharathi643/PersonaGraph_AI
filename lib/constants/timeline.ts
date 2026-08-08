export const DATE_CONFIDENCE = {
  EXACT: 'EXACT',
  ESTIMATED: 'ESTIMATED',
  INFERRED: 'INFERRED',
} as const;

export type DateConfidenceType = keyof typeof DATE_CONFIDENCE;

export const TIMELINE_VERSION = '1.0.0';
export const TIMELINE_SCHEMA_VERSION = '1.0.0';

export const CATEGORY_IMPORTANCE_WEIGHTS: Record<string, number> = {
  Projects: 30,
  Internships: 35,
  Achievements: 30,
  Certifications: 25,
  Academics: 20,
  Skills: 15,
  Uncategorized: 10,
};

export const COMPOSITE_SCORE_CONFIG = {
  CONNECTIVITY_MULTIPLIER: 5,
  RELATIONSHIP_MULTIPLIER: 4,
  CAREER_PATH_BONUS: 15,
  MAX_SCORE: 100,
} as const;

export const TIMELINE_STATUS = {
  GRAPH_UPDATED: 'GRAPH_UPDATED',
  COLLECTING: 'COLLECTING',
  ORDERING: 'ORDERING',
  GROUPING: 'GROUPING',
  LINKING: 'LINKING',
  TIMELINE_READY: 'TIMELINE_READY',
  FAILED: 'FAILED',
} as const;

export type TimelineStatus = keyof typeof TIMELINE_STATUS;
