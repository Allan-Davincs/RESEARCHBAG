# ResearchBag Web UI

Next.js App Router frontend for the ResearchBag server. The interface supports the path from private team project to public research page.

## What was built

### Environment template ignore rule (2026-11-28)

- Updated `.gitignore` to ignore `.env.example` as requested. The local template file remains available in this workspace.

### Stage 1 — Frontend foundation (2026-11-28)

- Created a Next.js 16, React 19, TypeScript project using pnpm.
- Added a responsive visual system and shared header, footer, loading, empty, and error states.
- Added environment configuration for the ResearchBag API and Supabase Auth.

### Stage 2 — Public experience (2026-11-28)

- Added a landing page explaining private collaboration and public sharing.
- Added `/explore` with a client-side filter over the server's 50 most recent publications.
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

1. Add the values from `.env.example` to an ignored `.env` or `.env.local` file.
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

Authenticated API calls send the Supabase access token as a bearer token. Public pages can be viewed without signing in.

## Verification

- `pnpm typecheck`: passed.
- `pnpm build`: passed; all routes compiled.
- Dedicated sign-in and sign-up routes: passed the production build and a browser layout check at desktop and mobile widths. The mobile page had no horizontal overflow.
- Local browser preview: `/`, `/explore`, and `/auth` returned HTTP 200. The mobile navigation opened correctly. Without a running API, `/explore` showed its intended connection error state.
- Full browser and authenticated end-to-end checks require a configured Supabase project, PostgreSQL database, and running API. These services are not configured in this workspace.

## Current limits

- Search filters only the latest 50 publications returned by the current API; server-side search is a later step.
- The working body uses Markdown in a text area; collaborative simultaneous editing and document uploads are not available yet.
- Invitations are created in the API but are not emailed automatically. Teammates see them when they sign in with the invited email.
- Publication is a public sharing action, not peer review or institutional verification.
- The frontend uses browser-held Supabase sessions. Server-side rendering of private data and cookie-based session handling can be added when the authenticated product grows.
