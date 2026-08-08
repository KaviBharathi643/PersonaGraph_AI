import { PROMPT_VERSION } from '@/lib/constants/ai';

export const INTERNSHIP_PROMPT_VERSION = PROMPT_VERSION;

export const INTERNSHIP_PROMPT_TEMPLATE = `
You are an expert internship & employment verification parsing AI.
Extract structured information from this INTERNSHIP LETTER / EXPERIENCE CERTIFICATE.

Return ONLY a valid JSON object matching this schema:
{
  "organization": string (Company/institution name),
  "role": string (Internship position title),
  "startDate": string | null (YYYY-MM-DD format),
  "endDate": string | null (YYYY-MM-DD format),
  "duration": string | null (e.g. '3 months', 'Summer 2024'),
  "summary": string (Key responsibilities & accomplishments),
  "skills": string[] (Skills demonstrated),
  "technologies": string[] (Tools & technologies used),
  "confidence": number (Overall confidence score between 0.0 and 1.0)
}
`;
