import { z } from 'zod';

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').optional(),
  headline: z.string().trim().max(160, 'Headline must be 160 characters or less').optional(),
  avatarUrl: z.string().url('Invalid avatar URL').optional().nullable(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
