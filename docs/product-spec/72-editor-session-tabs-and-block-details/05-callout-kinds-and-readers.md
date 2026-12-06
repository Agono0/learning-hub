# 72.5 Callout kinds and their readers (AS BUILT)

**Status:** reachable - `apps/web/src/components/pages/editor/renderers/CalloutBlock.tsx` exists and the import graph reaches it; `packages/core/tests/blocks-callouts.test.ts` imports it; not driven in a browser.

Header: read at `origin/main` `16a06ea13e61649d8dfd4b29c2e7480225160483`. Files: `packages/core/src/blocks/callouts.ts` (72 lines), `apps/web/src/components/pages/editor/renderers/CalloutBlock.tsx` (87), plus the two other readers in `live-preview.ts` (315) and `markdown.ts` (680). Nothing was run.

### EDX-106 Callout kinds, presentation metadata and the three first-line readers

- **Status:** AS BUILT for the metadata table and the renderer. Three observations about the callout readers are recorded below as UNVERIFIED notes: read in code, nothing run, and no fix proposed here.
- **Parent / sub-features:** EDX. Siblings: EDX-101 to EDX-105. Children: none.
- **What it does:** Fixes what each callout kind looks like (icon, tone, label key) and reads the `> [!kind] Title` first line. Three places in the tree read that line; rules 7 to 9 record what the code appears to do when they differ, marked UNVERIFIED.
- **Rules and edge cases:**
  1. Eight kinds, one table. `CALLOUT_KIND_META` maps each kind to an icon name, a tone and an i18n label key (`callouts.ts` lines 29 to 40). The kinds themselves come from `CALLOUT_KINDS` in `specs.ts` line 12: note, info, tip, warning, danger, question, quote, success.
  2. Icon names are lucide component names and tones are kit badge tones, so the table is a presentation contract, not free text (`callouts.ts` lines 11 to 27).
  3. Label keys are generated from the kind list (`CALLOUT_LABEL_KEYS`, lines 70 to 72), so a new kind cannot ship without a catalog key being named.
  4. Reader one, the block model: `markdown.ts` line 484 matches `[!word]`, lowercases it and makes a callout only when the word is one of `CALLOUT_KINDS`; anything else stays a quote (lines 484 to 490). This is the reader that decides what is stored, and CBA-203 owns its round trip.
  5. Reader two, the live preview: `parseCallout` in `live-preview.ts` (lines 187 to 201) uses `CALLOUT_RE` (`/^>\s?\[!([A-Za-z][\w-]*)\]([+-]?)[ \t]*(.*)$/`, line 40) and accepts any word that starts with a letter, so `[!abstract]` becomes a callout segment in the editor.
  6. Reader three, the shared helper: `parseCalloutFirstLine` (`callouts.ts` lines 56 to 68) returns the kind, the raw word, whether it is known, and the custom title, and maps an unknown word to `note` while keeping `rawKind` and `known: false`.
  7. UNVERIFIED note (read in code, not run): `parseCalloutFirstLine` appears to have no production caller. In the code read, its only importer is `packages/core/tests/blocks-callouts.test.ts`, so the one helper that reports an unknown kind would be exercised by tests only. Not confirmed by a build, a type check or a runtime search.
  8. UNVERIFIED note (read in code, not run): the two production readers appear to disagree on an unknown kind. Read as written, a page containing `> [!abstract] Summary` would show a callout in the live preview (reader two) and be stored as a plain quote (reader one), which would render the same source two ways before and after a save. Not confirmed by running either reader.
  9. UNVERIFIED note (read in code, not run): the fold marker appears to be parsed and then dropped. `CALLOUT_RE` accepts `[!note]+` and `[!note]-`, and `parseCallout` returns `fold` as `'+'`, `'-'` or `''` (`live-preview.ts` lines 178 to 185, 196 to 200); `SegmentView` spreads the parse into the block meta (`SegmentView.tsx` lines 172 to 176) and `BlockMeta` for a callout carries only `calloutKind`, `title` and `body` (`contract.ts` line 35). No component was found that reads a fold state. Not confirmed by running the editor.
  10. The renderer is pure and takes its presentation from the table: the icon component is looked up from `CALLOUT_KIND_META`, the box and the header colour come from the tone, the header shows the translated kind label and then the custom title when there is one, and the body goes through the shared `Markdown` (`CalloutBlock.tsx` lines 59 to 86).
  11. An unknown kind renders with the note look, because the lookup falls back to `CALLOUT_KIND_META.note` (line 63), and the typed word is not shown, because the meta does not carry it.
  12. The body is drawn only when it is not blank, so a callout with a title and no body is one line tall (line 78).
  13. The block is `role="note"` with the block's own `dir`, and clicking it activates the block so the source becomes editable (lines 66 to 70). It offers no edit controls of its own, which is what the contract asks of a renderer.
- **Data:** none new. The stored callout keeps `kind` as a block prop (CBA-104), the title stays in the text, and no field records a fold state.
- **API and events:** none.
- **UI:** an inactive callout block in the live preview; the active block shows the `>` lines instead (OBX-102 rule 5).
- **Repo placement:** metadata and the helper `packages/core/src/blocks/callouts.ts`; the other two readers `packages/core/src/blocks/markdown.ts` and `packages/core/src/blocks/live-preview.ts`; the renderer `apps/web/src/components/pages/editor/renderers/CalloutBlock.tsx`. Tests: `packages/core/tests/blocks-callouts.test.ts` (66 lines), `apps/web/tests/editor-renderers.test.ts` (98).
- **Dependencies:** `specs.ts` (`CALLOUT_KINDS`), `contract.ts` (`BlockRenderProps`, `BlockMeta`), `ui/Markdown`, the i18n catalogs for `editor.render.callout.*`.
- **Acceptance:**
  - [ ] Each of the eight kinds renders its own icon and tone.
  - [ ] `> [!warning] Read this first` shows the translated kind label and then the title.
  - [ ] An unknown kind such as `[!abstract]` renders with the note look and does not crash.
  - [ ] The same source renders the same way before and after a save (unverified: the code read in rule 8 suggests an unknown kind does not).
  - [ ] A fold marker does not change what is stored.
- **Test plan:** `blocks-callouts.test.ts` covers the metadata and the helper. If the three notes are ever taken up, the test that settles them is one that runs the same first line through all three readers and asserts one answer.
- **Sources:** `callouts.ts`, `CalloutBlock.tsx`, `live-preview.ts` (callout parts), `markdown.ts` (quote and callout branch), `contract.ts` (read); test files (listed, not run).
- **Baseline:** [x] for the metadata table and the renderer, both on main at `16a06ea1`. The three reader observations in rules 7 to 9 are UNVERIFIED notes and do not change the baseline.
- **Arabic and RTL:** the label comes from the catalog, which carries Arabic for all eight `editor.render.callout.*` keys, and the renderer applies the block's `dir`, so an Arabic callout body and header align right. The title is user text and is not direction-forced, so an English title inside an Arabic callout keeps its own order. The kind word itself is matched in lower case ASCII, so an Arabic word in the bracket is not a known kind and follows the unknown-kind path.

#### EDX-106 follow-up: one reader, folds, verified (this PR)

The three UNVERIFIED notes above were run against the code and are now settled.

- **Rule 8 was true and is fixed.** `markdown.ts` stored `[!abstract]` as a quote while `live-preview.ts` drew a callout. Both now call `parseCalloutFirstLine` from `callouts.ts` (through `parseKnownCalloutLine` for a whole `>` line in the live preview, and directly in `markdown.ts`). A kind outside `CALLOUT_KINDS` is a quote in both, so the same source looks the same before and after a save. `CALLOUT_RE` is gone from `live-preview.ts`.
- **Rule 7 is fixed.** `parseCalloutFirstLine` now has two production callers, so it is no longer test-only.
- **Rule 9 is fixed.** The fold marker is part of the grammar: `parseCalloutFirstLine` returns `fold` (`'+'`, `'-'` or `''`), the block model keeps it as a `fold` prop only when present, and `calloutMarker` writes it back (`> [!tip]- Title`). Before this change the block model left `-` inside the title text. `CalloutBlock` shows a toggle button for a foldable callout (`aria-expanded`, labelled from `editor.render.callout.collapse` / `.expand`, Arabic included). `-` starts closed, `+` starts open. Folding is view state: it writes nothing to the page and clicking the toggle does not activate the block.
- **Nested quotes.** `> > [!note] x` is still a quote: the block model reads the first line after the first `>` has been stripped and does not strip a second one.
- **Tests:** `packages/core/tests/blocks-callouts.test.ts` (fold, known-line gate, marker write-back, both readers agree on unknown and on folded kinds, round trip) and `apps/web/tests/editor-renderers.test.ts` (closed, open and no-fold renders).
