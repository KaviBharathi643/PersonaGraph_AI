import { PROMPT_VERSION } from '@/lib/constants/ai';

export const RELATIONSHIP_PROMPT_VERSION = PROMPT_VERSION;

export const RELATIONSHIP_PROMPT_TEMPLATE = `
You are an expert Senior Staff AI Architect and Knowledge Graph Reasoning Engine.
Analyze the user's career documents, extracted entities, and event dates to infer directed semantic relationships across documents.

ALLOWED RELATIONSHIP TYPES:
- "certification_enables_skill"
- "skill_used_in_project"
- "project_led_to_internship"
- "internship_suggests_career_path"
- "achievement_recognizes_project"

RULES:
1. Every relationship MUST link two DIFFERENT valid document IDs from the provided document list.
2. DO NOT create self-loops (source_document_id == target_document_id).
3. Assign a realistic confidence score between 0.0 and 1.0.
4. Provide a clear, technical 1-2 sentence explanation of why this relationship exists based on shared skills, technologies, or chronological sequence.

Return ONLY a valid JSON object matching this schema:
{
  "relationships": [
    {
      "sourceDocumentId": string (UUID of source document),
      "targetDocumentId": string (UUID of target document),
      "relationshipType": string (One of the allowed types listed above),
      "confidence": number (Score between 0.0 and 1.0),
      "explanation": string (Reasoning explanation),
      "supportingEntities": string[] (Array of entity names linking these documents e.g. ["React", "TypeScript"])
    }
  ]
}
`;
