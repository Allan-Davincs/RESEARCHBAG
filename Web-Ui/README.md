# ResearchBag Web UI

Next.js App Router frontend for the ResearchBag server. The interface supports the path from private team project to public research page.

## What was built

### SMTP invitation status and retry (2026-11-28)

- Project owners now see pending invitation emails with sent, failed, or not configured status. They can retry email delivery or copy the BagBox link.
- Invitation creation reports the server's actual delivery result. If SMTP is not configured or the send fails, the invitation remains pending and the interface says so clearly.

### Public discovery, Markdown review, and homepage update (2026-11-28)

- Replaced browser filtering of the latest 50 records with server-side search, field and research-country filters, sort, cursor pagination, URL state, debounced input, skeleton loading, and TanStack Query caching.
- Added private Markdown drafts, local recovery and server autosave, explicit submission for approval, an approval stepper, revision timestamps, and clear invitation feedback. The copy-link action shares the workspace URL; an invitee still must sign in with the exact invited email.
- Added server-rendered publication pages with OpenGraph and citation metadata, a citation action, contributor details, and an explicit “Not peer reviewed” badge.
- Added a Next.js Proxy for private routes, sign-in return URLs, a shared API timeout and refresh/retry behavior, and a clear unconfirmed-email sign-in message.
- Rewrote the homepage with concrete capabilities and a labeled BagBox editor preview. Direct Explore, BagBox, and Sign in links are visible in the main navigation, including narrow views. The preview uses example text; the database currently has no published study to show as a live example.
- Added a publication report form for signed-in readers. Project, invitation, and report forms use the same Zod schemas as the API from `../Shared`. Draft saves are serialized so older requests cannot overwrite newer ones.
- The invitation form now asks whether a teammate should be listed as an author. Public author names and affiliations, copied citations, and `citation_author` metadata use that explicit setting.
- Added `next-intl` request configuration and an English message file. Homepage and main navigation strings are extracted. The routes still use English only; locale switching and extraction of other screens are pending.

### Sign-in redirect repair (2026-11-28)

- On successful password sign-in, confirmed that Supabase returned a session before navigating. Replaced `router.replace()` followed immediately by `router.refresh()` with `window.location.replace()` to the validated `next` path or `/workspace`. This starts a fresh request after the browser client writes the session cookie and avoids an unauthenticated route cached by Next.js.
- Sign-up follows the same full-navigation path when Supabase returns a session. A missing session produces a clear email-confirmation message.
- Verified TypeScript, production build, and the signed-out route guard: `/workspace` redirects to `/signin?next=%2Fworkspace`. A signed-in browser check remains pending a test account.

### Email confirmation recovery (2026-11-28)

- The sign-in page recognizes Supabase's unconfirmed-email error and offers a button to resend the signup confirmation to the entered email address. It reports the resend result and reminds the user to check inbox and spam.
- For the requested account, Supabase Auth showed an unconfirmed email. A fresh confirmation request succeeded and Supabase recorded it as queued. The account is not marked verified until the mailbox owner uses the confirmation link.
- Frontend typecheck and production build passed after this change.

### Server integration verification (2026-11-28)

- Confirmed the frontend's API URL and Supabase URL match the running server, and the server CORS setting allows the web origin.
- Verified `/explore` reads the repaired publications API and displays its empty state when there are no published projects.
- Added a workspace-level guide at `../README.md` covering the whole frontend, server, database, and local startup flow.

### Environment template ignore rule (2026-11-28)

- Updated `.gitignore` to ignore `.env.example` as requested. The local template file remains available in this workspace.

### Stage 1 — Frontend foundation (2026-11-28)

- Created a Next.js 16, React 19, TypeScript project using pnpm.
- Added a responsive visual system and shared header, footer, loading, empty, and error states.
- Added environment configuration for the ResearchBag API and Supabase Auth.

### Stage 2 — Public experience (2026-11-28)

- Added a landing page explaining private collaboration and public sharing.
- Added `/explore`; the later discovery stage moved filtering and pagination to the API.
- Added `/publications/:id` with contributor attribution and a readable Markdown body. Raw HTML and images in research Markdown are not rendered.

### Stage 3 — Research workspace (2026-11-28)

- Added email/password sign-up and sign-in through Supabase Auth.
- Added `/workspace` for private projects and pending invitations.
- Added project creation, editing, revision history, team invitations, contributor approval, and owner-controlled publication.
- Added `/profile` for display name, institution, and biography.

### Stage 4 — Dedicated authentication pages (2026-11-28)

- Replaced the combined auth form with distinct `/signin` and `/signup` pages sharing a responsive visual layout.
- Added password visibility controls, password confirmation on sign-up, clear error and email-confirmation states, and links between both pages.
- Updated site navigation and calls to action to point to the appropriate page. `/auth` redirects to `/signin` for older links.
- Ignored local `.env` files so the web configuration remains outside source control.

### Stage 5 — Open My Bag workspace (2026-11-28)

- Redesigned `/workspace` as **Open My Bag**, with a research desk layout, project sidebar, project search, responsive mobile navigation, and direct links to public research and the researcher profile.
- Added a question composer and example prompts. Submitting an idea opens `/projects/new` with the title prefilled; it does not create or publish a project until the researcher completes the form.
- Kept live project and invitation data from the existing API, including invitation acceptance, private/published status, and signed-out, loading, and error states.
- Added three next-step cards for starting research, exploring publications, and collaborating with a team.
- Verified TypeScript, the production build, and desktop/mobile browser layouts. The mobile menu opens and the sign-in state renders without a session.

### Stage 6 — BagBox workspace (2026-11-28)

- Renamed the workspace from Open My Bag to **BagBox** across its desktop and mobile interface.
- Removed the question composer, example question suggestions, and project-title prefill from a URL idea. Project creation now starts from the dedicated form.
- Replaced the AI-like prompt layout with direct actions for projects, published research, and team collaboration.
- Kept the existing project list, project search, invitations, and invitation acceptance.
- Verified `pnpm typecheck`, `pnpm build`, and the BagBox layout in desktop and mobile browser previews.

## Run locally

Requirements: Node.js 24.11+ and pnpm 11.25.0. Start the API from `../Server` with its PostgreSQL database and Supabase configuration.

1. Run `pnpm install` and `pnpm build` in `../Shared` after a clean checkout. Add the values from `.env.example` to an ignored `.env` or `.env.local` file.
2. Set `NEXT_PUBLIC_API_URL` to the server's `/api/v1` base URL.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from the same Supabase project used by the server. Use a public publishable key, never a service role key.
4. Run `pnpm install` and `pnpm dev` from this directory.
5. Visit `http://localhost:3000`.

The API's `CORS_ORIGIN` must include `http://localhost:3000`. The server currently verifies asymmetric Supabase JWTs through the project's public JWKS, so configure an asymmetric signing key.

## Routes and server integration

| UI route | Server endpoint or service |
| --- | --- |
| `/` | Static landing page |
| `/explore` | `GET /publications` |
| `/publications/:id` | `GET /publications/:id` |
| `/signin` | Supabase Auth email/password sign-in |
| `/signup` | Supabase Auth email/password sign-up |
| `/auth` | Redirect to `/signin` for older links |
| `/workspace` | `GET /projects/mine`, `GET /projects/invitations/me`, invitation acceptance |
| `/projects/new` | `POST /projects` |
| `/projects/:id` | Project reading, editing, revisions, invitations, approvals, publication |
| `/profile` | `GET` and `PATCH /researchers/me` |

Authenticated API calls send the Supabase access token as a bearer token. `/workspace` is open for guests as a preview; it shows private project and invitation data only after sign-in. Project creation, project details, and the researcher profile still require authentication.

### Stage 22 — Guest BagBox preview (2026-11-28)

- Removed `/workspace` from the Next.js Proxy sign-in redirect so visitors can open BagBox before creating an account.
- Added a clear guest state with feature cards, public research navigation, and sign-in and sign-up actions. The project search and private list appear only when a signed-in session is present.
- Kept `/projects/*` and `/profile` protected by Proxy and kept all private API requests token protected.

## Verification

- `pnpm typecheck`: passed.
- `pnpm build`: passed; all routes compiled.
- Dedicated sign-in and sign-up routes: passed the production build and a browser layout check at desktop and mobile widths. The mobile page had no horizontal overflow.
- Local browser preview: `/`, `/explore`, and `/auth` returned HTTP 200. The mobile navigation opened correctly. Without a running API, `/explore` showed its intended connection error state.
- The Supabase project, PostgreSQL connection, and API are configured in local ignored environment files. Authenticated browser flows still need a signed-in Supabase test account for end-to-end verification.
- After the API repair, `pnpm typecheck` and `pnpm build` passed, and `/explore` showed the live API's empty publication state.
- Guest BagBox stage: `pnpm typecheck` and `pnpm build` passed. Signed-out HTTP requests returned 200 for `/workspace` and 307 to sign-in for `/profile` and `/projects/new`.

## Current limits

- A complete signed-in browser test of create, invite, approve, and publish is pending a Supabase test account.
- The working body uses Markdown in a text area; collaborative simultaneous editing and document uploads are not available yet.
- Invitations are emailed when the server's SMTP settings are configured. Teammates still need to sign in with the invited email and accept in BagBox. Owners can retry a failed email or copy the BagBox link.
- Publication is a public sharing action, not peer review or institutional verification.
- The frontend uses Supabase cookies for route guarding and refresh; private project data is still fetched from the API in client components.
- Remaining-screen string extraction, locale switching, and dark mode are not yet implemented. Reports can be submitted, but moderators do not yet have a review interface.
