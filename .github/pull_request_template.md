<!-- Title: <type>: <short summary> — feat|fix|docs|refactor|test|chore -->

## What changed and why

<!-- A short description: what this PR does and the motivation behind it.
     For behavior changes, explain the before/after. Link the issue it closes: -->

Closes #

## Type of change

- [ ] Bug fix (non-breaking change that fixes an issue)
- [ ] New feature (non-breaking change that adds functionality)
- [ ] Learning-engine change (`packages/core` pure logic)
- [ ] Schema change (`packages/db` — additive columns only on existing tables)
- [ ] Plugin / AI provider (extension point — see `docs/plugins.md` / `docs/ai-providers.md`)
- [ ] Documentation
- [ ] Breaking change (fix or feature that would cause existing behavior to change)

## Code standards checklist

<!-- See CONTRIBUTING.md for details. Reviewers will ask for these. -->

- [ ] The branch starts at current `origin/main` and carries only this PR's commits: `node scripts/check-branch-base.mjs` prints the counts and refuses otherwise
- [ ] `tsc --noEmit` passes in every touched workspace (strict TS)
- [ ] A scoped typecheck that died is **did-not-fit, not red**: quote the peak RSS and the closure, and say in the PR body that the cell is did-not-fit and unverified before merge. There is no branch CI here, so what does not fit is covered only by the main-branch typecheck after the merge. The heap flag is inert on the native compiler (`--max-old-space-size` is never read), see the header of `scripts/project-partition-tsc.sh` before spending the hour on it.
- [ ] Touched `apps/web`? `npm run check:scope-order` passes: a value read above its declaration in a component compiles locally and only fails the typecheck job after merge
- [ ] New exported symbols carry JSDoc
- [ ] Inputs crossing a trust boundary (HTTP body/query, MCP args, plugin/AI replies) are zod-validated
- [ ] Multi-row writes go through `withTransaction` or the canonical review service
- [ ] AI features degrade gracefully: manual mode exists (if applicable)
- [ ] UI talks to the backend only through `@/lib/transport` (no raw `fetch`) and uses `@/ui` components
- [ ] Handlers stay runtime-neutral (no static `node:*` imports) — they also run in the native apps
- [ ] New API routes are registered in `apps/web/src/hub/handlers-registry.ts` (or scaffolded via `npm run new:feature`)
- [ ] Schema changes: `schema.ts` updated **and** a migration added in `packages/db/src/migrations/`
- [ ] Commits are atomic and follow Conventional Commits (enforced by commitlint)
- [ ] Followed `AGENTS.md` (humans too — it is the project's operating manual)

## Tests

- [ ] Unit tests added/updated (`packages/core/tests`)
- [ ] E2E coverage added/updated (`tests/e2e/`) for new API/CLI/MCP surfaces
- [ ] `npm run check` passes locally
- [ ] `npm run lint` passes locally
- [ ] Touched a page under `apps/web/app/**`? Rendered it inside the AppShell at 1280 and 390, light and dark, both languages, and looked at the pixels — see `docs/render-verification.md`
- [ ] UI changes use logical direction utilities (`ms-`/`me-`/`ps-`/`pe-`, `text-start`/`text-end`); `npm run check:direction` passes

## Docs

- [ ] Relevant `docs/*.md` updated
- [ ] `CHANGELOG.md` updated under _Unreleased_ (if user-facing)
