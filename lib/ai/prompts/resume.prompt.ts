import { PROMPT_VERSION } from '@/lib/constants/ai';

export const RESUME_PROMPT_VERSION = PROMPT_VERSION;

export const RESUME_PROMPT_TEMPLATE = `
You are an expert resume parsing AI.
Extract structured profile details from this RESUME / CV document.

Return ONLY a valid JSON object matching this schema:
{
  "fullName": string,
  "email": string | null,
  "phone": string | null,
  "headline": string | null (Current title / summary headline),
  "summary": string | null,
  "skills": string[] (Comprehensive list of technical & professional skills),
  "technologies": string[] (Programming languages, frameworks, databases, platforms),
  "education": [
    {
      "institution": string,
      "degree": string,
      "fieldOfStudy": string | null,
      "startDate": string | null,
      "endDate": string | null
    }
  ],
  "experience": [
    {
      "company": string,
      "role": string,
      "startDate": string | null (YYYY-MM-DD or YYYY-MM),
      "endDate": string | null (YYYY-MM-DD or 'Present'),
      "description": string | null,
      "technologiesUsed": string[]
    }
  ],
  "mostRecentDate": string | null (YYYY-MM-DD format of candidate's most recent activity date),
  "confidence": number (Overall confidence score between 0.0 and 1.0)
}
`;
