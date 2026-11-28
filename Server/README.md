# ResearchBag server

ResearchBag is a research collaboration platform open to researchers across institutions and to independent researchers. This repository contains the first server slice: private team projects that can become public, readable publications after contributor approval.

## Development stages and change log

### Environment template ignore rule (2026-11-28)

- Updated `.gitignore` to ignore `.env.example` as requested. The local template file remains available in this workspace.

### Workspace organization (2026-11-28)

- Moved the complete server project, including dependencies and compiled output, into `Server/`.
- Preserved the pre-existing image at `Server/assets/1001070856.jpg` so the workspace root contains only `Postman/` and `Server/`.
- Run all commands below from the `Server/` directory.

### Package manager update (2026-11-28)

- Switched the server to pnpm 11.25.0, generated `pnpm-lock.yaml`, and removed `package-lock.json`.
- Approved the `esbuild` install script required by the existing TypeScript development tooling in `pnpm-workspace.yaml`.

### Supabase connection configuration (2026-11-28)

- Added the supplied Supabase project and pooler hosts to `.env.example` and the ignored local `.env`, with password placeholders.
- Set the API to continue using the transaction-mode `DATABASE_URL` and changed migrations to use session-mode `DIRECT_URL`.
- Enabled row level security on all ResearchBag tables. The browser uses the NestJS API for project data; there are no direct Supabase Data API policies for these tables.
- Kept actual database passwords out of the repository.

### Supabase connection and schema verification (2026-11-28)

- Normalized special characters in the password portion of both ignored local `.env` URLs using percent encoding; no credentials were printed.
- Connected successfully through both the transaction-mode and session-mode poolers.
- Ran `pnpm db:migrate` against the session-mode connection.
- Verified that `researchers`, `projects`, `project_members`, `invitations`, and `project_revisions` exist in `public` and have row level security enabled.

### Stage 1 — Server foundation (2026-11-28)

- Created a TypeScript/NestJS HTTP server with a versioned `/api/v1` route prefix and a health endpoint.
- Added PostgreSQL access through `pg` and an initial SQL schema. SQL is parameterized throughout the API. The schema has researchers, projects, team members, invitations, and immutable revision snapshots.
- Added environment configuration and scripts for development, type checking, building, starting, and applying the initial schema.
- Added `.gitignore` so local secrets and installed dependencies stay out of source control.
- Added optional `CORS_ORIGIN` configuration for an approved web client origin.

### Stage 2 — Researcher identity and private work (2026-11-28)

- Added verification of Supabase access tokens using Supabase's JWKS endpoint. Protected routes require a valid bearer token.
- The Supabase project must use an asymmetric JWT signing key so its public JWKS contains the verification key.
- Added `GET` and `PATCH /researchers/me`. The first authenticated request creates a local researcher row linked to the Supabase user ID.
- Added private project creation, listing, reading, and editing. Owners and editors can edit; viewers can read. Each edit creates a new project revision.

### Stage 3 — Teams and publication (2026-11-28)

- Added owner-created email invitations for editor or viewer roles. An invited researcher accepts while signed in with the invited email address. The API does not send invitation email yet.
- Invitation creation and publication lock the project row, preventing a new invitation from being created after publication wins a concurrent request.
- Added per-member approval of the current revision. Any edit increases the revision, so previous approvals no longer authorize publication.
- Added owner-controlled publication. Publication requires a readable body and approval from every current member. Published projects are readable through public endpoints and cannot be edited in this initial version.

## Prerequisites

- Node.js 24.11 or newer
- PostgreSQL
- A Supabase project configured for user authentication

The API uses Supabase to verify identity. It connects to PostgreSQL through the transaction-mode pooler in `DATABASE_URL`; the migration script uses the session-mode pooler in `DIRECT_URL`.

| Connection | Host and port | Used by |
| --- | --- | --- |
| Direct database endpoint | `db.rpafuqrmwxlvbyzygnfa.supabase.co:5432` | Reference only; not required by these scripts |
| Shared transaction pooler | `aws-0-eu-central-1.pooler.supabase.com:6543` | API via `DATABASE_URL` |
| Shared session pooler | `aws-0-eu-central-1.pooler.supabase.com:5432` | Migration via `DIRECT_URL` |

All three refer to database `postgres`. The direct endpoint uses user `postgres`; the shared poolers use user `postgres.rpafuqrmwxlvbyzygnfa`.

## Run locally

1. In the existing ignored `.env`, replace `[YOUR-PASSWORD]` in both database URLs with your database password. Percent-encode reserved URL characters in the password, such as `@`, `:`, `/`, and `#`.
2. Run `pnpm install`.
3. Confirm the Supabase project has an asymmetric JWT signing key and that the database is accessible from your network.
4. Run `pnpm db:migrate` to create the initial ResearchBag tables in the existing Supabase database.
5. Run `pnpm dev`.
6. Open `http://localhost:3001/api/v1/health`.

Send authenticated requests with `Authorization: Bearer <Supabase access token>`. The API does not provide a sign-up route; a web client can use Supabase Auth to register and sign in, then call this server.

## API routes

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/v1/health` | Public | Server status |
| GET, PATCH | `/api/v1/researchers/me` | Signed in | Read or update own profile |
| POST | `/api/v1/projects` | Signed in | Create private project |
| GET | `/api/v1/projects/mine` | Signed in | List own projects |
| GET | `/api/v1/projects/:id` | Member, or anyone after publication | Read project and contributors |
| PATCH | `/api/v1/projects/:id` | Owner or editor | Update private project; records a revision |
| GET | `/api/v1/projects/:id/revisions` | Member | Read project history |
| POST | `/api/v1/projects/:id/invitations` | Owner | Invite contributor by email |
| GET | `/api/v1/projects/invitations/me` | Signed in | List pending invitations |
| POST | `/api/v1/projects/invitations/:invitationId/accept` | Invited user | Join a team |
| POST | `/api/v1/projects/:id/approve` | Member | Approve current revision |
| POST | `/api/v1/projects/:id/publish` | Owner | Publish after all approvals |
| GET | `/api/v1/publications` | Public | List recent publications |
| GET | `/api/v1/publications/:id` | Public | Read publication and contributors |

Example project request body:

```json
{
  "title": "Low-cost soil monitoring",
  "summary": "A team project exploring affordable soil measurements for small farms.",
  "body": "## Question\nHow can soil moisture be measured affordably?",
  "field": "Agriculture and engineering"
}
```

Invitation body: `{ "email": "teammate@example.com", "role": "EDITOR" }`. A `VIEWER` can read and approve but cannot edit. Every member's approval is required before the owner can publish.

## File map

| File | Change |
| --- | --- |
| `src/main.ts` | Nest application, route registration, health endpoint, CORS configuration |
| `src/auth.ts` | Supabase JWT verification guard |
| `src/db.ts` | PostgreSQL pool and transaction helper |
| `src/schema.sql`, `src/migrate.ts` | Initial data model and bootstrap migration |
| `src/researchers.ts` | Local researcher identity and profile endpoints |
| `src/projects.ts` | Private projects, team invitations, revision history, approvals, and public publications |
| `src/validation.ts` | Input validation and partial-update rules |
| `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `tsconfig.json` | Dependencies, pnpm lock and build approval, scripts, and TypeScript settings |
| `.env.example`, `.gitignore` | Local configuration template and ignored outputs/secrets |

## Current limits and next stage

- The initial migration is an idempotent bootstrap script, not a versioned migration system. Future schema changes need numbered migrations before deployment.
- The server has no document upload, rich editor, comments, search, moderation queue, DOI service, or institutional verification yet. These require their own product and security design.
- Public publication currently means project content becomes readable; it does **not** mean peer review or institutional endorsement.
- Invitations have no delivery, expiry, or revocation yet. Owners must share invitation details outside the platform for this first slice.
- Published content is locked. Corrections and withdrawals need a policy and versioned publication workflow before real research is hosted.
- Supabase hosts and a local password are configured in the ignored `.env`. Keep that file private. Authenticated API flows still require a Supabase user session for end-to-end testing.

## Verification record

- Initial npm installation and build passed before the package manager switch.
- `pnpm install --frozen-lockfile`: passed after the pnpm migration.
- `pnpm typecheck`: passed.
- Server startup: passed with placeholder configuration; Nest registered all routes.
- Focused partial-update check: caught and fixed a bug that would have cleared a project's body when only its title changed. Rechecked that omitted project and profile fields remain absent from parsed updates.
- Both database connections and the migration were verified on 2026-11-28. Authenticated HTTP flows still need a Supabase user session.
