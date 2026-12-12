# ResearchBag

ResearchBag is a full-stack research collaboration platform for independent researchers and teams across institutions. It provides private project workspaces, team invitations, revision approval, public publication, discovery, and contributor attribution.

The repository is organized as one pnpm workspace with three TypeScript packages:

| Package | Stack | Responsibility |
| --- | --- | --- |
| [`Server/`](Server/) | NestJS 11, TypeScript, PostgreSQL, Supabase Auth | Versioned REST API, JWT verification, database access, invitations, and SMTP mail |
| [`Web-Ui/`](Web-Ui/) | Next.js 16, React 19, Supabase SSR, TanStack Query | Public pages, authentication, BagBox workspace, project editor, and profile |
| [`Shared/`](Shared/) | TypeScript, Zod 4 | Shared request schemas used by the API and web forms |
| [`Postman/`](Postman/) | Postman workspace | Local API collections and workspace configuration |

## Current stage

The core application flow is implemented:

- Email/password sign-in and sign-up through Supabase Auth
- Protected researcher profiles
- Private project creation and server-backed Markdown drafts
- Local draft recovery and serialized autosave
- Editor and viewer team roles
- Author designation for team publications
- Email invitations with delivery status, resend, and copy-link actions
- Immutable submitted revisions and revision-specific approvals
- Owner-controlled publication after every current member approves
- Public search with text, field, country, sorting, and cursor pagination
- Public publication pages with Markdown, citations, and contributor metadata
- Signed-in publication reporting

The system is functional for local development. A complete end-to-end browser test still requires real Supabase test accounts and a database containing test projects.

## Architecture

```text
Browser
  |
  |-- Supabase Auth (sign-in, sign-up, session cookies)
  |-- Next.js pages and client components
  |
  +-- HTTP /api/v1 --> NestJS API
                         |
                         |-- Supabase JWKS (access-token verification)
                         +-- PostgreSQL (projects, drafts, members,
                                            invitations, revisions, reports)
```

The frontend sends the Supabase access token to private API routes. The API validates it through the configured Supabase project's public JWKS.

- Public publication data is accessible without authentication.
- Private projects and researcher profiles require a bearer token.
- Next.js proxy rules protect `/profile` and `/projects/*` routes.
- `/workspace` is intentionally available to guests as a BagBox preview.
- The browser uses Supabase public values only; never expose a service role key.

## User-facing routes

| Route | Purpose |
| --- | --- |
| `/` | Product overview and BagBox preview |
| `/explore` | Search and browse published research |
| `/publications/[id]` | Public publication, citation, contributors, and report action |
| `/signin` | Email/password sign-in |
| `/signup` | Email/password sign-up |
| `/auth` | Compatibility redirect to sign-in |
| `/workspace` | BagBox preview or signed-in project and invitation dashboard |
| `/projects/new` | Create a private project |
| `/projects/[id]` | Read, edit, submit, invite, approve, and publish a project |
| `/profile` | View and edit the signed-in researcher profile |

## API routes

All API routes are prefixed with `/api/v1`.

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Health check |
| `GET`, `PATCH` | `/researchers/me` | Signed in | Read or update profile |
| `POST` | `/projects` | Signed in | Create a project |
| `GET` | `/projects/mine` | Signed in | List owned or joined projects |
| `GET` | `/projects/invitations/me` | Signed in | List matching pending invitations |
| `POST` | `/projects/invitations/:invitationId/accept` | Signed in | Accept an invitation |
| `GET`, `PATCH` | `/projects/:id` | Member | Read project or save a private draft |
| `POST` | `/projects/:id/submit` | Member | Create an immutable revision |
| `GET` | `/projects/:id/revisions` | Member | Read revision history |
| `POST` | `/projects/:id/invitations` | Owner | Invite a contributor |
| `POST` | `/projects/:id/invitations/:invitationId/resend` | Owner | Resend or retry invitation email |
| `POST` | `/projects/:id/approve` | Member | Approve the current revision |
| `POST` | `/projects/:id/publish` | Owner | Publish after all approvals |
| `GET` | `/publications` | Public | Search published projects |
| `GET` | `/publications/:id` | Public | Read a publication |
| `POST` | `/publications/:id/reports` | Signed in | Report a publication |

Publication search accepts `q`, `field`, `country`, `sort`, `cursor`, and `limit` query parameters.

Example project body:

```json
{
  "title": "Low-cost soil monitoring",
  "summary": "Affordable soil measurements for small farms.",
  "body": "## Research question\nHow can soil moisture be measured affordably?",
  "field": "Agriculture",
  "countryCode": "KE"
}
```

## Prerequisites

- Node.js 24.11 or newer
- pnpm 11.25.0
- A Supabase project with email/password authentication
- PostgreSQL database credentials for that Supabase project
- Optional SMTP credentials for team invitation email

The server requires asymmetric Supabase JWT signing keys so it can verify access tokens through JWKS.

## Local setup

### 1. Configure the shared package

```powershell
cd Shared
pnpm install
pnpm build
```

### 2. Configure the server

Copy `Server/.env.example` to `Server/.env`, then replace placeholders:

```dotenv
PORT=3001
DATABASE_URL=postgresql://<pooler-user>:<encoded-password>@<host>:6543/postgres?pgbouncer=true
DIRECT_URL=postgresql://<pooler-user>:<encoded-password>@<host>:5432/postgres
SUPABASE_URL=https://<project-ref>.supabase.co
CORS_ORIGIN=http://localhost:3000

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=<sender-email>
SMTP_PASS=<smtp-app-password>
SMTP_FROM=<sender-email>
SMTP_FROM_NAME=Researchbag
WEB_URL=http://localhost:3000
```

`DATABASE_URL` can use Supabase transaction pooling. `DIRECT_URL` must be usable by the migration script and can use a session pooler.

Percent-encode reserved password characters in PostgreSQL URLs. The server only requires `DATABASE_URL` and `SUPABASE_URL` at startup; `DIRECT_URL` is required for migrations.

Install and migrate:

```powershell
cd ../Server
pnpm install
pnpm db:migrate
```

Optionally verify SMTP without sending mail:

```powershell
pnpm email:verify
```

Start the API:

```powershell
pnpm dev
```

The health endpoint is `http://localhost:3001/api/v1/health`.

### 3. Configure the web application

Copy `Web-Ui/.env.example` to `Web-Ui/.env.local`:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<public-anon-or-publishable-key>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
API_INTERNAL_URL=http://localhost:3001/api/v1
```

Use the same Supabase project for both applications. `NEXT_PUBLIC_SUPABASE_ANON_KEY` must contain only a browser-safe public key, never a service role key.

Then start the frontend:

```powershell
cd ../Web-Ui
pnpm install
pnpm dev
```

Open `http://localhost:3000`.

## Database model

The migration in `Server/src/schema.sql` creates:

- `researchers`
- `projects`
- `project_members`
- `invitations`
- `project_revisions`
- `project_drafts`
- `project_approvals`
- `publication_reports`

The migration also creates indexes for public search and pending invitations, enables row-level security on all tables, and populates owner authorship for existing team records.

The NestJS API is the application data path. Supabase Data API policies are not used for these tables.

## Publication workflow

1. The owner creates a private project.
2. The project owner or editor saves a private draft.
3. The owner or editor submits the draft as a new revision.
4. Team members review and approve that revision.
5. The owner publishes only after every current member has approved.
6. Publishing locks the project; public endpoints expose the approved content.

Submitting a later draft starts a new revision and resets approval status. Public publication means public readability, not peer review or institutional verification.

## Invitation and email behavior

- A project owner invites a user by email and assigns `EDITOR` or `VIEWER`.
- The owner can mark the invited person as an author.
- A pending invitation appears in BagBox after the invited user signs in with the matching email.
- SMTP delivery is attempted only when server email settings are configured.
- Delivery status is `NOT_CONFIGURED`, `SENT`, or `FAILED`.
- Owners can resend pending invitations or copy the BagBox link.
- Supabase Auth confirmation and password-reset email settings are configured separately in the Supabase dashboard.

## Development commands

Run these from the relevant package directory.

| Package | Command | Purpose |
| --- | --- | --- |
| Shared | `pnpm build` | Build shared Zod schemas |
| Server | `pnpm dev` | Run API with watch mode |
| Server | `pnpm typecheck` | Type-check server |
| Server | `pnpm build` | Compile server |
| Server | `pnpm db:migrate` | Apply `schema.sql` |
| Server | `pnpm email:verify` | Verify SMTP authentication |
| Web UI | `pnpm dev` | Run Next.js development server |
| Web UI | `pnpm typecheck` | Type-check frontend |
| Web UI | `pnpm build` | Create production frontend build |

Clean-checkout order:

```powershell
cd Shared && pnpm install && pnpm build
cd ../Server && pnpm install
cd ../Web-Ui && pnpm install
```

## Implementation map

| Path | Purpose |
| --- | --- |
| `Server/src/main.ts` | Nest module, route prefix, CORS, and startup validation |
| `Server/src/auth.ts` | Supabase JWKS authentication guard |
| `Server/src/db.ts` | PostgreSQL pool |
| `Server/src/projects.ts` | Projects, invitations, revisions, approvals, publications, and reports |
| `Server/src/researchers.ts` | Researcher profile endpoints |
| `Server/src/mail.ts` | Nodemailer invitation delivery |
| `Server/src/schema.sql` | Database schema and indexes |
| `Server/src/migrate.ts` | Idempotent schema migration |
| `Web-Ui/app/` | App Router pages |
| `Web-Ui/components/` | Shared layout and application components |
| `Web-Ui/lib/` | API and Supabase clients |
| `Web-Ui/proxy.ts` | Next.js route protection |
| `Shared/src/index.ts` | Shared Zod schemas |

## Verification and known limits

Server and frontend type checks and builds have passed in the current workspace. The server and both PostgreSQL pooler configurations have also been exercised through migrations and public API checks.

Known limitations:

- Authenticated create, invite, approve, and publish flows need real Supabase test accounts for browser verification.
- Authenticated project creation and profile updates require matching researcher and auth identities.
- There is no moderation dashboard or report-review workflow.
- Markdown is rendered in a restricted read mode; rich text, uploads, comments, and concurrent editing are not implemented.
- Published content is locked and has no correction or withdrawal workflow.
- Invitations do not currently expire or revoke.
- Next.js locale switching and translation of every screen are not complete.
- Dark mode and institutional verification are not implemented.

## Security

- Never commit `.env`, `.env.local`, database passwords, SMTP passwords, or Supabase service role keys.
- Use public Supabase keys in `NEXT_PUBLIC_*` values.
- Keep `SMTP_PASS` and private database credentials in server-side environment variables.
- Review the repository's ignore rules before adding environment or generated files.
