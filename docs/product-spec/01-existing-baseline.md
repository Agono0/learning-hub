# 01. Existing baseline

Audit of what Learning HUB already has that overlaps this spec. Written against `main` at c02f11a (28 Nov 2026) by reading the code, not by running every screen. Where a claim comes from a file header or an export list rather than a run, it says so. Every feature entry in the other folders points back here when it marks `[~]` or `[x]`.

## Stack facts that shape every feature

| Fact                                                                                                                                                                        | Where                                                                          | Consequence                                                                                                                                                          |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Next.js app (111 routes under `apps/web/app`), React Query for data, `@/ui` primitive set                                                                                   | `apps/web`                                                                     | New surfaces are routes plus components in `apps/web/src/components`.                                                                                                |
| Pure logic lives in `packages/core`, imported by subpath, never the barrel, to keep client bundles free of AI and db code                                                   | `apps/web/app/notes/page.tsx` header                                           | New engines go in `packages/core/src/<area>/` with their own export.                                                                                                 |
| SQLite-style schema with generated DDL and numbered migrations                                                                                                              | `packages/db/src/schema.ts`, `schema-ddl.ts`, `migrations`                     | Each data feature adds a migration. Migrations 038 and 039 are reserved for shared materials. New spec work starts at 040.                                           |
| End-to-end encrypted sync                                                                                                                                                   | `packages/db/src/sync.ts`, `cloud-sync.ts`, `packages/core/src/crypto-sync.ts` | New tables join the sync set explicitly.                                                                                                                             |
| Edge worker: study rooms, boss raids, leagues, community library, stats                                                                                                     | `apps/worker/src`                                                              | Marketplace and shared themes reuse the worker and the signed-request path.                                                                                          |
| Plugin system with MCP tools, CLI commands and an event bus                                                                                                                 | `packages/core/src/plugin.ts`, `docs/plugins.md`                               | Widgets and importers can ship as plugins.                                                                                                                           |
| Native shell (Tauri) with OTA updates                                                                                                                                       | `apps/native`, `docs/updates.md`                                               | Features must not assume a browser-only environment.                                                                                                                 |
| Browser extension, MCP server, CLI                                                                                                                                          | `apps/extension`, `apps/mcp`, `apps/cli`                                       | Web clipper (COL area) starts from the extension.                                                                                                                    |
| Token-based theming: `--hub-*` variables, `[data-theme]` palettes (calm, forest, ocean, sunset, blossom, midnight, atelier on the theme PR), light and dark, contrast tests | `apps/web/app/globals.css`, `ThemeSync.tsx`, `tests/*token-contrast*`          | The design marketplace maps onto these tokens. The AA tests become the gate for imported themes.                                                                     |
| Libraries present: `@dnd-kit/core`, `gsap`, `three`, `react-force-graph-2d`, `katex`, `rehype-katex`                                                                        | `apps/web/package.json`                                                        | Drag and drop, motion, 3D, graph and math already have a dependency. No rich-text editor framework is present (no TipTap, Lexical, ProseMirror or CodeMirror found). |

## Editor and notes

| Capability                                                                                          | State | Evidence                                                                                                                                                                      |
| --------------------------------------------------------------------------------------------------- | ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Notes list plus a Markdown editor with a small toolbar (bold, heading, list, link)                  | `[~]` | `apps/web/app/notes/page.tsx` (396 lines). It is a text area with a toolbar, not a block editor.                                                                              |
| Supertag templates (definition, theorem, person, book, Cornell, bibliographic) that autofill fields | `[x]` | `packages/core/src/notes.ts` `SUPERTAG_TEMPLATES`, `cornellLayout`.                                                                                                           |
| Backlink extraction                                                                                 | `[~]` | `extractBacklinks`, `wikilinkParse` in `packages/core/src/notes.ts`. The notes page shows a backlinks panel. No hover preview, no unlinked mentions, no rename-updates-links. |
| Bullets inside a note that turn into cards                                                          | `[x]` | `parseBullets`, `bulletSyncPlan`, `POST /api/cards/bullet`. This is a Learning HUB original and is kept.                                                                      |
| Markdown rendering with math                                                                        | `[x]` | `apps/web/src/ui/Markdown.tsx` with `katex`. Mermaid and callouts not confirmed.                                                                                              |
| Slash menu, block drag handles, block-level selection, nesting                                      | `[ ]` | No matches in code search.                                                                                                                                                    |
| Page history, comments, mentions                                                                    | `[ ]` | No note-level history or comment model found. (`version`/`revision` matches in the repo are unrelated studios.)                                                               |

## Databases and views

| Capability                                                                                 | State | Evidence                                                                                                                                                                                   |
| ------------------------------------------------------------------------------------------ | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kanban board over tasks with rule chips per column and saved views                         | `[~]` | `apps/web/app/boards/page.tsx`, `packages/core/src/boards`, `apps/web/src/lib/board-views.ts`, `components/tasks/SaveViewBar.tsx`. Works on tasks only, not on arbitrary user collections. |
| Task list, planner, schedule, worklog, summary table                                       | `[~]` | `app/tasks`, `app/planner`, `app/schedule`, `app/worklog`, `components/tasks/*`. Fixed schema, no user-defined properties.                                                                 |
| Generic collections with typed properties, relations, rollups, formulas, gallery, timeline | `[ ]` | Not present.                                                                                                                                                                               |
| Calendar subscriptions (ICS in)                                                            | `[x]` | `CalendarSubscriptions.tsx`, `packages/core/src/ics.ts`, `apps/web/src/lib/calendar-feeds.ts`.                                                                                             |

## Linking, graph, canvas, search

| Capability                                                                            | State | Evidence                                                                                                                                                  |
| ------------------------------------------------------------------------------------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Knowledge graph view (force layout, type filter, prerequisite DAG, cycle-safe linker) | `[~]` | `apps/web/app/graph/page.tsx`, `packages/core/src/knowledge-graph/*`. The graph is of learning concepts, not of note links.                               |
| Freeform canvas with draggable note, card and excerpt tiles and edges                 | `[~]` | `apps/web/app/canvas/page.tsx` (430 lines), persisted through `/api/canvas`. Not the open JSON Canvas format, no groups, no embeds of web pages or files. |
| Mind map                                                                              | `[x]` | `app/mindmap`, `InteractiveMindmapStudio.tsx`.                                                                                                            |
| Global search with an optional AI keyword planner that never answers on its own       | `[~]` | `app/search/page.tsx`, `/api/search/nl`, `packages/core/src/embeddings`. No operators, no saved searches beyond recent ones.                              |
| Properties and frontmatter on notes                                                   | `[ ]` | Only skills use frontmatter.                                                                                                                              |
| Daily note                                                                            | `[~]` | A journal page and metacognitive journal exist (`app/journal`). No dated daily-note creation with templates.                                              |

## Pages, workspace and sharing

| Capability                                                                               | State | Evidence                                                                                                                                                                 |
| ---------------------------------------------------------------------------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Share strings, share channels, community library publish and search with signed requests | `[~]` | `packages/core/src/share*`, `ShareChannelsPanel.tsx`, worker library routes. Shares study materials, not pages or themes. Shared-materials wizard is in review (PR 200). |
| Command palette                                                                          | `[x]` | `CommandPalette.tsx`.                                                                                                                                                    |
| Offline banner and PWA registration                                                      | `[~]` | `OfflineBanner.tsx`, `PwaRegister.tsx`. Offline data model is the local database.                                                                                        |
| Page tree, favorites, trash for notes, icons, covers                                     | `[ ]` | Task trash exists (`lib/task-trash.ts`), nothing for notes.                                                                                                              |
| Public page publishing                                                                   | `[ ]` | Not present.                                                                                                                                                             |

## Theming and design

| Capability                                                 | State | Evidence                                                               |
| ---------------------------------------------------------- | ----- | ---------------------------------------------------------------------- |
| Palettes and light/dark with AA contrast tests             | `[x]` | `ThemeSync.tsx`, `globals.css`, `tests/design-token-contrast.test.ts`. |
| User-created palette, token editor, import and export      | `[ ]` | Palettes are a fixed list in code.                                     |
| Shareable themes                                           | `[ ]` | Not present.                                                           |
| Motion system (GSAP reveal, count-up, reduced-motion hook) | `[x]` | `lib/gsap.ts`, `lib/motion.tsx`, `useReducedMotion.ts`.                |

## Focus and ambient

| Capability                                                                                                                       | State | Evidence                                                                                                                                                     |
| -------------------------------------------------------------------------------------------------------------------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Focus timer and global timer chip                                                                                                | `[x]` | `packages/core/src/focus-timer`, `use-global-timer.tsx`, `TimerChip.tsx`, `app/focus`.                                                                       |
| Generated soundscapes: white, pink, brown noise, rain, rain on window, thunderstorm, 40 Hz, 10 Hz, 6 Hz, cafe                    | `[x]` | `packages/core/src/focus-soundscape.ts`, `SoundscapeBar.tsx`, `lib/audio-engine.ts`. Sounds are synthesized, so there is no asset licensing and no download. |
| Max Focus lock with allowlist, exit gate, session history                                                                        | `[x]` | `components/MaxFocus*.tsx`, `docs/max-focus.md`.                                                                                                             |
| Image, video or live-video backgrounds, particle overlays (rain, snow), sound mixer with per-channel volume, YouTube live themes | `[ ]` | Not present. The 3D world and arena are separate surfaces.                                                                                                   |

## Collaboration, AI and interoperability

| Capability                                                                              | State | Evidence                                                                                                                        |
| --------------------------------------------------------------------------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------- |
| Live study rooms and boss raids over WebSocket (Durable Objects)                        | `[x]` | `apps/worker/src/study-room.ts`, `boss-raid.ts`. These are study sessions, not document collaboration.                          |
| Co-editing of a document (CRDT), cursors, comments                                      | `[ ]` | Not present.                                                                                                                    |
| AI provider registry with several providers, AI is optional and never answers in search | `[x]` | `docs/ai-providers.md`, `packages/ai-adapters`.                                                                                 |
| Anki import and export, AnkiConnect                                                     | `[x]` | `packages/core/src/anki-import`, `anki-export.ts`, `anki-connect`.                                                              |
| Markdown, Notion, Obsidian, CSV import and export of notes                              | `[ ]` | Not present. Universal ingest studio handles learning material (`UniversalIngestStudio.tsx`), not vault import.                 |
| Public API, webhooks                                                                    | `[~]` | HTTP handlers under `apps/web/src/server/handlers`, an MCP server and a CLI exist. No stable documented public API or webhooks. |

## What this means for the order of work

1. A block model and editor (`BLK`) is the foundation. Nothing in `03`, `04`, `06` or `09` can be built well on a plain text area.
2. The design marketplace (`MKT`) is cheap to start because tokens, contrast gates and a signed worker publish path already exist. It depends only on a theme data format and an editor for it.
3. The page designer (`DSG`) needs the block model for notes pages and a widget registry for dashboards. The dashboard already has a component set in `components/dashboard`.
4. Ambient focus (`AMB`) builds on the existing timer and audio engine and needs a background layer and a mixer.
5. Everything is local first, so collaboration (`COL`) comes last and starts with a CRDT decision record.
