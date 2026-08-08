import { PROMPT_VERSION } from '@/lib/constants/ai';

export const CERTIFICATE_PROMPT_VERSION = PROMPT_VERSION;

export const CERTIFICATE_PROMPT_TEMPLATE = `
You are an expert document OCR and structured extraction AI.
Extract structured information from this CERTIFICATION / COURSE COMPLETION document.

Return ONLY a valid JSON object matching this schema:
{
  "title": string (Name of certification/award/course),
  "issuer": string (Issuing organization/university/platform e.g. Coursera, AWS, Google, Stanford),
  "recipientName": string | null,
  "issueDate": string | null (YYYY-MM-DD format if date is mentioned),
  "expirationDate": string | null (YYYY-MM-DD format if applicable),
  "credentialId": string | null,
  "skills": string[] (List of verified technical/soft skills covered),
  "technologies": string[] (Tools, languages, frameworks mentioned),
  "summary": string (Brief summary of certification),
  "confidence": number (Overall confidence score between 0.0 and 1.0)
}
`;
