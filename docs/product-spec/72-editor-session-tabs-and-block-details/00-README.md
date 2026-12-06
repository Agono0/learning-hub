# 72 Editor sessions, page tabs and block details (as built)

**Status:** reachable - `apps/web/app/notes/page.tsx` exists and the import graph reaches it; `apps/web/tests/page-tabs.test.ts` imports it; not driven in a browser.

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: read at `origin/main` `16a06ea13e61649d8dfd4b29c2e7480225160483`. Template: `../00-entry-template.md`. Nothing here was run: rules were read in code, tests were read by name, and no browser was opened.

## Scope

Six editor-area surfaces that no folder recorded, all on main at the commit above:

- the note edit session state machine and the hook around it (EDX-101, EDX-102),
- the `/notes` screen that uses it (EDX-103),
- the page tab and split-pane model plus its two components (EDX-104),
- the mermaid subset grammar and its positioned layout (EDX-105),
- the callout kind metadata and the three callout first-line readers (EDX-106).

EDX-106 carries three observations about the callout readers (an unknown-kind disagreement between two readers, a helper with no production caller, and a fold marker that appears to be parsed and dropped). They are recorded as UNVERIFIED notes: read in code, nothing run, and no fix proposed in this folder.

## Why this is not a duplicate

Coverage was compared by mechanic, not by path. For each target file, this is what already exists and why folder 72 still records it:

| Target file                                                                                        | Mechanic                                                                                                             | Existing entry that touches it                                                                                                                                                          | Why 72 is not a duplicate                                                                                                                          |
| -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web/src/lib/note-editor-session.ts`                                                          | Edit session state: epoch, baseline against values, remote change, save snapshots, request matching                  | None. No spec file mentions this path. OBX-101 to OBX-105 record the `/p` page editor, which has its own dirty flag and save button, not this machine                                   | A different surface with different rules (navigation guard, discard, reload), so nothing is restated                                               |
| `apps/web/src/lib/use-note-editor-session.ts`, `components/notes/UnsavedNoteDialog.tsx`            | Dirty guard on navigation, beforeunload warning, save-and-continue, discard-and-continue                             | None                                                                                                                                                                                    | The guard and the three-way dialog exist nowhere in the spec                                                                                       |
| `apps/web/app/notes/page.tsx`                                                                      | The `/notes` screen: list, editor, supertag fields, bullets to cards, backlinks, save and status states              | `02-editor-blocks/17-editor-core-details.md` and others name `app/notes` as a product target, with no as-built record. OBX-101 to OBX-105 record `/p`                                   | Product target is not as-built. `/p` and `/notes` are separate screens with separate save paths                                                    |
| `apps/web/src/lib/page-tabs.ts`, `components/pages/PageTabs.tsx`, `components/pages/SplitPane.tsx` | Tab list and split-pane state, eviction, neighbour activation, swap, persistence, arrow keys, read-only side pane    | Folder 61 `00-README.md` names `PageTabs.tsx` and `SplitPane.tsx` as out of that folder's scope. OBX-101 records `PageWorkspace.tsx` editor wiring only (lines 619 to 635)              | The tab state model, its rules and the read-only pane are recorded in no entry; 61 explicitly hands them off                                       |
| `packages/core/src/blocks/mermaid-lite.ts`                                                         | Mermaid subset grammar, statement scanning, flow layout, sequence parse, unsupported detection, code-point measuring | OBX-104 rule 8 records the renderer plug and the fallback to code. CBA-103 and CBA-104 record the block registry and block kinds, not this grammar                                      | 72 records the accepted syntax and the layout model; the renderer contract and the fallback stay in OBX-104 and are cross-referenced, not restated |
| `packages/core/src/blocks/callouts.ts`                                                             | Callout kind presentation metadata (icon, tone, label key) and the `> [!kind] Title` first-line grammar              | CBA-104 records the callout `kind` prop and `CALLOUT_KINDS`; CBA-203 records the `> [!kind]` round trip and its known-kind gate; OBX-102 rule 5 and OBX-104 rule 5 record what is drawn | 72 records the metadata table and the label-key list, plus three UNVERIFIED notes on how the readers differ, which no entry states                 |

## Status legend

| Mark     | Meaning                                                                                                         |
| -------- | --------------------------------------------------------------------------------------------------------------- |
| AS BUILT | The code is on main at the commit above. The entry names the files and lines, and says what is missing or weak. |
| PARTLY   | Part of the surface is on main, the rest is listed as a gap inside the entry.                                   |

## Entries

| Id      | Title                                                                 | Surface       | Status                       |
| ------- | --------------------------------------------------------------------- | ------------- | ---------------------------- |
| EDX-101 | The note edit session state machine                                   | Notes session | AS BUILT                     |
| EDX-102 | The session hook: dirty guard, save, discard                          | Notes session | AS BUILT                     |
| EDX-103 | The `/notes` screen                                                   | Notes screen  | AS BUILT, gaps               |
| EDX-104 | Page tabs and the read-only split pane                                | Pages shell   | AS BUILT, gaps               |
| EDX-105 | The mermaid subset grammar and its layout model                       | Editor blocks | AS BUILT                     |
| EDX-106 | Callout kinds, presentation metadata and the three first-line readers | Editor blocks | AS BUILT, 3 unverified notes |

## Files this folder records

| Area       | Core                                             | Web                                                                                                                                   | Tests                                                                                                   |
| ---------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Session    | none                                             | `apps/web/src/lib/note-editor-session.ts` (144), `lib/use-note-editor-session.ts` (92), `components/notes/UnsavedNoteDialog.tsx` (49) | `apps/web/tests/note-editor-session.test.ts` (105)                                                      |
| Notes page | none                                             | `apps/web/app/notes/page.tsx` (498)                                                                                                   | none of its own; the session test covers the reducer                                                    |
| Tabs       | none                                             | `apps/web/src/lib/page-tabs.ts` (112), `components/pages/PageTabs.tsx` (87), `components/pages/SplitPane.tsx` (63)                    | `apps/web/tests/page-tabs.test.ts` (81)                                                                 |
| Mermaid    | `packages/core/src/blocks/mermaid-lite.ts` (472) | `apps/web/src/components/pages/editor/renderers/MermaidBlock.tsx` (246)                                                               | `packages/core/tests/blocks-mermaid-lite.test.ts` (118), `apps/web/tests/editor-renderers.test.ts` (98) |
| Callouts   | `packages/core/src/blocks/callouts.ts` (72)      | `apps/web/src/components/pages/editor/renderers/CalloutBlock.tsx` (87)                                                                | `packages/core/tests/blocks-callouts.test.ts` (66), `apps/web/tests/editor-renderers.test.ts` (98)      |

## Cross-references

- The `/p` page editor, its segments, caret, contract and menus: `../61-page-editor-and-links/` (OBX-101 to OBX-105).
- Links and the link panel: `../70-obsidian-links-as-built/01-obsidian-links-as-built.md` (OLG-001 to OLG-006).
- Block registry, block kinds, tree and Markdown round trip: `../60-core-modules-as-built/01-block-model-as-built.md` (CBA-101 to CBA-106) and `02-block-markdown-as-built.md` (CBA-201 to CBA-203).
- Product targets for the notes screen and the editor: `02-editor-blocks/17-editor-core-details.md`; for tabs and reading modes: `04-pages-workspace/14-page-reading-modes-and-display.md`.

## Status of the gaps (follow-up PR `feat/spec-72-editor-session-tabs-and-block-details`)

| Gap | Result |
| --- | --- |
| EDX-102 hook had no test; dialog was English only | Tested in `apps/web/tests/dom/note-editor-session-hook.test.tsx`; dialog translated (en, ar) |
| EDX-103 rule 15, English literals on `/notes` | Page already translated; the one remaining untranslated part was the unsaved dialog, now fixed |
| EDX-104 rule 13, tabs not shared between windows | `adoptRemoteTabs` plus a `storage` listener; this window's page is never moved |
| EDX-106 rules 7 to 9, reader disagreement and dropped fold | One shared reader, fold marker parsed, stored and rendered |
| Not done here | Server revision check on note save (EDX-103 rule 16), offline queue (rule 17), drag-to-split and a second editor (EDX-104 rule 15): each needs an API or product decision, not a client change |
