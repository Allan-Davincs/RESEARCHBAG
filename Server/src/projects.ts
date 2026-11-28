import { BadRequestException, Body, ConflictException, Controller, ForbiddenException, Get, Injectable, NotFoundException, Param, ParseUUIDPipe, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { AuthGuard, AuthenticatedRequest } from './auth.js';
import { Database } from './db.js';
import { ResearchersService } from './researchers.js';
import { invitationInput, parse, projectInput, updateProjectInput } from './validation.js';

type Project = { id: string; owner_id: string; title: string; summary: string; body: string; field: string; revision: number; status: string };
type Member = { researcher_id: string; role: string; approved_revision: number | null };

@Injectable()
export class ProjectsService {
  constructor(private readonly db: Database, private readonly researchers: ResearchersService) {}

  private async project(id: string): Promise<Project> {
    const result = await this.db.query<Project>('SELECT * FROM projects WHERE id=$1', [id]);
    if (!result.rows[0]) throw new NotFoundException('Project not found');
    return result.rows[0];
  }

  private async member(id: string, researcherId: string): Promise<Member> {
    const result = await this.db.query<Member>('SELECT * FROM project_members WHERE project_id=$1 AND researcher_id=$2', [id, researcherId]);
    if (!result.rows[0]) throw new ForbiddenException('Project access denied');
    return result.rows[0];
  }

  async create(userId: string, email: string, input: unknown) {
    const data = parse(projectInput, input);
    await this.researchers.ensure(userId, email);
    const id = randomUUID();
    return this.db.transaction(async client => {
      const result = await client.query<Project>(
        'INSERT INTO projects (id, owner_id, title, summary, body, field) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
        [id, userId, data.title, data.summary, data.body, data.field],
      );
      await client.query('INSERT INTO project_members (project_id, researcher_id, role) VALUES ($1,$2,\'OWNER\')', [id, userId]);
      await client.query('INSERT INTO project_revisions (project_id, revision, title, summary, body, field, changed_by) VALUES ($1,1,$2,$3,$4,$5,$6)',
        [id, data.title, data.summary, data.body, data.field, userId]);
      return result.rows[0];
    });
  }

  async mine(userId: string) {
    const result = await this.db.query(
      `SELECT p.id,p.title,p.summary,p.field,p.status,p.revision,p.updated_at,m.role
       FROM projects p JOIN project_members m ON m.project_id=p.id
       WHERE m.researcher_id=$1 ORDER BY p.updated_at DESC`, [userId]);
    return result.rows;
  }

  async get(id: string, userId: string) {
    const project = await this.project(id);
    if (project.status !== 'PUBLISHED') await this.member(id, userId);
    const members = await this.db.query(
      `SELECT r.id,r.display_name,r.institution,m.role,m.approved_revision
       FROM project_members m JOIN researchers r ON r.id=m.researcher_id WHERE m.project_id=$1 ORDER BY m.joined_at`, [id]);
    return { ...project, members: members.rows };
  }

  async update(id: string, userId: string, input: unknown) {
    const data = parse(updateProjectInput, input);
    return this.db.transaction(async client => {
      const locked = await client.query<Project>('SELECT * FROM projects WHERE id=$1 FOR UPDATE', [id]);
      const project = locked.rows[0];
      if (!project) throw new NotFoundException('Project not found');
      const membership = await client.query<Member>('SELECT * FROM project_members WHERE project_id=$1 AND researcher_id=$2', [id, userId]);
      if (!membership.rows[0] || membership.rows[0].role === 'VIEWER') throw new ForbiddenException('Editing requires owner or editor role');
      if (project.status !== 'PRIVATE') throw new ConflictException('Published projects cannot be edited in this version');
      const result = await client.query<Project>(
        `UPDATE projects SET title=$2,summary=$3,body=$4,field=$5,revision=revision+1,updated_at=now()
         WHERE id=$1 RETURNING *`,
        [id, data.title ?? project.title, data.summary ?? project.summary, data.body ?? project.body, data.field ?? project.field],
      );
      const next = result.rows[0];
      await client.query(
        'INSERT INTO project_revisions (project_id,revision,title,summary,body,field,changed_by) VALUES ($1,$2,$3,$4,$5,$6,$7)',
        [id, next.revision, next.title, next.summary, next.body, next.field, userId],
      );
      return next;
    });
  }

  async revisions(id: string, userId: string) {
    await this.member(id, userId);
    const result = await this.db.query(
      'SELECT revision,title,summary,body,field,changed_by,created_at FROM project_revisions WHERE project_id=$1 ORDER BY revision DESC', [id]);
    return result.rows;
  }

  async invite(id: string, userId: string, input: unknown) {
    const data = parse(invitationInput, input);
    try {
      return await this.db.transaction(async client => {
        const project = await client.query<Project>('SELECT * FROM projects WHERE id=$1 FOR UPDATE', [id]);
        if (!project.rows[0]) throw new NotFoundException('Project not found');
        if (project.rows[0].owner_id !== userId) throw new ForbiddenException('Only the owner can invite');
        if (project.rows[0].status !== 'PRIVATE') throw new ConflictException('Project is already published');
        const existing = await client.query(
          `SELECT 1 FROM project_members m JOIN researchers r ON r.id=m.researcher_id
           WHERE m.project_id=$1 AND lower(r.email)=lower($2)`, [id, data.email]);
        if (existing.rowCount) throw new ConflictException('Researcher is already a member');
        const result = await client.query(
          `INSERT INTO invitations (id,project_id,email,role,invited_by)
           VALUES ($1,$2,$3,$4,$5) RETURNING id,project_id,email,role,status,created_at`,
          [randomUUID(), id, data.email.toLowerCase(), data.role, userId]);
        return result.rows[0];
      });
    } catch (error) {
      if ((error as { code?: string }).code === '23505') throw new ConflictException('Invitation already pending');
      throw error;
    }
  }

  async myInvitations(email: string) {
    const result = await this.db.query(
      `SELECT i.id,i.project_id,i.role,i.created_at,p.title FROM invitations i
       JOIN projects p ON p.id=i.project_id WHERE lower(i.email)=lower($1) AND i.status='PENDING'`, [email]);
    return result.rows;
  }

  async accept(invitationId: string, userId: string, email: string) {
    await this.researchers.ensure(userId, email);
    return this.db.transaction(async client => {
      const result = await client.query<{ project_id: string; role: string }>(
        `SELECT project_id,role FROM invitations WHERE id=$1 AND lower(email)=lower($2) AND status='PENDING' FOR UPDATE`,
        [invitationId, email]);
      const invitation = result.rows[0];
      if (!invitation) throw new NotFoundException('Invitation not found');
      const project = await client.query<Project>('SELECT * FROM projects WHERE id=$1 FOR UPDATE', [invitation.project_id]);
      if (project.rows[0]?.status !== 'PRIVATE') throw new ConflictException('Project is already published');
      await client.query('INSERT INTO project_members (project_id,researcher_id,role) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING',
        [invitation.project_id, userId, invitation.role]);
      await client.query("UPDATE invitations SET status='ACCEPTED' WHERE id=$1", [invitationId]);
      return { projectId: invitation.project_id, role: invitation.role };
    });
  }

  async approve(id: string, userId: string) {
    return this.db.transaction(async client => {
      const project = await client.query<Project>('SELECT * FROM projects WHERE id=$1 FOR UPDATE', [id]);
      if (!project.rows[0]) throw new NotFoundException('Project not found');
      if (project.rows[0].status !== 'PRIVATE') throw new ConflictException('Project is already published');
      const result = await client.query(
        `UPDATE project_members SET approved_revision=$3 WHERE project_id=$1 AND researcher_id=$2 RETURNING role,approved_revision`,
        [id, userId, project.rows[0].revision]);
      if (!result.rows[0]) throw new ForbiddenException('Project access denied');
      return result.rows[0];
    });
  }

  async publish(id: string, userId: string) {
    return this.db.transaction(async client => {
      const result = await client.query<Project>('SELECT * FROM projects WHERE id=$1 FOR UPDATE', [id]);
      const project = result.rows[0];
      if (!project) throw new NotFoundException('Project not found');
      if (project.owner_id !== userId) throw new ForbiddenException('Only the owner can publish');
      if (project.status !== 'PRIVATE') throw new ConflictException('Already published');
      if (!project.body.trim()) throw new BadRequestException('A readable project body is required');
      const pending = await client.query(
        `SELECT count(*)::int AS count FROM project_members WHERE project_id=$1 AND approved_revision IS DISTINCT FROM $2`,
        [id, project.revision]);
      if (pending.rows[0].count > 0) throw new ConflictException('All members must approve the current revision');
      const published = await client.query<Project>(
        "UPDATE projects SET status='PUBLISHED',published_at=now(),updated_at=now() WHERE id=$1 RETURNING *", [id]);
      return published.rows[0];
    });
  }

  async publicList() {
    const result = await this.db.query(
      `SELECT id,title,summary,field,published_at FROM projects WHERE status='PUBLISHED' ORDER BY published_at DESC LIMIT 50`);
    return result.rows;
  }

  async publicGet(id: string) {
    const result = await this.db.query<Project>("SELECT * FROM projects WHERE id=$1 AND status='PUBLISHED'", [id]);
    if (!result.rows[0]) throw new NotFoundException('Publication not found');
    const members = await this.db.query(
      `SELECT r.id,r.display_name,r.institution,m.role FROM project_members m
       JOIN researchers r ON r.id=m.researcher_id WHERE m.project_id=$1 ORDER BY m.joined_at`, [id]);
    return { ...result.rows[0], members: members.rows };
  }
}

@Controller('projects')
@UseGuards(AuthGuard)
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}
  @Post() create(@Req() req: AuthenticatedRequest, @Body() body: unknown) { return this.projects.create(req.researcherId, req.email, body); }
  @Get('mine') mine(@Req() req: AuthenticatedRequest) { return this.projects.mine(req.researcherId); }
  @Get('invitations/me') invitations(@Req() req: AuthenticatedRequest) { return this.projects.myInvitations(req.email); }
  @Post('invitations/:invitationId/accept') accept(@Param('invitationId', ParseUUIDPipe) id: string, @Req() req: AuthenticatedRequest) { return this.projects.accept(id, req.researcherId, req.email); }
  @Get(':id') get(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthenticatedRequest) { return this.projects.get(id, req.researcherId); }
  @Patch(':id') update(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthenticatedRequest, @Body() body: unknown) { return this.projects.update(id, req.researcherId, body); }
  @Get(':id/revisions') revisions(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthenticatedRequest) { return this.projects.revisions(id, req.researcherId); }
  @Post(':id/invitations') invite(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthenticatedRequest, @Body() body: unknown) { return this.projects.invite(id, req.researcherId, body); }
  @Post(':id/approve') approve(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthenticatedRequest) { return this.projects.approve(id, req.researcherId); }
  @Post(':id/publish') publish(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthenticatedRequest) { return this.projects.publish(id, req.researcherId); }
}

@Controller('publications')
export class PublicationsController {
  constructor(private readonly projects: ProjectsService) {}
  @Get() list() { return this.projects.publicList(); }
  @Get(':id') get(@Param('id', ParseUUIDPipe) id: string) { return this.projects.publicGet(id); }
}
