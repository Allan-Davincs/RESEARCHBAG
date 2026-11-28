import { z } from 'zod';
export const projectInput = z.object({
    title: z.string().trim().min(3).max(180),
    summary: z.string().trim().min(20).max(2000),
    body: z.string().trim().max(100000).default(''),
    field: z.string().trim().min(2).max(100),
    countryCode: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/).nullable().optional(),
});
export const updateProjectInput = projectInput.partial().refine(value => Object.keys(value).length > 0);
export const publicationSearchInput = z.object({
    q: z.string().trim().max(150).optional(),
    field: z.string().trim().max(100).optional(),
    country: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/).optional(),
    sort: z.enum(['newest', 'oldest']).default('newest'),
    cursor: z.string().max(300).optional(),
    limit: z.coerce.number().int().min(1).max(50).default(20),
});
export const profileInput = z.object({
    displayName: z.string().trim().min(2).max(100).optional(),
    bio: z.string().trim().max(2000).optional(),
    institution: z.string().trim().max(180).nullable().optional(),
}).refine(value => Object.keys(value).length > 0);
export const invitationInput = z.object({ email: z.email(), role: z.enum(['EDITOR', 'VIEWER']).default('EDITOR'), isAuthor: z.boolean().default(false) });
export const publicationReportInput = z.object({
    reason: z.enum(['INACCURATE', 'PLAGIARISM', 'HARMFUL', 'OTHER']),
    details: z.string().trim().min(10).max(2000),
});
