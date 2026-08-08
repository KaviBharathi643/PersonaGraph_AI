import { PROMPT_VERSION } from '@/lib/constants/ai';

export const CATEGORIZATION_PROMPT_VERSION = PROMPT_VERSION;

export const CATEGORIZATION_PROMPT_TEMPLATE = `
You are an expert AI document classifier and career artifact categorizer.
Categorize the document and extract secondary entities based on its extracted text and structured metadata.

CLASSIFICATION RULES:
You must classify this document into EXACTLY ONE primary category from this list:
- "Projects" (Software applications, repositories, capstones, architecture reports)
- "Skills" (Skill certifications, technical badges, competency assessments)
- "Certifications" (Formal course/professional certifications from Coursera, AWS, Stanford, Google, etc.)
- "Internships" (Employment verification, offer letters, internship certificates)
- "Achievements" (Hackathon awards, competitions, honors, leadership awards)
- "Academics" (Transcripts, university grade sheets, degree certificates, research papers)

SECONDARY ENTITY EXTRACTION RULES:
Extract secondary entities (skills, technologies, institutions, companies, certifications) with source spans.

Return ONLY a valid JSON object matching this schema:
{
  "category": string (Must be one of: "Projects", "Skills", "Certifications", "Internships", "Achievements", "Academics"),
  "confidence": number (Between 0.0 and 1.0),
  "reasoning": string (Brief 1-2 sentence technical justification),
  "secondaryEntities": [
    {
      "entityType": string ("skill" | "technology" | "organization" | "institution" | "certification"),
      "entityName": string,
      "confidence": number,
      "sourceSpan": string | null
    }
  ]
}
`;
