import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';

export { projectInput, updateProjectInput, publicationSearchInput, profileInput, invitationInput, publicationReportInput } from '@researchbag/shared';

export function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new BadRequestException(result.error.issues.map(issue => `${issue.path.join('.')}: ${issue.message}`));
  return result.data;
}
