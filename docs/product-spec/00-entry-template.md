# Entry template

Every feature and sub-feature entry in this spec follows this template, so an implementing agent can pick it up without asking. Older entries are upgraded area by area, and `99-traceability.md` reports how many files use the full template (a heading line `### <ID> <title>` followed by the fields below). Rules:

- Repo paths are verified against the real tree at the commit named in the file header. A path that does not exist yet is marked `new` and a path not verified is marked `unknown`.
- Competitor behavior appears only with a source reference. A source that was not fetched or is unverified is labeled `unverified`. Internal references use spec ids.
- No vendor numbers are adopted as ours. Numbers shown are our own proposals and are marked `proposal`.
- Baseline status uses `[x]` exists, `[~]` partial, `[ ]` not built, checked in code.

## Fields

```
### <ID> <Title>

- **Parent / sub-features:** parent id, child ids
- **What it does:** user-visible behavior in plain words, including states
- **Rules and edge cases:** numbered, each testable
- **Data:** fields and types, migration number (new migrations start at 040), JSON column or table
- **API and events:** routes, MCP tools, CLI commands, events emitted
- **UI:** screen, component, states (empty, loading, error, offline, denied)
- **Repo placement:** core module, db repo, web handler, web page, app (server, mcp, cli, native, extension), tests
- **Dependencies:** spec ids and packages
- **Acceptance:** checkboxes
- **Test plan:** unit, handler, UI, visual, manual script
- **Sources:** research file or URL, with verified or unverified label
- **Baseline:** [x] / [~] / [ ] with the file that proves it
- **Arabic and RTL:** direction, folding, numerals, calendar, fonts, or "no direction-specific behavior"
```

## Repo map used for placement (verified at commit 37105ab)

- Pure domain logic: `packages/core/src/<module>/index.ts`, exported through `packages/core/package.json` exports. Tests: `packages/core/tests/<module>.test.ts`.
- Database schema: `packages/db/src/schema.ts`, DDL `packages/db/src/schema-ddl.ts`, migrations `packages/db/src/migrations/NNN-name.ts` (last is 037), repositories `packages/db/src/repos/<name>.ts`, sync `packages/db/src/sync.ts`, backup `packages/db/src/backup.ts`.
- Web: pages `apps/web/app/<route>/page.tsx`, API handlers `apps/web/src/server/handlers/<area>/<route>/route.ts`, components `apps/web/src/components/`, platform shims `apps/web/src/platform/`, web tests `apps/web/tests/`.
- Other apps: `apps/server/src/routes/`, `apps/mcp/src/tools/`, `apps/cli/src/commands/`, `apps/worker/src/`, `apps/extension`, `apps/native` (Tauri, `src-tauri`).
