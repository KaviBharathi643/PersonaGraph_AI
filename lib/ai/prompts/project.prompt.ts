import { PROMPT_VERSION } from '@/lib/constants/ai';

export const PROJECT_PROMPT_VERSION = PROMPT_VERSION;

export const PROJECT_PROMPT_TEMPLATE = `
You are an expert project report and documentation parsing AI.
Extract structured information from this PROJECT REPORT / CAPSTONE / PORTFOLIO DOCUMENT.

Return ONLY a valid JSON object matching this schema:
{
  "title": string (Project name/title),
  "summary": string (Overview of project objectives & outcomes),
  "completionDate": string | null (YYYY-MM-DD format if mentioned),
  "technologies": string[] (Programming languages, tools, frameworks used),
  "skills": string[] (Domain skills demonstrated e.g. Machine Learning, Full-Stack, Embedded Systems),
  "contributors": string[] (Authors, team members mentioned),
  "confidence": number (Overall confidence score between 0.0 and 1.0)
}
`;
