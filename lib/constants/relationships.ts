export const RELATIONSHIP_TYPES = {
  CERTIFICATION_ENABLES_SKILL: 'certification_enables_skill',
  SKILL_USED_IN_PROJECT: 'skill_used_in_project',
  PROJECT_LED_TO_INTERNSHIP: 'project_led_to_internship',
  INTERNSHIP_SUGGESTS_CAREER_PATH: 'internship_suggests_career_path',
  ACHIEVEMENT_RECOGNIZES_PROJECT: 'achievement_recognizes_project',
} as const;

export const SUPPORTED_RELATIONSHIP_TYPES = [
  'certification_enables_skill',
  'skill_used_in_project',
  'project_led_to_internship',
  'internship_suggests_career_path',
  'achievement_recognizes_project',
] as const;

export type SupportedRelationshipType = (typeof SUPPORTED_RELATIONSHIP_TYPES)[number];

export const CONFIDENCE_POLICY = {
  AUTO_ACCEPT: 0.90,
  REVIEW_RECOMMENDED: 0.70,
  IGNORE: 0.70,
} as const;

export const BATCH_TRIGGER_THRESHOLD = 3;

export const RELATIONSHIP_VERSION = '1.0.0';
export const RELATIONSHIP_SCHEMA_VERSION = '1.0.0';

export const GRAPH_STATUS = {
  EMBEDDED: 'EMBEDDED',
  COLLECTING: 'COLLECTING',
  REASONING: 'REASONING',
  VALIDATING: 'VALIDATING',
  MERGING: 'MERGING',
  GRAPH_UPDATED: 'GRAPH_UPDATED',
  FAILED: 'FAILED',
} as const;
