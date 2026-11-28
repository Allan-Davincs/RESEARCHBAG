# ResearchBag server

ResearchBag is a research collaboration platform open to researchers across institutions and to independent researchers. This repository contains the first server slice: private team projects that can become public, readable publications after contributor approval.

## Development stages and change log

### SMTP invitation delivery (2026-11-28)

- Added `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, and `SMTP_PASS` settings to the ignored local `.env` and `.env.example` files. The template has placeholders; the local `.env` is private. `WEB_URL` is optional and adds a BagBox link to invitation emails when set to a reachable site URL. No credential was added to tracked source files.
- Added Nodemailer SMTP transport. Port 587 requires STARTTLS; port 465 uses implicit TLS. The SMTP account is the sender, and the server sends plain-text invitation emails only after a project owner creates or resends a pending invitation.
- Added `email_status` and `email_sent_at` to invitations, applied the schema to Supabase, and added an owner-only resend endpoint. Delivery failures leave the invitation in place and return a clear status for BagBox.
- Added `pnpm email:verify` to test the SMTP connection and authentication without sending mail. The configured local account passed this check. The server scripts use Node's trusted system certificate store while keeping TLS certificate verification enabled; this resolved a local untrusted-certificate error. Restart the server after changing `.env`.
- Resending is limited to once per minute after a successful send. The API health route returned 200 and the unauthenticated resend route returned 401 after restart.
- Invitation emails use the current private draft title, including after an owner edits the title before submitting a revision.
- Supabase Auth signup and confirmation emails are configured separately in Supabase, not by these server environment variables.

### Sender identity and certificate update (2026-11-28)

- Added `SMTP_FROM` and `SMTP_FROM_NAME`. Local ignored settings use `37botyear@gmail.com` and `Researchbag`; the SMTP login matches the sender address. The template uses a placeholder address.
- Kept Gmail port 587 with STARTTLS and certificate verification enabled. Node's `--use-system-ca` option trusts the Windows certificate store; no TLS verification bypass was added.
- `pnpm email:verify` authenticated successfully after the update without sending email. A transient SMTP greeting timeout occurred on one attempt and passed on retry. Server typecheck and build passed.

### Supabase Auth email setup

The SMTP settings above send **Researchbag team invitations from this server**. Hosted Supabase Auth sends signup confirmation and password-reset messages from its own email configuration. To use the same sender for those messages, open the Supabase project dashboard at **Authentication → Emails → SMTP Settings** and enable custom SMTP with:

| Setting | Value |
| --- | --- |
| Sender email | `37botyear@gmail.com` |
| Sender name | `Researchbag` |
| Host | `smtp.gmail.com` |
| Port | `587` (STARTTLS) |
| Username | `37botyear@gmail.com` |
| Password | The private `SMTP_PASS` value from `Server/.env` |

Keep email confirmation enabled. Do not copy the app password into source files or chat. After saving the Supabase settings, use **Resend confirmation email** on the sign-in page. `pnpm email:verify` checks the Server SMTP connection only; it does not configure or test Supabase Auth delivery.

### Markdown drafts, review, and discovery (2026-11-28)

- Added `project_drafts` for private autosave. `PATCH /projects/:id` updates the draft without creating a revision; `POST /projects/:id/submit` creates a snapshot and increments the revision.
- Added revision-specific approval history with timestamps. Editing a draft does not invalidate a submitted revision; submitting a changed draft begins review of a new revision and resets current approvals.
- Added optional two-letter research country, full-text public search, field and country filters, sorting, and cursor pagination. The database migration ran successfully against the configured Supabase session pooler.
- Public list responses now have `{ "items": [], "nextCursor": null }` shape. The publication detail remains public after team approval and owner publication.

### Shared validation and publication reports (2026-11-28)

- Moved input schemas to `../Shared` so the API and web forms validate against the same Zod definitions. Build `Shared/` before a clean server install or start.
- Added `publication_reports` and `POST /api/v1/publications/:id/reports` for signed-in researchers. A researcher can report a published project once with a reason and details. Reports are stored for later review; there is no moderator UI or automatic takedown.
- Applied the new table through `pnpm db:migrate` against the configured Supabase session pooler. Server typecheck and production build passed; the running API still returned the expected paginated empty list.
- Added `is_author` on members and invitations. The project owner is an author; an invitation can explicitly name another author. The public endpoint returns this field so citation metadata does not infer authorship from edit permission. The migration was applied successfully.

### Frontend integration repair (2026-11-28)

- Added explicit `@Inject()` tokens to service and controller constructors. The `tsx` development runner does not emit the constructor metadata NestJS used for automatic injection.
- Fixed `GET /api/v1/publications` returning 500 in development because `PublicationsController.projects` was undefined. The route now returns 200 and an empty list when there are no publications.
- Checked API health, CORS for `http://localhost:3000`, the unauthenticated 401 response on private routes, and read-only database connections. The overall setup is documented in `../README.md`.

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
- Added private project creation, listing, reading, and editing. Owners and editors can edit drafts; viewers can read. An explicit submission creates a revision.

### Stage 3 — Teams and publication (2026-11-28)

- Added owner-created email invitations for editor or viewer roles. An invited researcher accepts while signed in with the invited email address. The later SMTP stage added email delivery.
- Invitation creation and publication lock the project row, preventing a new invitation from being created after publication wins a concurrent request.
- Added per-member approval of the current submitted revision. A later submission starts a new review and previous approvals no longer authorize publication.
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

For invitation email, replace the SMTP placeholders in the ignored `.env` with your Gmail address and app password, then restart the server and run `pnpm email:verify`. Gmail app passwords require two-step verification. Set `WEB_URL` to a site address your invitees can open if you want the message to include a BagBox link. Do not put the app password in `Web-Ui/`, a URL, or source control.

Send authenticated requests with `Authorization: Bearer <Supabase access token>`. The API does not provide a sign-up route; a web client can use Supabase Auth to register and sign in, then call this server.

## API routes

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/v1/health` | Public | Server status |
| GET, PATCH | `/api/v1/researchers/me` | Signed in | Read or update own profile |
| POST | `/api/v1/projects` | Signed in | Create private project |
| GET | `/api/v1/projects/mine` | Signed in | List own projects |
| GET | `/api/v1/projects/:id` | Member, or anyone after publication | Read project and contributors |
| PATCH | `/api/v1/projects/:id` | Owner or editor | Save the private draft |
| POST | `/api/v1/projects/:id/submit` | Owner or editor | Submit draft as a new revision for approval |
| GET | `/api/v1/projects/:id/revisions` | Member | Read project history |
| POST | `/api/v1/projects/:id/invitations` | Owner | Invite contributor by email |
| POST | `/api/v1/projects/:id/invitations/:invitationId/resend` | Owner | Retry email delivery for a pending invitation |
| GET | `/api/v1/projects/invitations/me` | Signed in | List pending invitations |
| POST | `/api/v1/projects/invitations/:invitationId/accept` | Invited user | Join a team |
| POST | `/api/v1/projects/:id/approve` | Member | Approve current revision |
| POST | `/api/v1/projects/:id/publish` | Owner | Publish after all approvals |
| GET | `/api/v1/publications` | Public | Search published work with `q`, `field`, `country`, `sort`, `cursor`, and `limit` |
| GET | `/api/v1/publications/:id` | Public | Read publication and contributors |
| POST | `/api/v1/publications/:id/reports` | Signed in | Submit a concern for later review |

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
| `src/projects.ts` | Private projects, team invitations and delivery status, revision history, approvals, and public publications |
| `src/mail.ts`, `src/verify-smtp.ts` | SMTP invitation transport and credential check without sending mail |
| `src/validation.ts`, `../Shared/` | Shared Zod input validation and API error formatting |
| `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `tsconfig.json` | Dependencies, pnpm lock and build approval, scripts, and TypeScript settings |
| `.env.example`, `.gitignore` | Local configuration template and ignored outputs/secrets |

## Current limits and next stage

- The initial migration is an idempotent bootstrap script, not a versioned migration system. Future schema changes need numbered migrations before deployment.
- The server has no document upload, rich editor, comments, moderation dashboard, DOI service, or institutional verification yet. Reports are stored but need a review workflow.
- Public publication currently means project content becomes readable; it does **not** mean peer review or institutional endorsement.
- Invitations have SMTP delivery when configured, but no expiry or revocation yet. A failed delivery can be retried by the project owner.
- Published content is locked. Corrections and withdrawals need a policy and versioned publication workflow before real research is hosted.
- Supabase hosts and a local password are configured in the ignored `.env`. Keep that file private. Authenticated API flows still require a Supabase user session for end-to-end testing.

## Verification record

- Initial npm installation and build passed before the package manager switch.
- `pnpm install --frozen-lockfile`: passed after the pnpm migration.
- `pnpm typecheck`: passed.
- Server startup: passed with placeholder configuration; Nest registered all routes.
- Focused partial-update check: caught and fixed a bug that would have cleared a project's body when only its title changed. Rechecked that omitted project and profile fields remain absent from parsed updates.
- Both database connections and the migration were verified on 2026-11-28. Authenticated HTTP flows still need a Supabase user session.
- After the frontend integration repair, `pnpm typecheck` and `pnpm build` passed, and the live publications endpoint returned HTTP 200.
