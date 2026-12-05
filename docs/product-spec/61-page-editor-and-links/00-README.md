# 61 The page editor surface (as built, with the remaining gaps)

**Status:** reachable - `apps/web/src/components/pages/PageTabs.tsx` exists and the import graph reaches it; `packages/core/tests/live-preview.test.ts` imports it; not driven in a browser.

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: read at `origin/main` `16a06ea13e61649d8dfd4b29c2e7480225160483`. The scan wake named `f3ce0e6cfb76f317fc0b0686caec3c748345e9ae`, which is an ancestor of that commit and has no live-preview editor, so every entry below records the newer commit and says which files it read. Template: `../00-entry-template.md`. Nothing here was run: rules were read in code, tests were read by name, and no browser was opened.

## Scope: the editor, not the links

This folder records the live-preview editing surface of a page and nothing else. The wikilink bundle landed in the same change, but it is recorded in `../70-obsidian-links-as-built/01-obsidian-links-as-built.md` as OLG-001 to OLG-006, and the page graph handler is SPR-803 in `../68-handlers-gap-scan-as-built/01-session-pages-graph-and-forms-resume-handlers.md`. Link mechanics are cross-referenced here and not repeated.

The folder was created as `61-planned-obsidian-core-surfaces`, holding planned stubs for both bundles. It is renamed because the editor bundle is now code. The five link entries it also carried (OBX-201 to OBX-205) are dropped: they duplicated OLG-001 to OLG-006 and SPR-803. What remains is OBX-101 to OBX-105.

## Status legend

| Mark     | Meaning                                                                                                         |
| -------- | --------------------------------------------------------------------------------------------------------------- |
| AS BUILT | The code is on main at the commit above. The entry names the files and lines, and says what is missing or weak. |
| PLANNED  | Not on main. The entry says what exists instead, so the gap is plain.                                           |
| PARTLY   | Part of the surface is on main, the rest is listed as a gap inside the entry.                                   |

## Entries

| Id      | Title                                                              | Status             |
| ------- | ------------------------------------------------------------------ | ------------------ |
| OBX-101 | The editing surface: segments, the active textarea, read-only mode | AS BUILT           |
| OBX-102 | What is drawn and what stays source                                | AS BUILT           |
| OBX-103 | Caret, selection, composition, keys and undo                       | AS BUILT, undo gap |
| OBX-104 | The plug-in contract and the four block renderers                  | AS BUILT           |
| OBX-105 | The slash menu and the `[[` link menu                              | AS BUILT           |

## Files this folder records

| Area   | Core                                                                            | Web                                                                           | Tests                                                                                                                                                                                                                               |
| ------ | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Editor | `packages/core/src/blocks/live-preview.ts`, `refs.ts`, `outline.ts`, `slash.ts` | `apps/web/src/components/pages/editor/` (11 files), `outline/PageOutline.tsx` | `packages/core/tests/live-preview.test.ts`, `blocks-slash.test.ts`, `refs.test.ts`, `blocks-outline.test.ts`, `apps/web/tests/live-preview-view.test.ts`, `editor-renderers.test.ts`, `ref-links.test.ts`, `ref-navigation.test.ts` |

`refs.ts`, `refLinks.ts` and `refNavigation.ts` appear here only as editor wiring: the editor draws a ref segment and opens the menu. What a link means, how it resolves and how the graph is built belong to folder 70.

## What this folder does not cover

The page workspace shell landed with the editor and is outside this scope: `apps/web/src/components/pages/PageTabs.tsx`, `SplitPane.tsx` and `outline/PageOutline.tsx` are wired in `PageWorkspace.tsx` at lines 508, 791 and 612. They are page surfaces rather than editor surfaces, so they are named here for the lane that owns them. `PageOutline` is described only where the editor feeds it (OBX-104).

## Cross-references

- Link surfaces as built: `../70-obsidian-links-as-built/01-obsidian-links-as-built.md` (OLG-001 syntax and embeds, OLG-002 resolution, OLG-003 graph, OLG-004 mentions and rename, OLG-005 links panel, OLG-006 anchor list). The editor feeds OLG-006 through its menu; the mechanics stay in that entry.
- Editor product target and its rules: `02-editor-blocks/17-editor-core-details.md` (BLK-278 document model, BLK-283 IME composition, BLK-284 autosave and dirty tracking, BLK-287 windowing). Those boxes stay with that lane and are not ticked here.
- Block model as built: `60-core-modules-as-built/01-block-model-as-built.md`. Its header says PR-A was in flight and needs a re-check when it lands. This folder is that re-check for the editing surface.
- Handler folders: `63-api-handlers-as-built/` holds forms and curriculum handlers, and the page graph route is SPR-803 in folder 68, so the editor records no routes of its own.
