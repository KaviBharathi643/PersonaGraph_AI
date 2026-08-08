import { z } from 'zod';

export const certificateFieldsSchema = z.object({
  title: z.string().default('Untitled Certification'),
  issuer: z.string().default('Unknown Issuer'),
  recipientName: z.string().nullable().optional(),
  issueDate: z.string().nullable().optional(),
  expirationDate: z.string().nullable().optional(),
  credentialId: z.string().nullable().optional(),
  skills: z.array(z.string()).default([]),
  technologies: z.array(z.string()).default([]),
  summary: z.string().default(''),
  confidence: z.number().min(0).max(1).default(0.85),
});

export const resumeFieldsSchema = z.object({
  fullName: z.string().default('Candidate'),
  email: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  headline: z.string().nullable().optional(),
  summary: z.string().nullable().optional(),
  skills: z.array(z.string()).default([]),
  technologies: z.array(z.string()).default([]),
  education: z
    .array(
      z.object({
        institution: z.string(),
        degree: z.string(),
        fieldOfStudy: z.string().nullable().optional(),
        startDate: z.string().nullable().optional(),
        endDate: z.string().nullable().optional(),
      })
    )
    .default([]),
  experience: z
    .array(
      z.object({
        company: z.string(),
        role: z.string(),
        startDate: z.string().nullable().optional(),
        endDate: z.string().nullable().optional(),
        description: z.string().nullable().optional(),
        technologiesUsed: z.array(z.string()).default([]),
      })
    )
    .default([]),
  mostRecentDate: z.string().nullable().optional(),
  confidence: z.number().min(0).max(1).default(0.85),
});

export const projectFieldsSchema = z.object({
  title: z.string().default('Untitled Project'),
  summary: z.string().default(''),
  completionDate: z.string().nullable().optional(),
  technologies: z.array(z.string()).default([]),
  skills: z.array(z.string()).default([]),
  contributors: z.array(z.string()).default([]),
  confidence: z.number().min(0).max(1).default(0.85),
});

export const internshipFieldsSchema = z.object({
  organization: z.string().default('Unknown Organization'),
  role: z.string().default('Intern'),
  startDate: z.string().nullable().optional(),
  endDate: z.string().nullable().optional(),
  duration: z.string().nullable().optional(),
  summary: z.string().default(''),
  skills: z.array(z.string()).default([]),
  technologies: z.array(z.string()).default([]),
  confidence: z.number().min(0).max(1).default(0.85),
});

export const genericFieldsSchema = z.object({
  title: z.string().default('Untitled Document'),
  summary: z.string().default(''),
  extractedText: z.string().default(''),
  eventDate: z.string().nullable().optional(),
  detectedEntities: z.array(z.string()).default([]),
  skills: z.array(z.string()).default([]),
  technologies: z.array(z.string()).default([]),
  confidence: z.number().min(0).max(1).default(0.85),
});

export type CertificateFields = z.infer<typeof certificateFieldsSchema>;
export type ResumeFields = z.infer<typeof resumeFieldsSchema>;
export type ProjectFields = z.infer<typeof projectFieldsSchema>;
export type InternshipFields = z.infer<typeof internshipFieldsSchema>;
export type GenericFields = z.infer<typeof genericFieldsSchema>;
