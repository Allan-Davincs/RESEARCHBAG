# ResearchBag shared schemas

This package holds the Zod input schemas used by the NestJS API and Next.js forms. Build it with `pnpm install` and `pnpm build` before starting either app after a clean checkout. Rebuild it after changing a schema, then restart both apps. `dist/` is intentionally kept with the package because the apps import its JavaScript and type declarations.

Current schemas cover project creation and draft updates, public search, invitations (including author designation), profiles, and publication reports. The API remains the final validator; the forms use the same schemas for immediate feedback.
