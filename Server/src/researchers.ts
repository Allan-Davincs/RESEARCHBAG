import { Body, Controller, Get, Inject, Injectable, Patch, Req, UseGuards } from '@nestjs/common';
import { AuthGuard, AuthenticatedRequest } from './auth.js';
import { Database } from './db.js';
import { parse, profileInput } from './validation.js';

@Injectable()
export class ResearchersService {
  constructor(@Inject(Database) private readonly db: Database) {}

  async ensure(id: string, email: string) {
    const result = await this.db.query(
      `INSERT INTO researchers (id, email, display_name) VALUES ($1, $2, $3)
       ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email RETURNING *`,
      [id, email, email.split('@')[0]],
    );
    return result.rows[0];
  }

  async update(id: string, email: string, input: unknown) {
    const data = parse(profileInput, input);
    const current = await this.ensure(id, email);
    const result = await this.db.query(
      `UPDATE researchers SET display_name=$2, bio=$3, institution=$4 WHERE id=$1 RETURNING *`,
      [id, data.displayName ?? current.display_name, data.bio ?? current.bio,
        data.institution === undefined ? current.institution : data.institution],
    );
    return result.rows[0];
  }
}

@Controller('researchers')
@UseGuards(AuthGuard)
export class ResearchersController {
  constructor(@Inject(ResearchersService) private readonly researchers: ResearchersService) {}

  @Get('me')
  me(@Req() req: AuthenticatedRequest) { return this.researchers.ensure(req.researcherId, req.email); }

  @Patch('me')
  update(@Req() req: AuthenticatedRequest, @Body() body: unknown) {
    return this.researchers.update(req.researcherId, req.email, body);
  }
}
