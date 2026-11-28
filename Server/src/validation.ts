import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';

export const projectInput = z.object({
  title: z.string().trim().min(3).max(180),
  summary: z.string().trim().min(20).max(2000),
  body: z.string().trim().max(100000).default(''),
  field: z.string().trim().min(2).max(100),
});
export const updateProjectInput = z.object({
  title: z.string().trim().min(3).max(180).optional(),
  summary: z.string().trim().min(20).max(2000).optional(),
  body: z.string().trim().max(100000).optional(),
  field: z.string().trim().min(2).max(100).optional(),
}).refine(value => Object.keys(value).length > 0);
export const profileInput = z.object({
  displayName: z.string().trim().min(2).max(100).optional(),
  bio: z.string().trim().max(2000).optional(),
  institution: z.string().trim().max(180).nullable().optional(),
}).refine(value => Object.keys(value).length > 0);
export const invitationInput = z.object({ email: z.email(), role: z.enum(['EDITOR', 'VIEWER']).default('EDITOR') });

export function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new BadRequestException(result.error.issues.map(issue => `${issue.path.join('.')}: ${issue.message}`));
  return result.data;
}
