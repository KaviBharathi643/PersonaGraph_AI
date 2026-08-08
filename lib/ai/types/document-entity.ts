export interface ExtractedEntity {
  entityType: string; // 'skill' | 'technology' | 'organization' | 'institution' | 'certification'
  entityName: string;
  normalizedName: string;
  confidence: number;
  sourceSpan?: string;
  extractionMethod?: string; // 'AI' | 'HYBRID'
  createdByAi?: boolean;
}
