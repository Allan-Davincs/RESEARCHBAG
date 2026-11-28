import { BadRequestException, Body, ConflictException, Controller, ForbiddenException, Get, Inject, Injectable, Logger, NotFoundException, Param, ParseUUIDPipe, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { AuthGuard, AuthenticatedRequest } from './auth.js';
import { Database } from './db.js';
import { MailService } from './mail.js';
import { ResearchersService } from './researchers.js';
import { invitationInput, parse, projectInput, publicationReportInput, publicationSearchInput, updateProjectInput } from './validation.js';

type Project = { id: string; owner_id: string; title: string; summary: string; body: string; field: string; country_code: string | null; revision: number; status: string };
type Member = { researcher_id: string; role: string; approved_revision: number | null };
type PendingInvitation = { id: string; project_id: string; email: string; role: string; is_author: boolean; email_status: string; email_sent_at: Date | string | null; created_at: Date | string; title?: string };

@Injectable()
export class ProjectsService {
  private readonly logger = new Logger(ProjectsService.name);
  constructor(@Inject(Database) private readonly db: Database, @Inject(ResearchersService) private readonly researchers: ResearchersService, @Inject(MailService) private readonly mail: MailService) {}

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
        'INSERT INTO projects (id, owner_id, title, summary, body, field, country_code, revision) VALUES ($1,$2,$3,$4,$5,$6,$7,0) RETURNING *',
        [id, userId, data.title, data.summary, data.body, data.field, data.countryCode ?? null],
      );
      await client.query('INSERT INTO project_members (project_id, researcher_id, role, is_author) VALUES ($1,$2,\'OWNER\',true)', [id, userId]);
      await client.query('INSERT INTO project_drafts (project_id,title,summary,body,field,country_code) VALUES ($1,$2,$3,$4,$5,$6)',
        [id, data.title, data.summary, data.body, data.field, data.countryCode ?? null]);
      return result.rows[0];
    });
  }

  async mine(userId: string) {
    const result = await this.db.query(
      `SELECT p.id,coalesce(d.title,p.title) AS title,coalesce(d.summary,p.summary) AS summary,
       coalesce(d.field,p.field) AS field,p.status,p.revision,p.updated_at,m.role
       FROM projects p JOIN project_members m ON m.project_id=p.id
       LEFT JOIN project_drafts d ON d.project_id=p.id
       WHERE m.researcher_id=$1 ORDER BY p.updated_at DESC`, [userId]);
    return result.rows;
  }

  async get(id: string, userId: string) {
    const project = await this.project(id);
    if (project.status !== 'PUBLISHED') await this.member(id, userId);
    const members = await this.db.query(
      `SELECT r.id,r.display_name,r.institution,m.role,m.is_author,m.approved_revision
       FROM project_members m JOIN researchers r ON r.id=m.researcher_id WHERE m.project_id=$1 ORDER BY m.joined_at`, [id]);
    const draft = project.status === 'PRIVATE' && await this.db.query(
      'SELECT title,summary,body,field,country_code,updated_at FROM project_drafts WHERE project_id=$1', [id]);
    const approvals = await this.db.query(
      `SELECT a.researcher_id,a.revision,a.approved_at,r.display_name
       FROM project_approvals a JOIN researchers r ON r.id=a.researcher_id
       WHERE a.project_id=$1 ORDER BY a.approved_at DESC`, [id]);
    const invitations = project.owner_id === userId && project.status === 'PRIVATE'
      ? await this.db.query<PendingInvitation>(
        `SELECT id,project_id,email,role,is_author,email_status,email_sent_at,created_at
         FROM invitations WHERE project_id=$1 AND status='PENDING' ORDER BY created_at DESC`, [id])
      : null;
    return { ...project, members: members.rows, draft: draft ? draft.rows[0] ?? null : null, approvals: approvals.rows, invitations: invitations?.rows ?? [] };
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
      const current = await client.query<Project>('SELECT * FROM project_drafts WHERE project_id=$1 FOR UPDATE', [id]);
      const draft = current.rows[0] ?? project;
      const result = await client.query(
        `INSERT INTO project_drafts (project_id,title,summary,body,field,country_code,updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,now())
         ON CONFLICT (project_id) DO UPDATE SET title=$2,summary=$3,body=$4,field=$5,country_code=$6,updated_at=now()
         RETURNING title,summary,body,field,country_code,updated_at`,
        [id, data.title ?? draft.title, data.summary ?? draft.summary, data.body ?? draft.body,
          data.field ?? draft.field, data.countryCode === undefined ? draft.country_code : data.countryCode],
      );
      await client.query('UPDATE projects SET updated_at=now() WHERE id=$1', [id]);
      return result.rows[0];
    });
  }

  async submit(id: string, userId: string) {
    return this.db.transaction(async client => {
      const result = await client.query<Project>('SELECT * FROM projects WHERE id=$1 FOR UPDATE', [id]);
      const project = result.rows[0];
      if (!project) throw new NotFoundException('Project not found');
      if (project.status !== 'PRIVATE') throw new ConflictException('Published projects cannot be submitted');
      const membership = await client.query<Member>('SELECT * FROM project_members WHERE project_id=$1 AND researcher_id=$2', [id, userId]);
      if (!membership.rows[0] || membership.rows[0].role === 'VIEWER') throw new ForbiddenException('Submitting requires owner or editor role');
      const draft = await client.query<Project>('SELECT * FROM project_drafts WHERE project_id=$1 FOR UPDATE', [id]);
      if (!draft.rows[0]) throw new NotFoundException('Draft not found');
      if (!draft.rows[0].body.trim()) throw new BadRequestException('Add readable content before submitting for approval');
      if (project.revision > 0 && draft.rows[0].title === project.title &&
          draft.rows[0].summary === project.summary && draft.rows[0].body === project.body &&
          draft.rows[0].field === project.field && draft.rows[0].country_code === project.country_code) {
        throw new ConflictException('No changes to submit');
      }
      const next = await client.query<Project>(
        `UPDATE projects SET title=$2,summary=$3,body=$4,field=$5,country_code=$6,
         revision=revision+1,updated_at=now() WHERE id=$1 RETURNING *`,
        [id,draft.rows[0].title,draft.rows[0].summary,draft.rows[0].body,draft.rows[0].field,draft.rows[0].country_code],
      );
      await client.query(
        'INSERT INTO project_revisions (project_id,revision,title,summary,body,field,country_code,changed_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
        [id,next.rows[0].revision,draft.rows[0].title,draft.rows[0].summary,draft.rows[0].body,draft.rows[0].field,draft.rows[0].country_code,userId],
      );
      return next.rows[0];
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
    let invitation: PendingInvitation;
    try {
      invitation = await this.db.transaction(async client => {
        const project = await client.query<Project>('SELECT * FROM projects WHERE id=$1 FOR UPDATE', [id]);
        if (!project.rows[0]) throw new NotFoundException('Project not found');
        if (project.rows[0].owner_id !== userId) throw new ForbiddenException('Only the owner can invite');
        if (project.rows[0].status !== 'PRIVATE') throw new ConflictException('Project is already published');
        const draftTitle = await client.query<{ title: string }>('SELECT title FROM project_drafts WHERE project_id=$1', [id]);
        const existing = await client.query(
          `SELECT 1 FROM project_members m JOIN researchers r ON r.id=m.researcher_id
           WHERE m.project_id=$1 AND lower(r.email)=lower($2)`, [id, data.email]);
        if (existing.rowCount) throw new ConflictException('Researcher is already a member');
        const result = await client.query<PendingInvitation>(
          `INSERT INTO invitations (id,project_id,email,role,is_author,invited_by)
           VALUES ($1,$2,$3,$4,$5,$6) RETURNING id,project_id,email,role,is_author,email_status,created_at`,
          [randomUUID(), id, data.email.toLowerCase(), data.role, data.isAuthor, userId]);
        return { ...result.rows[0], title: draftTitle.rows[0]?.title ?? project.rows[0].title };
      });
    } catch (error) {
      if ((error as { code?: string }).code === '23505') throw new ConflictException('Invitation already pending');
      throw error;
    }
    return this.deliverInvitation(invitation);
  }

  private async deliverInvitation(invitation: PendingInvitation) {
    const delivery = await this.mail.sendInvitation({
      email: invitation.email, title: invitation.title ?? 'Research project',
      role: invitation.role, isAuthor: invitation.is_author,
    });
    try {
      await this.db.query(
        `UPDATE invitations SET email_status=$2,email_sent_at=CASE WHEN $2='SENT' THEN now() ELSE email_sent_at END
         WHERE id=$1`, [invitation.id, delivery]);
    } catch {
      this.logger.warn('Invitation delivery status could not be saved.');
    }
    return { ...invitation, delivery };
  }

  async resendInvitation(id: string, invitationId: string, userId: string) {
    const result = await this.db.query<PendingInvitation>(
      `SELECT i.id,i.project_id,i.email,i.role,i.is_author,i.email_status,i.email_sent_at,coalesce(d.title,p.title) AS title
       FROM invitations i JOIN projects p ON p.id=i.project_id LEFT JOIN project_drafts d ON d.project_id=p.id
       WHERE i.id=$1 AND i.project_id=$2 AND p.owner_id=$3 AND p.status='PRIVATE' AND i.status='PENDING'`,
      [invitationId,id,userId]);
    if (!result.rows[0]) throw new NotFoundException('Pending invitation not found');
    if (result.rows[0].email_status === 'SENT' && result.rows[0].email_sent_at &&
        Date.now() - new Date(result.rows[0].email_sent_at).getTime() < 60_000) {
      throw new ConflictException('Wait one minute before resending this email');
    }
    return this.deliverInvitation(result.rows[0]);
  }

  async myInvitations(email: string) {
    const result = await this.db.query(
      `SELECT i.id,i.project_id,i.role,i.is_author,i.created_at,p.title FROM invitations i
       JOIN projects p ON p.id=i.project_id WHERE lower(i.email)=lower($1) AND i.status='PENDING'`, [email]);
    return result.rows;
  }

  async accept(invitationId: string, userId: string, email: string) {
    await this.researchers.ensure(userId, email);
    return this.db.transaction(async client => {
      const result = await client.query<{ project_id: string; role: string; is_author: boolean }>(
        `SELECT project_id,role,is_author FROM invitations WHERE id=$1 AND lower(email)=lower($2) AND status='PENDING' FOR UPDATE`,
        [invitationId, email]);
      const invitation = result.rows[0];
      if (!invitation) throw new NotFoundException('Invitation not found');
      const project = await client.query<Project>('SELECT * FROM projects WHERE id=$1 FOR UPDATE', [invitation.project_id]);
      if (project.rows[0]?.status !== 'PRIVATE') throw new ConflictException('Project is already published');
      await client.query('INSERT INTO project_members (project_id,researcher_id,role,is_author) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING',
        [invitation.project_id, userId, invitation.role, invitation.is_author]);
      await client.query("UPDATE invitations SET status='ACCEPTED' WHERE id=$1", [invitationId]);
      return { projectId: invitation.project_id, role: invitation.role };
    });
  }

  async approve(id: string, userId: string) {
    return this.db.transaction(async client => {
      const project = await client.query<Project>('SELECT * FROM projects WHERE id=$1 FOR UPDATE', [id]);
      if (!project.rows[0]) throw new NotFoundException('Project not found');
      if (project.rows[0].status !== 'PRIVATE') throw new ConflictException('Project is already published');
      if (project.rows[0].revision < 1) throw new ConflictException('Submit a revision before approving');
      const result = await client.query(
        `UPDATE project_members SET approved_revision=$3,approved_at=now() WHERE project_id=$1 AND researcher_id=$2 RETURNING role,approved_revision,approved_at`,
        [id, userId, project.rows[0].revision]);
      if (!result.rows[0]) throw new ForbiddenException('Project access denied');
      await client.query(
        `INSERT INTO project_approvals (project_id,researcher_id,revision) VALUES ($1,$2,$3)
         ON CONFLICT (project_id,researcher_id,revision) DO NOTHING`,
        [id,userId,project.rows[0].revision]);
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
      if (project.revision < 1) throw new ConflictException('Submit a revision for approval first');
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

  async publicList(input: unknown) {
    const search = parse(publicationSearchInput, input);
    let after: { publishedAt: string; id: string } | null = null;
    if (search.cursor) {
      try {
        const value = JSON.parse(Buffer.from(search.cursor, 'base64url').toString('utf8'));
        if (typeof value.publishedAt !== 'string' || !Number.isFinite(Date.parse(value.publishedAt)) ||
            typeof value.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(value.id)) throw new Error('Invalid cursor');
        after = value;
      } catch { throw new BadRequestException('Invalid search cursor'); }
    }
    const order = search.sort === 'oldest' ? 'ASC' : 'DESC';
    const comparison = search.sort === 'oldest' ? '>' : '<';
    const values = [search.q || null, search.field || null, search.country || null,
      after?.publishedAt ?? null, after?.id ?? null, search.limit + 1];
    const result = await this.db.query(
      `SELECT id,title,summary,field,country_code,published_at FROM projects
       WHERE status='PUBLISHED'
       AND ($1::text IS NULL OR to_tsvector('simple',coalesce(title,'') || ' ' || coalesce(summary,'') || ' ' || coalesce(body,'')) @@ plainto_tsquery('simple',$1))
       AND ($2::text IS NULL OR lower(field)=lower($2))
       AND ($3::text IS NULL OR country_code=$3)
       AND ($4::timestamptz IS NULL OR (published_at,id) ${comparison} ($4::timestamptz,$5::uuid))
       ORDER BY published_at ${order},id ${order} LIMIT $6`, values);
    const items = result.rows.slice(0,search.limit);
    const last = items.at(-1) as { published_at?: Date | string; id?: string } | undefined;
    return {
      items,
      nextCursor: result.rows.length > search.limit && last
        ? Buffer.from(JSON.stringify({ publishedAt: new Date(last.published_at!).toISOString(), id: last.id })).toString('base64url')
        : null,
    };
  }

  async publicGet(id: string) {
    const result = await this.db.query<Project>("SELECT * FROM projects WHERE id=$1 AND status='PUBLISHED'", [id]);
    if (!result.rows[0]) throw new NotFoundException('Publication not found');
    const members = await this.db.query(
      `SELECT r.id,r.display_name,r.institution,m.role,m.is_author FROM project_members m
       JOIN researchers r ON r.id=m.researcher_id WHERE m.project_id=$1 ORDER BY m.joined_at`, [id]);
    return { ...result.rows[0], members: members.rows };
  }

  async report(id: string, userId: string, email: string, input: unknown) {
    const data = parse(publicationReportInput, input);
    await this.researchers.ensure(userId, email);
    try {
      const result = await this.db.query(
        `INSERT INTO publication_reports (id,project_id,reporter_id,reason,details)
         SELECT $1,id,$3,$4,$5 FROM projects WHERE id=$2 AND status='PUBLISHED'
         RETURNING id,created_at`,
        [randomUUID(),id,userId,data.reason,data.details],
      );
      if (!result.rows[0]) throw new NotFoundException('Publication not found');
      return result.rows[0];
    } catch (error) {
      if ((error as { code?: string }).code === '23505') throw new ConflictException('You already reported this publication');
      throw error;
    }
  }
}

@Controller('projects')
@UseGuards(AuthGuard)
export class ProjectsController {
  constructor(@Inject(ProjectsService) private readonly projects: ProjectsService) {}
  @Post() create(@Req() req: AuthenticatedRequest, @Body() body: unknown) { return this.projects.create(req.researcherId, req.email, body); }
  @Get('mine') mine(@Req() req: AuthenticatedRequest) { return this.projects.mine(req.researcherId); }
  @Get('invitations/me') invitations(@Req() req: AuthenticatedRequest) { return this.projects.myInvitations(req.email); }
  @Post('invitations/:invitationId/accept') accept(@Param('invitationId', ParseUUIDPipe) id: string, @Req() req: AuthenticatedRequest) { return this.projects.accept(id, req.researcherId, req.email); }
  @Get(':id') get(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthenticatedRequest) { return this.projects.get(id, req.researcherId); }
  @Patch(':id') update(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthenticatedRequest, @Body() body: unknown) { return this.projects.update(id, req.researcherId, body); }
  @Post(':id/submit') submit(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthenticatedRequest) { return this.projects.submit(id, req.researcherId); }
  @Get(':id/revisions') revisions(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthenticatedRequest) { return this.projects.revisions(id, req.researcherId); }
  @Post(':id/invitations') invite(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthenticatedRequest, @Body() body: unknown) { return this.projects.invite(id, req.researcherId, body); }
  @Post(':id/invitations/:invitationId/resend') resendInvitation(@Param('id', ParseUUIDPipe) id: string, @Param('invitationId', ParseUUIDPipe) invitationId: string, @Req() req: AuthenticatedRequest) { return this.projects.resendInvitation(id, invitationId, req.researcherId); }
  @Post(':id/approve') approve(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthenticatedRequest) { return this.projects.approve(id, req.researcherId); }
  @Post(':id/publish') publish(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthenticatedRequest) { return this.projects.publish(id, req.researcherId); }
}

@Controller('publications')
export class PublicationsController {
  constructor(@Inject(ProjectsService) private readonly projects: ProjectsService) {}
  @Get() list(@Query() query: unknown) { return this.projects.publicList(query); }
  @Get(':id') get(@Param('id', ParseUUIDPipe) id: string) { return this.projects.publicGet(id); }
  @Post(':id/reports') @UseGuards(AuthGuard) report(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthenticatedRequest, @Body() body: unknown) { return this.projects.report(id, req.researcherId, req.email, body); }
}
