# ResearchBag

ResearchBag is a research collaboration platform for researchers at any institution or working independently. A researcher can build a private project, invite a team, collect revisions and approvals, then publish a readable page. **BagBox** is the personal workspace in the web app.

This README covers the whole `D:\projects\RESEARCHBAG` workspace. Component details and earlier stage logs are in [Server/README.md](Server/README.md) and [Web-Ui/README.md](Web-Ui/README.md).

## Folders

| Folder | Purpose |
| --- | --- |
| `Server/` | NestJS API, Supabase JWT verification, PostgreSQL queries, and schema |
| `Web-Ui/` | Next.js frontend, Supabase sign-in and sign-up, BagBox, and public research pages |
| `Shared/` | Zod input schemas used by the API and forms |
| `Postman/` | Local API request workspace |

## How the pieces connect

```text
Browser (Next.js on localhost:3000)
  ├─ Supabase Auth: sign-in, sign-up, browser session
  └─ ResearchBag API (NestJS on localhost:3001/api/v1)
       ├─ Public publications: no sign-in required
       ├─ Private projects, teams, profile: Supabase bearer token required
       └─ PostgreSQL on Supabase: researchers, projects, members, invitations, revisions
```

The web app uses `NEXT_PUBLIC_API_URL` for API requests. The API allows the web origin through `CORS_ORIGIN`. Both applications must use the same Supabase project. The server validates access tokens through Supabase's public JWKS and uses the configured PostgreSQL URLs. Secrets belong only in ignored local `.env` files.

| Web feature | API or service |
| --- | --- |
| Sign in / sign up | Supabase Auth |
| Explore / publication page | `GET /publications`, `GET /publications/:id` |
| BagBox projects and invitations | `GET /projects/mine`, `GET /projects/invitations/me` |
| Accept invitation | `POST /projects/invitations/:id/accept` |
| Create and save a private draft | `POST /projects`, `GET/PATCH /projects/:id` |
| Invite and email collaborators | `POST /projects/:id/invitations`, `POST /projects/:id/invitations/:invitationId/resend` |
| Submit, review, and publish | `POST /projects/:id/submit`, `GET /projects/:id/revisions`, `POST /projects/:id/approve`, `POST /projects/:id/publish` |
| Researcher profile | `GET/PATCH /researchers/me` |

All API paths in the table have the `/api/v1` prefix.

## Run locally

Requirements: Node.js 24.11 or newer, pnpm 11.25.0, a configured Supabase project, and its PostgreSQL database.

1. In `Server/.env`, set `PORT=3001`, `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, and `CORS_ORIGIN=http://localhost:3000`.
2. In `Web-Ui/.env`, set `NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1`, `NEXT_PUBLIC_SUPABASE_URL`, and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. The Supabase URL must match the server. Use a public publishable key in the browser, never a service role key.
3. Run `pnpm install` and `pnpm build` from `Shared/`, then `pnpm install` in both `Server/` and `Web-Ui/` after a clean checkout.
4. Run `pnpm db:migrate` from `Server/` to create or update the database tables.
5. Run `pnpm dev` from `Server/` in one terminal.
6. Run `pnpm dev` from `Web-Ui/` in another terminal.
7. Open `http://localhost:3000`. The API health route is `http://localhost:3001/api/v1/health`.

The `.env.example` files are kept locally but are ignored by Git, as requested. This README lists every required key so setup does not depend on those ignored templates being present in a clone.

## Development stages and changes

1. **Server foundation:** NestJS API, versioned routes, PostgreSQL schema, environment configuration, and health route.
2. **Research identity and private work:** Supabase JWT verification, researcher profiles, private projects, editing, and revision snapshots.
3. **Teams and publication:** email-based invitations, member roles, per-revision approval, and owner-controlled publication.
4. **Supabase database setup:** transaction and session pooler URLs, schema migration, row level security, and connection verification.
5. **Frontend foundation and public pages:** Next.js with pnpm, landing page, publication list, and publication reading page.
6. **Authenticated frontend:** separate sign-in/sign-up pages, BagBox, project editing, invitations, approvals, publishing, and profile editing.
7. **BagBox refinement:** renamed the workspace and removed the question composer and example prompts. Projects now start from the dedicated form.
8. **Environment ignore rules:** both component `.gitignore` files now ignore `.env.example` as well as local `.env` files.
9. **Frontend–server integration repair (2026-11-28):** verified that the frontend API URL, Supabase URL, and CORS origin agree. Fixed NestJS service injection in development by naming constructor tokens with `@Inject()`. Before the fix, `GET /publications` returned 500 because the controller's service was undefined under `tsx`; after the fix it returns 200.
10. **Markdown draft and review flow (2026-11-28):** project edits now save to a private draft. An explicit submit creates an immutable revision, resets current approvals, and starts review. Approval history records the member, revision, and time. Publication requires approval from every current team member for that revision.
11. **Public discovery (2026-11-28):** the API now searches all published projects with query, field, country, sort, and cursor pagination. `/explore` keeps those filters in the URL, debounces search, shows loading skeletons, and caches pages with TanStack Query.
12. **Publication and landing pages (2026-11-28):** public publication pages render on the server with sharing and citation metadata, clear contributor attribution, a citation button, and a badge that distinguishes team approval from peer review. The landing page now describes concrete actions, exposes navigation, and shows a labeled BagBox editor preview. It links to `/explore`; no actual publication exists yet to link as a sample.
13. **Session and recovery (2026-11-28):** Next.js Proxy guards private routes and preserves the intended destination through sign-in. The API client refreshes and retries an expired session once, times out stalled requests, and returns clear errors. Project drafts autosave to the server and keep local recovery data during connection loss.
14. **Shared validation and reporting (2026-11-28):** added a `Shared/` Zod package used by the API and project, invitation, and report forms. Added a signed-in report action on publication pages and a database table for reports. The report table migration succeeded; review tools are not yet built.
15. **Author attribution (2026-11-28):** the owner is recorded as an author, and invitations can explicitly mark another teammate as an author. Public author and affiliation text, copied citations, and citation metadata use that designation instead of guessing from editor roles. The database migration succeeded.
16. **Language groundwork (2026-11-28):** configured `next-intl` with English messages and extracted the homepage and primary navigation copy. Locale selection and extraction of the remaining screens are still to come.
17. **Sign-in redirect repair (2026-11-28):** replaced the immediate `router.replace()` plus `router.refresh()` sequence after successful Supabase sign-in with a full navigation to the intended route. This ensures Next.js Proxy sees the new session cookie instead of a cached unauthenticated redirect. Sign-up with an immediate session uses the same navigation. The sign-in form now reports a missing session clearly.
18. **SMTP invitations (2026-11-28):** added Gmail SMTP settings to the ignored server `.env` files and Nodemailer delivery with STARTTLS on port 587. Invitations store email status, and BagBox shows sent, failed, or not configured states with resend and copy-link actions. The configured SMTP account passed a connection and authentication check without sending mail.
19. **Sign-in confirmation recovery (2026-11-28):** confirmed that the requested Supabase Auth account exists but has not confirmed its email. Requested a fresh signup confirmation through Supabase, which queued the message. Added a resend-confirmation action to the sign-in page for unverified accounts. Verification completes when the mailbox owner follows the link; the account was not manually marked verified.
20. **SMTP sender and certificate configuration (2026-11-28):** set the ignored server configuration to send invitation mail from `37botyear@gmail.com` with display name `Researchbag`. The SMTP login matches that sender. The server retains TLS certificate validation and uses Windows trusted certificates through Node's `--use-system-ca` flag. `pnpm email:verify` authenticated successfully without sending a message; one earlier attempt timed out during the SMTP greeting and succeeded on retry.
21. **Auth SMTP setup prepared (2026-11-28):** documented the exact Supabase Auth custom SMTP settings in `Server/README.md`. The hosted Supabase project needs these settings in its dashboard for signup confirmation and password reset emails; Server `.env` settings alone do not change Supabase Auth delivery.
22. **Guest BagBox preview (2026-11-28):** `/workspace` now opens without signing in. Guests see the BagBox layout, an explicit preview state, and links to public research, sign-in, and account creation. The private profile and project routes remain behind Next.js Proxy; private project and invitation API endpoints still require a Supabase bearer token.

## Verification on 2026-11-28

- Both configured PostgreSQL URLs connected, and the `projects` table was queried successfully.
- `GET /api/v1/health` returned 200; paginated `GET /api/v1/publications` returned 200 with empty `items` because no project is published yet.
- The API returned 401 for `GET /api/v1/projects/mine` without a bearer token, as expected.
- The API allowed requests from `http://localhost:3000`.
- The `/explore` page loaded the API's empty publication list and showed the intended empty state.
- `pnpm typecheck` and `pnpm build` passed in both `Server/` and `Web-Ui/`.
- After the shared-schema and author migrations, the API restarted successfully and `GET /api/v1/publications?sort=newest&limit=2` returned HTTP 200 with `{ "items": [], "nextCursor": null }`.
- After the sign-in redirect repair, a signed-out request to `/workspace` returned HTTP 307 to `/signin?next=%2Fworkspace`; the later guest preview stage intentionally replaced this redirect. A successful signed-in redirect still requires a real account to verify end to end.
- `pnpm email:verify` passed with Node's Windows system certificate store. It authenticated to the SMTP server without sending an email. The updated API started on port 3001, health returned 200, and the resend route returned 401 without a token.
- Guest BagBox verification: `pnpm typecheck` and `pnpm build` passed in `Web-Ui`. A signed-out request to `/workspace` returned 200; `/profile` and `/projects/new` returned 307 redirects to sign-in with their intended paths preserved.
- Authenticated project creation, invitations, approval, and publication still need a signed-in Supabase test account for browser end-to-end verification.

## Current limits

- Invitations are emailed when SMTP credentials are configured. Until then, they remain visible after the invited researcher signs in with the matching email, and the owner can copy the BagBox link.
- Supabase Auth confirmation emails use Supabase's separate SMTP settings; the server variables here currently send ResearchBag team invitations only.
- Publication means the approved project becomes readable; it is not peer review or institutional verification.
- There is no real public publication yet. The homepage editor is labeled as a product preview, not as a published study.
- A full authenticated create, invite, approve, and publish browser test still needs a signed-in Supabase test account.
- Remaining-screen translations, locale selection, dark mode, and a moderation dashboard remain future work. Reports are stored but no review queue UI exists yet.
- Simultaneous document editing, uploads, comments, and versioned post-publication corrections are not implemented.
