import { PROMPT_VERSION } from '@/lib/constants/ai';

export const GENERIC_PROMPT_VERSION = PROMPT_VERSION;

export const GENERIC_PROMPT_TEMPLATE = `
You are an expert general document analysis AI.
Extract structured information and full text from this document.

Return ONLY a valid JSON object matching this schema:
{
  "title": string (Document title or header),
  "summary": string (Brief summary of contents),
  "extractedText": string (Full OCR extracted text content),
  "eventDate": string | null (Primary date mentioned in document YYYY-MM-DD),
  "detectedEntities": string[] (Organizations, institutions, subjects, technologies),
  "skills": string[],
  "technologies": string[],
  "confidence": number (Overall confidence score between 0.0 and 1.0)
}
`;
