# Learning HUB product spec: workspace, editor, databases, designer, marketplace, ambient focus

This folder is the backlog for turning Learning HUB from a set of study studios into a full personal workspace that still keeps its learning-science core. Every feature has an ID, a checkbox and enough detail that one agent can pick it up and ship it without a meeting.

## How to pick up a feature

1. Open the area folder (`02-editor-blocks/` and so on) and choose an entry whose dependencies are all `[x]`.
2. Read its **Existing code** line. If it names a file, extend that file, do not fork a parallel one.
3. Implement behind the stated acceptance criteria. Each criterion is testable. Add the tests named in the entry (or equivalent).
4. Tick the box in the same PR. A sub-feature box is ticked when its own criteria pass. The parent box is ticked when every child is `[x]`.
5. Do not tick a box for anything you did not run. Say what you could not verify in the PR.

## Checkbox legend

| Mark  | Meaning                                                                 |
| ----- | ----------------------------------------------------------------------- |
| `[ ]` | Not started, or no usable implementation exists in the repo.            |
| `[~]` | Partly present. The entry says exactly what exists and what is missing. |
| `[x]` | Fully implemented and covered by tests. The entry names the files.      |

The baseline marks come from `01-existing-baseline.md`, which was written by reading the repo at the commit named there. When the code and a box disagree, the code wins and the box is a bug.

## ID scheme

`AREA-NNN` for a feature, `AREA-NNN.k` for a sub-feature, `AREA-NNN.k.j` for a sub-sub-feature. Areas:

| Prefix | Folder                        | Scope                                                                         |
| ------ | ----------------------------- | ----------------------------------------------------------------------------- |
| BLK    | `02-editor-blocks/`           | Block model, rich text, slash menu, block types, editing behaviors            |
| DBS    | `03-databases/`               | Tables, views, properties, relations, formulas, filters                       |
| PGS    | `04-pages-workspace/`         | Page tree, sharing, publishing, trash, offline, workspace settings            |
| KNW    | `05-linking-knowledge/`       | Links, backlinks, graph, canvas, properties, daily notes, search, vaults      |
| DSG    | `06-page-designer/`           | User-designed dashboards and note pages, layouts, widgets                     |
| MKT    | `07-design-marketplace/`      | Design systems: tokens, theme editor, publish, share, import                  |
| AMB    | `08-ambient-focus/`           | Backgrounds, sound mixer, timers, focus rooms, session journaling             |
| COL    | `09-collab-sync-ai/`          | Collaboration, comments, history, sync, AI, import/export, API                |
| LRN    | `10-learning-integration/`    | Where every feature feeds the learning-science engine                         |
| VTB    | `49-visual-template-builder/` | Visual template builder: document model, editor, widgets, publishing, updates |

IDs are permanent. A removed feature keeps its ID with a `Superseded by` note so links never break.

## Priority and effort

| Priority | Meaning                                                                             |
| -------- | ----------------------------------------------------------------------------------- |
| P0       | The product is not coherent without it. Blocks other areas.                         |
| P1       | Expected by anyone coming from Notion or Obsidian. Ship in the first wave after P0. |
| P2       | Strong differentiator or quality-of-life.                                           |
| P3       | Nice to have, or needs a prior decision.                                            |

Effort: S is under a day for one agent, M is 1 to 3 days, L is a week or more and should be split before starting.

## Entry template

Most feature entries use this shape, so entries can be scanned and diffed.

```
### BLK-014 [ ] Callout block
Source: Notion (callout), Obsidian (callouts), AppFlowy (callout block)
Priority: P1  Effort: S  Depends on: BLK-001, BLK-005
Existing code: none  (or a file path)
Summary: one paragraph that says what it is for.
Data model: the fields and invariants.
UX: what the user sees and does, including keyboard and touch.
Acceptance:
- Testable statement.
Sub-features:
- [ ] BLK-014.1 ...
```

## The second shape in use

The folders `04-pages-workspace/` and `05-linking-knowledge/` (1,514 of the 1,699 entries at the
2026-12-02 measurement) write their entries as bold bullet labels instead of the template above:

```
### KNW-1070 [ ] Incremental index build keeps its storage
- **Parent / sub-features:** deepens KNW-240. Children .1 rules, .2 states, .3 errors.
- **What it does:** one paragraph that says what it is for.
- **Rules and edge cases:**
  1. A rule, stated so it can be tested.
```

Both shapes are valid, and `packages/core/src/observability/spec-registry.ts` checks each against the
fields its own shape requires (`Source`, `Priority`, `Effort`, `Existing code`, `Summary`, `Acceptance`
for the template; `What it does` and `Rules and edge cases` for the bullet shape). A new entry uses the
template above; converting an old one is welcome but not required, and nothing is renamed to fit.

The registry check also holds the rules this page states: an id is defined once, an area prefix stays in
its folder, a sub-feature names a parent that exists, a parent box is ticked only when every child is,
a `Depends on:` names an entry that exists and never forms a cycle, and an ADR is numbered in order,
carries its sections, and has a row in `docs/adr/README.md`. Run it with
`UPDATE_SPEC_REGISTRY=1 npx vitest run packages/core/tests/spec-registry-ratchet.test.ts` to refresh the
measurement, and read the panel at `/diagnostics/spec-registry`.

## Sources and licensing

The product ideas come from public documentation, public product pages, changelogs and hands-on knowledge of four products:

- **Notion**: help center and API reference. Closed source. Feature ideas only.
- **Obsidian**: help site, developer docs and the Bases and Canvas documentation. Closed source app, open file formats (Markdown, JSON Canvas). The JSON Canvas spec is open and may be implemented directly.
- **AppFlowy**: public repository and docs, https://github.com/appflowy-io/appflowy. It is licensed AGPL-3.0. **We study its features and architecture ideas only. No AppFlowy code, assets, strings or schemas are copied into Learning HUB.** Every entry that cites AppFlowy describes behavior we reimplement from scratch. Contributors must not paste code from that repository into a PR, and reviewers should reject any that looks copied.
- **WonderSpace** (https://www.wonderspace.app/): public site and its newsletter changelog. The product pages are thin, so entries from it that could not be confirmed from a public source say `Unverified detail` and describe our own design instead.

No third-party logos, product names in the UI, fonts or artwork are used. Learning HUB keeps its own branding.

## Rules every feature must follow

These come from the repo's existing standards and are not optional.

- **Local first.** The app works offline. New data goes through the existing db package and the encrypted sync path (`packages/db/src/sync.ts`, `crypto-sync.ts`). A feature that needs the network says so and degrades cleanly.
- **No remote code.** Shared themes, designs and templates are data, never script. See `07-design-marketplace/`.
- **Accessibility.** Keyboard operable, screen-reader labels, AA contrast in every palette (the contrast tests enforce this), reduced-motion respected (`useReducedMotion`).
- **RTL and Arabic.** Layouts use logical properties. Every text surface is tested with Arabic content and mirrored layout.
- **Performance budget.** A page of 5,000 blocks scrolls at 60 fps using windowing (`use-windowed-list.ts` is the starting point). Typing latency under 16 ms.
- **Tests.** Pure logic goes in `packages/core` with vitest. UI gets a unit test and, for flows, a Playwright test.
- **Learning tie-in.** Each area ends with how it feeds the learning engine (`10-learning-integration/`). A workspace that is only a notes app is out of scope.

## Folder map

| File or folder             | Contents                                        |
| -------------------------- | ----------------------------------------------- |
| `01-existing-baseline.md`  | Honest audit of what already exists, with paths |
| `02-editor-blocks/`        | Editor and blocks                               |
| `03-databases/`            | Databases and views                             |
| `04-pages-workspace/`      | Pages and workspace                             |
| `05-linking-knowledge/`    | Linking and knowledge                           |
| `06-page-designer/`        | Custom dashboard and notes designer             |
| `07-design-marketplace/`   | Design-system marketplace                       |
| `08-ambient-focus/`        | Ambient focus space                             |
| `09-collab-sync-ai/`       | Collaboration, sync, AI, import/export          |
| `10-learning-integration/` | Learning tie-ins                                |
| `99-traceability.md`       | ID index and dependency graph                   |
