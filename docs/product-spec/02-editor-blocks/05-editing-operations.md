# 02.05 Editing operations (full template entries)

**Status:** reachable - `apps/web/app/notes/page.tsx` exists and the import graph reaches it; `packages/core/tests/clipboard-bidi-prefs.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab (paths re-verified at 472d86f where noted). Template: `../00-entry-template.md`. Research: `../research/notion-inventory-02-blocks.md` (Notion block model and lifecycle, observed 2026-11-29), `../research/appflowy-inventory-01-editor-blocks.md` (AppFlowy editor blocks, idea-only where AGPL), `../research/logseq-inventory-01-outliner-block-references.md` (outliner and keyboard model, idea-only where AGPL), `../research/obsidian-inventory-11-editing-syntax.md` (Markdown flavor and formatting syntax).

Baseline context: today a note is one Markdown string (`packages/core/src/notes.ts`, `apps/web/app/notes/page.tsx`). There is no block editor, so every entry here is new work on top of BLK-001 (block tree) unless its Baseline line says otherwise.

### BLK-100 Paste pipeline with format negotiation

- **Parent / sub-features:** BLK-034 (multi-block selection, copy, cut and paste). Children: BLK-101 copy formats, BLK-104 IME input.
- **What it does:** pasting into the editor reads every format the clipboard offers and picks the richest one the editor can keep faithfully. The user can force plain text pasting.
- **Rules and edge cases:**
  1. Preference order: internal block payload, text/html, text/markdown, text/plain. The first present wins.
  2. Internal block payloads carry a schema version; a newer payload on an older app pastes only the fields it understands and keeps the rest as plain text (proposal).
  3. HTML from outside is sanitized against the allowlist in `packages/core/src/html-scan.ts`; disallowed tags are unwrapped, not dropped with their text.
  4. A pasted URL alone on an empty block offers three choices: bookmark card (BLK-051), inline link, plain text. The choice is remembered per session only.
  5. Pasting into a code block always inserts plain text and never creates new blocks.
  6. Pasting multiple blocks into the middle of a text block splits the text at the caret and inserts the blocks between the halves.
  7. A paste larger than the page limit (BLK-008) is refused with a count of what would have been added; nothing is inserted partially.
  8. Plain-text paste keeps line breaks as separate blocks only when the source was block-structured; single newlines inside one pasted paragraph stay one block (proposal).
- **Data:** no new fields. Uses the block registry (BLK-003) for per-type `importMarkdown` and `importHtml` hooks. Internal clipboard payload: `{ app: 'learning-hub', version: 1, blocks: SerializedBlock[] }` (proposal).
- **API and events:** none on the server. Emits `editor.paste` with format chosen, block count and duration for telemetry (local only).
- **UI:** paste choice popover for the URL case; refusal toast for the size case; progress bar for pastes over 500 blocks (proposal).
- **Repo placement:** core `packages/core/src/blocks/paste.ts` (new), web hook `apps/web/src/components/editor/usePaste.ts` (new), tests `packages/core/tests/paste.test.ts` (new).
- **Dependencies:** BLK-001, BLK-003, BLK-008, BLK-009, BLK-051.
- **Acceptance:**
  - [ ] Each rule has a dedicated test, including the sanitize, split-insert and refusal cases.
  - [ ] A paste of 1,000 blocks completes in under 500 ms on the reference laptop (proposal budget).
  - [ ] Round trip: copy blocks, paste into another page, and the trees are deep-equal except ids.
- **Test plan:** unit tests per rule with fixture clipboards (Notion-export HTML, Google Docs HTML, raw Markdown); manual script: paste from a web page, a code editor and a spreadsheet.
- **Sources:** Notion content API write behavior in `notion-inventory-02-blocks.md` sections 9.2 and 9.3 (verified); Logseq block identity on copy and paste in `logseq-inventory-01-outliner-block-references.md` section 2.6 (idea only).
- **Baseline:** [~] Partly built. `packages/core/src/blocks/paste.ts` picks the first present format (internal, html, markdown, plain), sanitizes by unwrapping disallowed tags, splits at the caret and refuses a paste over the page limit; `packages/core/tests/paste.test.ts` and `url-paste.test.ts` cover these. Not built: the web hook, the 1,000-block timing test and the copy-then-paste round-trip test. Checked at commit 02520e00.
- **Arabic and RTL:** pasted mixed-direction HTML keeps its direction attributes; sanitization must not strip `dir` or `lang`. Plain-text paste direction is resolved by the first strong character (BLK-108).

### BLK-101 Copy and cut serialization

- **Parent / sub-features:** BLK-034. Children: none.
- **What it does:** copying blocks writes three clipboard formats at once so the same paste works inside the app, into another editor as HTML, and into a terminal as Markdown.
- **Rules and edge cases:**
  1. Formats written: internal payload, text/html, text/markdown and text/plain, all from the same selection.
  2. Cutting marks the blocks for move; pasting once moves them, and the cut marks clear after the first paste.
  3. Copying a partial text selection writes only text formats, never a block payload.
  4. Copying a synced block (BLK-061) copies a reference, and pasting it in another page creates a new sync instance, not a detached copy. A second choice offers a detached copy.
  5. Hidden blocks inside a collapsed toggle are included when their parent is selected.
  6. Code block content is copied with its language tag so a paste into another Learning HUB page restores the language.
  7. The Markdown export in the clipboard uses the interchange contract of BLK-009, so it is byte-stable for round-trip tests.
- **Data:** none new. Serialization reuses `serializeBlock` (BLK-001) and the Markdown exporter (BLK-009).
- **API and events:** emits `editor.copy` with format sizes. No server work.
- **UI:** no visible chrome; the cut blocks dim until the first paste or Escape.
- **Repo placement:** core `packages/core/src/blocks/clipboard.ts` (new), tests `packages/core/tests/clipboard.test.ts` (new).
- **Dependencies:** BLK-001, BLK-009, BLK-034, BLK-061.
- **Acceptance:**
  - [ ] Every format is present on copy of a mixed selection (test with a clipboard stub).
  - [ ] Cut-then-paste moves exactly once; a second paste inserts a copy with new ids.
  - [ ] The HTML output passes the sanitizer of BLK-100 unchanged (round-trip self-check).
- **Test plan:** unit with clipboard stub; manual: copy into an external editor and a plain terminal.
- **Sources:** Logseq block identity on copy/paste, `logseq-inventory-01-outliner-block-references.md` section 2.6 (idea only).
- **Baseline:** [~] Partly built. `packages/core/src/blocks/clipboard.ts` writes four formats from one selection, keeps hidden children, copies a synced block as a reference and marks a cut until the first paste; `packages/core/tests/clipboard-bidi-prefs.test.ts` covers these. Not built: the sanitizer round-trip self-check. Checked at commit 02520e00.
- **Arabic and RTL:** HTML export carries `dir` per block; Markdown export of RTL text adds no direction marks, direction is derived on re-import (BLK-108).

### BLK-102 Drag and drop move semantics

- **Parent / sub-features:** BLK-033 (block handle). Children: none.
- **What it does:** dragging one or more selected blocks moves them within the page, into a toggle or list, or onto a page link in the sidebar to move them to that page.
- **Rules and edge cases:**
  1. A drag shows one insertion line between blocks or an indent guide for nesting; both are never shown at once.
  2. Dropping into a target that the registry forbids (BLK-003 capability flags) refuses with a one-line hint and no change.
  3. Dragging a parent into its own descendant is refused silently by removing that descendant from the drop targets.
  4. A drop onto the page strip at the top or bottom inserts at that end.
  5. Dragging across pages uses one transaction: insert at target, soft-delete at source, so undo restores both sides (BLK-007).
  6. Auto-scroll starts within 24 px of the viewport edge at a speed proportional to pointer distance (proposal).
  7. During drag the editor is read-only for other input; Escape cancels and restores pointer focus.
  8. On touch devices drag starts only from the handle after a 150 ms hold, so scroll and drag never conflict (proposal).
- **Data:** position changes use fractional keys (BLK-004); cross-page moves rewrite `page_id` for the subtree (BLK-001).
- **API and events:** repository `moveBlock` (BLK-001). Emits `editor.move` with block count and target page.
- **UI:** insertion line, indent guide, drag ghost showing the first line of text, forbidden-drop cursor.
- **Repo placement:** web `apps/web/src/components/editor/drag-drop.ts` (new), core move logic in `packages/core/src/blocks/move.ts` (new), tests `packages/core/tests/move.test.ts` (new).
- **Dependencies:** BLK-001, BLK-003, BLK-004, BLK-007, BLK-033.
- **Acceptance:**
  - [ ] Cycle refusal, capability refusal and cross-page undo each have a test.
  - [ ] A simulated two-device move into the same slot converges (BLK-004 tie-break).
  - [ ] Escape during drag leaves the tree byte-identical (property test).
- **Test plan:** unit and property tests in core; UI test with synthetic pointer events; manual on a touch device.
- **Sources:** Notion nesting writes in `notion-inventory-02-blocks.md` section 3.2 (verified); AppFlowy drag handle in `appflowy-inventory-01-editor-blocks.md` (idea only).
- **Baseline:** [ ] new.
- **Arabic and RTL:** insertion guides mirror in RTL layouts; drag ghost text uses `dir="auto"`.

### BLK-103 Keyboard navigation model

- **Parent / sub-features:** BLK-031 (key behaviors), BLK-030 (editor state). Children: none.
- **What it does:** every editing action is reachable from the keyboard alone, and the key map is one documented table that the app, the cheat sheet and the tests share.
- **Rules and edge cases:**
  1. Arrow up and down move the caret between blocks at the nearest horizontal offset, keeping the goal column across repeats.
  2. Escape moves from text editing to block selection; arrows then move the selection block by block; Enter returns to text editing.
  3. Shift extends selection across blocks in both modes.
  4. Every shortcut has a macOS variant and a Windows/Linux variant; the table is data, not code, so tests iterate it.
  5. A shortcut that conflicts with an OS or screen reader shortcut is never bound (list maintained in the key map table).
  6. The cheat sheet (opened with `?`) lists exactly the entries in the key map table, verified by a test.
  7. Unhandled keys always fall through to the browser; the editor never swallows a key without acting.
- **Data:** key map table in core as `KeyBinding[] { id, keys: { mac, other }, action, when }` (proposal).
- **API and events:** none.
- **UI:** cheat sheet modal, block selection outline, caret goal-column behavior invisible.
- **Repo placement:** core `packages/core/src/blocks/keymap.ts` (new), web dispatcher `apps/web/src/components/editor/keymap.ts` (new), tests `packages/core/tests/keymap.test.ts` (new).
- **Dependencies:** BLK-030, BLK-031, BLK-034, BLK-107.
- **Acceptance:**
  - [ ] Every binding in the table has an action test and a when-guard test.
  - [ ] The cheat sheet test compares the rendered list with the table.
  - [ ] Keyboard-only script: create, nest, move, convert and delete a block without a pointer (UI test).
- **Test plan:** unit table tests; UI keyboard-only script; manual with a screen reader running.
- **Sources:** Logseq keyboard model, `logseq-inventory-01-outliner-block-references.md` section 2.7 (idea only).
- **Baseline:** [ ] new.
- **Arabic and RTL:** arrow keys follow visual direction in RTL blocks (left moves visually left); block-level up and down are direction-neutral.

### BLK-104 IME and composition text handling

- **Parent / sub-features:** BLK-020 (rich text run model). Children: none.
- **What it does:** input through an input method editor (Arabic shaping and diacritics, CJK composition, dead keys) commits text only at composition end, so the document never holds half-composed states.
- **Rules and edge cases:**
  1. During composition, markdown auto-format rules (BLK-120 family) do not fire.
  2. A composition that ends with the caret elsewhere (user clicked away) commits at the original position.
  3. Undo during composition is delegated to the IME; after commit, one undo step removes the whole committed run (proposal).
  4. Dead-key sequences (for example accent then letter) never leave orphan combining marks as separate runs.
  5. Arabic diacritics typed after a base letter stay in the same text run as the base letter, so mark-aware search (KNW area) sees them together.
  6. Composition events never trigger autosave; only the commit does (BLK-105).
- **Data:** none new; text runs per BLK-020.
- **API and events:** none.
- **UI:** composition underline rendered by the browser, never styled away.
- **Repo placement:** web `apps/web/src/components/editor/input-composition.ts` (new); tests with synthetic composition events `apps/web/tests/editor-ime.test.ts` (new).
- **Dependencies:** BLK-020, BLK-105, BLK-120.
- **Acceptance:**
  - [ ] Composition-start, composition-end and cancel paths each have a test.
  - [ ] A test types Arabic with a diacritic sequence and asserts one run with the marks attached.
  - [ ] Auto-format does not fire mid-composition (regression test).
- **Test plan:** UI tests with synthetic composition events; manual with Windows Arabic, macOS Arabic and one CJK IME.
- **Sources:** no research file covers IME behavior; entry is original design (proposal).
- **Baseline:** [ ] new.
- **Arabic and RTL:** this is the Arabic input path; shaping is done by the platform, but run splitting must treat a letter with its harakat as one unit.

### BLK-105 Autosave, dirty tracking and edit conflicts

- **Parent / sub-features:** BLK-001. Children: none.
- **What it does:** every committed change saves locally at once and syncs when online. The user can always see whether their work is safe.
- **Rules and edge cases:**
  1. A change is written to the local database in the same transaction as the block change; there is no in-memory-only state after a commit.
  2. The save indicator has three states: saved, saving, offline (saved locally). There is no "unsaved" state the user can lose by closing the app.
  3. Two devices editing the same page offline merge with the sync merge model (`mergeBackup`, natural keys, tombstones in `packages/db/src/sync.ts`); block-level edits merge field by field.
  4. When a merge must pick one side for a single-value field (one block's text), the later `updated_at` wins and the losing text is kept in block history (HIS area).
  5. A page open on two tabs of one browser coordinates over BroadcastChannel; the second tab reloads its tree on change instead of merging blindly (proposal).
  6. Sync failure keeps editing fully usable; the indicator shows offline and a retry runs with backoff (COL/12 area owns the retry schedule).
- **Data:** `updated_at` and per-device sequence on blocks (BLK-001); merge markers from the sync layer.
- **API and events:** sync events from `packages/db/src/sync.ts`; emits `editor.saved` and `editor.sync-state`.
- **UI:** save indicator in the page header; conflict notice with a "view what changed" link when a merge replaced visible text.
- **Repo placement:** core merge hooks `packages/core/src/blocks/merge.ts` (new), db `packages/db/src/sync.ts` (existing), tests `packages/core/tests/blocks-merge.test.ts` (new).
- **Dependencies:** BLK-001, BLK-004, 12-history-sync sync entries, HIS-001.
- **Acceptance:**
  - [ ] Kill-and-reopen test: the last committed change survives an abrupt app kill.
  - [ ] Two simulated devices with interleaved edits converge to the same tree.
  - [ ] A replaced-text conflict surfaces a notice with both versions reachable.
- **Test plan:** unit merge tests with scripted device timelines; handler test for sync failure; manual with airplane mode.
- **Sources:** sync model files in repo (verified); conflict expectations from `gap2a-notion-airtable-recovery-conflict-offline.md` (comparison only).
- **Baseline:** [~] sync and backup exist (`packages/db/src/sync.ts`, `packages/db/src/backup.ts`); block-level merge does not.
- **Arabic and RTL:** no direction-specific behavior.

### BLK-106 Editor lifecycle states

- **Parent / sub-features:** BLK-030. Children: none.
- **What it does:** the editor renders one of six states at all times: loading, ready, read-only, error, offline and denied, and never a blank page.
- **Rules and edge cases:**
  1. Loading shows the page skeleton after 150 ms, not immediately, to avoid flash on fast loads (proposal).
  2. Error shows the last locally saved content in read-only mode with a retry, never an empty editor.
  3. Offline keeps full editing; the offline badge links to the sync status.
  4. Read-only (locked page, BLK-113 or a permission) still allows selection, copy, find and outline navigation.
  5. Denied (permission removed while open) swaps to a notice and purges the page content from memory after 30 seconds (proposal).
  6. A failed block parse renders an `unsupported` block placeholder with a "report" action and keeps the raw data (BLK-001 rule).
  7. State transitions are announced to screen readers (BLK-107).
- **Data:** none new.
- **API and events:** page load uses the page tree API of BLK-001; emits `editor.state` transitions.
- **UI:** skeleton, badges, notices listed per rule; all states have a design in the page designer area.
- **Repo placement:** web `apps/web/src/components/editor/EditorState.tsx` (new); tests `apps/web/tests/editor-states.test.tsx` (new).
- **Dependencies:** BLK-001, BLK-107, BLK-113, PRM entries.
- **Acceptance:**
  - [ ] Each of the six states has a rendered-state test.
  - [ ] The error state proves it renders the last saved content (test with a killed load).
  - [ ] Denied purge timing is tested with a fake timer.
- **Test plan:** UI state tests; manual network throttling walkthrough.
- **Sources:** original design (proposal); no research file covers editor state machines.
- **Baseline:** [ ] new.
- **Arabic and RTL:** all notices and badges are translated strings; skeleton layout mirrors in RTL.

### BLK-107 Editor accessibility contract

- **Parent / sub-features:** BLK-103. Children: BLK-106 state announcements.
- **What it does:** the editor is operable and understandable with a screen reader and keyboard alone, at WCAG 2.2 AA, matching the platform accessibility module.
- **Rules and edge cases:**
  1. The editor container is one `role="textbox"` per block with `aria-multiline` where the block holds paragraphs, so block-level navigation stays possible.
  2. Every block exposes an accessible name: type plus position ("Heading 2, 3 of 12") generated from `toPlainText` (BLK-003).
  3. Block actions (handle, menus) are buttons with names, never pointer-only targets.
  4. Selection changes, block moves, conversions and state transitions (BLK-106) send one polite announcement each; no double announcements.
  5. Focus order follows the visual order, including columns (BLK-060), which announce their column position.
  6. Drag and drop has a full keyboard alternative: cut and paste through the context menu (BLK-037) counts as the alternative.
  7. Contrast for selection, insertion line and placeholder text meets 4.5:1 in both themes (checked against `packages/core/src/a11y/wcag.ts`).
  8. Reduced motion turns off drag ghost animation and caret transitions (proposal).
- **Data:** none new.
- **API and events:** none.
- **UI:** announcements live region, focus outlines per theme.
- **Repo placement:** web `apps/web/src/components/editor/a11y.ts` (new), shared checks `packages/core/src/a11y/wcag.ts` (existing); tests `apps/web/tests/editor-a11y.test.tsx` (new).
- **Dependencies:** BLK-003, BLK-030, BLK-103, 16-mobile-native-accessibility entries.
- **Acceptance:**
  - [ ] Axe scan of the editor page reports zero violations in both themes.
  - [ ] Screen reader script (create, move, convert, delete) completes with expected announcements asserted.
  - [ ] Contrast checks pass as unit tests against the token table.
- **Test plan:** automated axe and announcement tests; manual pass with one screen reader per platform.
- **Sources:** repo accessibility module (verified); WCAG 2.2 criteria, general knowledge, no research file cited.
- **Baseline:** [~] `packages/core/src/a11y/wcag.ts` exists; the block editor does not.
- **Arabic and RTL:** accessible names are localized; announcements use the user's UI language; position numbers follow the numeral setting.

### BLK-108 Bidirectional text and per-block direction

- **Parent / sub-features:** BLK-020. Children: BLK-101 export direction, BLK-100 import direction.
- **What it does:** every block has a resolved direction (LTR or RTL) used for alignment, caret movement and export. The user can set it per block; by default it is derived from the text.
- **Rules and edge cases:**
  1. Default direction comes from the first strong directional character (Unicode bidi rule P2), not from the UI language.
  2. An empty block takes the direction of the page default, which follows the page language setting.
  3. A per-block override (auto, LTR, RTL) is stored in props and wins over derivation.
  4. Numbers and Latin runs inside RTL text render with the Unicode bidi algorithm; the editor never inserts invisible control characters into stored text.
  5. Selection across a direction boundary follows visual order for Shift+arrows and logical order for deletion, matching platform text areas (proposal).
  6. Markdown export writes no direction marks; import re-derives direction, so a hand-written Markdown file round-trips.
  7. Alignment follows direction: RTL blocks align right, including list markers, which sit on the right.
- **Data:** `props.direction` enum `auto | ltr | rtl` on text-holding blocks, default `auto`. No migration; new optional prop.
- **API and events:** none.
- **UI:** direction toggle in the block context menu; alignment and markers per rule 7.
- **Repo placement:** core `packages/core/src/blocks/bidi.ts` (new); tests `packages/core/tests/bidi.test.ts` (new) with a fixture set of Arabic, Hebrew, mixed and emoji-leading strings.
- **Dependencies:** BLK-001, BLK-005, BLK-009, BLK-103.
- **Acceptance:**
  - [ ] The fixture set resolves the expected direction for every string.
  - [ ] Override survives export and re-import (round-trip test).
  - [ ] No bidi control characters appear in stored text (lint test).
- **Test plan:** unit fixtures; visual test of an Arabic page and a mixed page; manual with Arabic keyboard.
- **Sources:** Obsidian Markdown flavor notes in `obsidian-inventory-11-editing-syntax.md` (for the no-marks export decision, comparison); Unicode bidi algorithm, general knowledge.
- **Baseline:** [~] Partly built. `packages/core/src/blocks/bidi.ts` resolves first-strong direction, per-line direction and runs, and `packages/core/tests/bidi.test.ts` and `clipboard-bidi-prefs.test.ts` cover them, including override and no stored direction controls. Not built: an export and re-import round-trip test of an override. Checked at commit 02520e00.
- **Arabic and RTL:** this is the core RTL behavior for the editor; Arabic text must never force its digits or punctuation into visual disorder.

### BLK-109 Spellcheck and proofing

- **Parent / sub-features:** BLK-110 (editor preferences). Children: none.
- **What it does:** the editor marks misspelled words using the platform spellchecker, per block language, with a user dictionary.
- **Rules and edge cases:**
  1. Spellcheck is off inside code blocks, inline code and URLs.
  2. The block language defaults to the page language; a per-block override is stored (proposal).
  3. User dictionary entries are per language and sync like settings; adding a word never changes document text.
  4. Arabic proofing ignores tatweel and optional diacritics when matching words (proposal).
  5. Suggestions come from the platform only; no network service is a dependency (rule 8 of the lane rules).
  6. Where the platform has no spellchecker (some Linux WebViews), the feature degrades to off and says so in settings.
- **Data:** `user_settings.proofing` JSON `{ enabled, languages[], dictionary: Record<lang, string[]> }` (proposal); no migration, settings JSON.
- **API and events:** none server-side.
- **UI:** wavy underline, context menu with suggestions and "add to dictionary", settings toggle per language.
- **Repo placement:** web `apps/web/src/components/editor/spellcheck.ts` (new), settings under `apps/web/src/lib/` (existing settings helpers, `unknown` exact file); tests `apps/web/tests/editor-spellcheck.test.ts` (new).
- **Dependencies:** BLK-108, 13-settings-i18n entries.
- **Acceptance:**
  - [ ] Code, inline code and URL exclusions tested.
  - [ ] Dictionary add and sync tested.
  - [ ] Degradation message appears when the platform API is absent (mock test).
- **Test plan:** unit with a mocked platform spellchecker; manual on macOS and one Linux WebView.
- **Sources:** original design (proposal); platform API limits marked `[unverified]` until measured per platform.
- **Baseline:** [ ] new.
- **Arabic and RTL:** Arabic spellcheck depends on platform support, which is `[unverified]`; the setting must say "depends on your device" in Arabic UI.

### BLK-110 Editor preferences

- **Parent / sub-features:** BLK (editor root). Children: BLK-109, BLK-111.
- **What it does:** one settings section holds every editing preference, with per-user scope and per-page overrides where stated.
- **Rules and edge cases:**
  1. Settings: default block width (narrow, wide, full), text size (small, default, large), font family (system, serif, mono), line spacing (compact, default, relaxed), spellcheck on/off, auto-format toggles per rule family (BLK-129), and vim mode (proposal).
  2. Width and font are per page; everything else is per user.
  3. Changing a per-user setting applies to open editors without reload.
  4. Unknown keys in the stored JSON are preserved on write, so a newer client does not strip them (same contract as BLK-005).
  5. A malformed settings blob falls back to defaults and logs one local warning; the editor still opens.
  6. Every setting has a documented default in this file: width narrow, size default, font system, spacing default, spellcheck on, all auto-format families on, vim mode off.
- **Data:** `user_settings.editor_prefs` JSON validated by `editorPrefsSchema` (proposal); page overrides in page props. No migration (new optional columns).
- **API and events:** settings routes under `apps/web/src/server/handlers/settings/` (`unknown` exact route, verify against existing handlers).
- **UI:** settings page section; page-level controls in the page header menu.
- **Repo placement:** core schema `packages/core/src/blocks/editor-prefs.ts` (new), web section in the settings page (`unknown` route, verify); tests `packages/core/tests/editor-prefs.test.ts` (new).
- **Dependencies:** BLK-005, 13-settings-i18n entries.
- **Acceptance:**
  - [ ] Each setting has a default, a validation and an apply-without-reload test.
  - [ ] Malformed blob fallback is tested.
  - [ ] Unknown-key preservation is tested.
- **Test plan:** unit schema tests; UI test for live apply; manual per platform.
- **Sources:** AppFlowy settings inventory `appflowy-inventory-11-settings.md` (idea only).
- **Baseline:** [~] Partly built. `packages/core/src/blocks/editor-prefs.ts` and `editor-prefs-rows.ts` hold defaults, a malformed-blob fallback, unknown-key preservation, enum validation and the page-over-user merge (`packages/core/tests/clipboard-bidi-prefs.test.ts`); `apps/web/src/components/pages/blocks/PageLayoutControls.tsx` reads them. Not built: an apply-without-reload test per setting. Checked at commit 02520e00.
- **Arabic and RTL:** setting labels are translated; width and font settings apply identically in RTL.

### BLK-111 Typewriter and focus scrolling

- **Parent / sub-features:** BLK-110. Children: none.
- **What it does:** optional modes keep the caret near the vertical middle of the viewport (typewriter) or dim all blocks except the current one and its children (focus).
- **Rules and edge cases:**
  1. Typewriter mode scrolls on caret move, never while the user scrolls with a pointer.
  2. Focus mode dims to 40 percent opacity and restores on caret move; dimming never applies to the block being edited or its ancestors (proposal).
  3. Both modes are off by default and independent.
  4. Reduced-motion users get instant scroll, not animated scroll.
  5. Focus mode is not announced as hidden content to screen readers; dimmed blocks stay in the accessibility tree (proposal).
- **Data:** booleans in `editor_prefs` (BLK-110).
- **API and events:** none.
- **UI:** toggles in settings and in the page header menu; dimming style per theme.
- **Repo placement:** web `apps/web/src/components/editor/scroll-modes.ts` (new); tests `apps/web/tests/editor-scroll-modes.test.ts` (new).
- **Dependencies:** BLK-107, BLK-110.
- **Acceptance:**
  - [ ] Scroll suppression during pointer scroll is tested.
  - [ ] Dim set computation (current block plus ancestors) is tested on a nested tree.
  - [ ] Accessibility tree keeps dimmed blocks (test with a DOM snapshot).
- **Test plan:** UI tests; manual long-page writing session.
- **Sources:** original design (proposal); no research file cited.
- **Baseline:** [ ] new.
- **Arabic and RTL:** no direction-specific behavior.

### BLK-112 Live-editing limits and graceful degradation

- **Parent / sub-features:** BLK-008 (page body size limits). Children: none.
- **What it does:** as a page grows, the editor trades expensive features for responsiveness in documented steps, and the user can see which step is active.
- **Rules and edge cases:**
  1. Step 1 (over 1,000 blocks, proposal): outline block and TOC update on save, not on every keystroke.
  2. Step 2 (over 3,000 blocks, proposal): find-in-page searches only loaded windows until the user chooses "search whole page".
  3. Step 3 (over 5,000 blocks, proposal): rendering windows to 200 blocks around the viewport; blocks outside render as measured spacers so scroll position stays stable.
  4. The active step is visible in a page info panel with one-line reasons.
  5. Degradation never drops or truncates content; it changes only refresh and rendering strategy.
  6. Limits are constants in one core module so tests can lower them (proposal).
- **Data:** limit constants in `packages/core/src/blocks/limits.ts` (new, proposal).
- **API and events:** emits `editor.degradation` with step and block count.
- **UI:** page info panel entries; "search whole page" action in find-in-page.
- **Repo placement:** core limits module, web windowing in `apps/web/src/components/editor/windowing.ts` (new); tests `packages/core/tests/limits.test.ts`, `apps/web/tests/editor-windowing.test.tsx` (new).
- **Dependencies:** BLK-008, BLK-038, BLK-070.
- **Acceptance:**
  - [ ] Each step triggers at its constant in a test with lowered limits.
  - [ ] Windowing keeps scroll offset stable across edits (UI test).
  - [ ] No content loss: save and reload at step 3 returns a deep-equal tree.
- **Test plan:** unit with lowered constants; UI windowing test; performance benchmark on a 5,000-block fixture page.
- **Sources:** Notion workspace block limits summary in `notion-inventory-02-blocks.md` sections 10 and 11 (verified as their limits; ours are proposals, not adopted).
- **Baseline:** [ ] new.
- **Arabic and RTL:** windowing measures block heights in both directions; spacer measurement is direction-neutral.

### BLK-113 Locked and read-only pages

- **Parent / sub-features:** BLK-106 (read-only state). Children: none.
- **What it does:** a page owner can lock a page against editing. Locked pages keep every reading feature and refuse every write path, including imports and API writes.
- **Rules and edge cases:**
  1. Lock is per page; locking a page locks its sub-page bodies, not their own lock settings.
  2. The lock refuses: typing, drag, paste, turn-into, Markdown import into the page, API content writes and automation writes. Each path has a test.
  3. Copy, export, find, outline and comments (if enabled, COL area) stay available.
  4. Unlock requires the same account that locked, or a workspace owner (PRM area decides the role rule; `[unverified]` until that lane lands).
  5. The lock state syncs; a device that comes online with offline edits to a now-locked page keeps those edits as a local copy and offers to paste them into a new page (proposal).
  6. The lock icon shows on the page header and in page lists.
- **Data:** `pages.locked_at`, `pages.locked_by` (nullable). Migration 041 (proposal; next free after 040 assignments are checked).
- **API and events:** lock and unlock routes under `apps/web/src/server/handlers/pages/` (`unknown` exact path, verify); events page.locked, page.unlocked.
- **UI:** lock icon and menu item; read-only editor state per BLK-106; offline-edit recovery dialog.
- **Repo placement:** db `packages/db/src/schema.ts` (pages table), core `packages/core/src/blocks/lock.ts` (new), web handlers and UI; tests `packages/core/tests/lock.test.ts`, `apps/web/tests/page-lock.test.ts` (new).
- **Dependencies:** BLK-001, BLK-105, BLK-106, PRM entries.
- **Acceptance:**
  - [ ] Every write path in rule 2 has a refusal test.
  - [ ] Offline-edit recovery flow is tested end to end.
  - [ ] Sub-page inheritance is tested.
- **Test plan:** unit refusal matrix; handler tests; manual two-device scenario.
- **Sources:** Notion database lock analogy in `notion-inventory-01-databases.md` (page lock not verified there; behavior is our proposal).
- **Baseline:** [~] Partly built. `packages/core/src/pages/page-lock.ts` reads the page own lock flag, allows reading, selecting, copying and printing on a locked page and blocks typing, deleting and moving (`packages/core/tests/designer-page-lock.test.ts`). Not built: refusal tests for import and API write paths, sub-page inheritance and the offline-edit recovery flow. Checked at commit 02520e00.
- **Arabic and RTL:** lock notices translated; no direction-specific behavior.

### BLK-114 Print and print stylesheet

- **Parent / sub-features:** BLK-009 (export contract). Children: none.
- **What it does:** printing a page produces a clean document: no app chrome, readable defaults, page breaks that respect block boundaries.
- **Rules and edge cases:**
  1. Print output contains the page title, the block tree and the print date in the footer; no navigation, buttons or edit affordances.
  2. Page breaks are avoided inside callouts, code blocks, table rows and images (CSS break-inside rules).
  3. Toggle blocks print expanded, with a marker that they were toggles.
  4. Columns print as columns down to 480 px equivalent width, then stack (proposal).
  5. Print uses the page direction per block (BLK-108) and embeds no fonts; it uses system print fonts.
  6. Backgrounds and theme colors are stripped; text prints in near-black on white.
- **Data:** none new.
- **API and events:** none.
- **UI:** print menu item opens the system print dialog; a print preview check is manual.
- **Repo placement:** web `apps/web/src/components/editor/print.css` (new) loaded only for print media; tests are visual.
- **Dependencies:** BLK-001, BLK-060, BLK-108.
- **Acceptance:**
  - [ ] Visual print test pages for each rule render as specified (PDF snapshot review).
  - [ ] No interactive elements in print output (DOM query test).
- **Test plan:** visual PDF snapshots reviewed per release; manual on Chrome and Safari print paths.
- **Sources:** original design (proposal); no research file cited.
- **Baseline:** [ ] new.
- **Arabic and RTL:** RTL pages print right-aligned with mirrored margins; mixed-direction documents follow BLK-108 per block.

### BLK-115 Editor performance budget

- **Parent / sub-features:** BLK-112. Children: none.
- **What it does:** the editor has a written performance budget measured in CI, so a regression in typing or render cost fails the build.
- **Rules and edge cases:**
  1. Budgets (proposal, reference laptop, 1,000-block page): keystroke to paint under 16 ms, page open to interactive under 500 ms, block insert under 30 ms, search open under 100 ms.
  2. Measurements run on a fixed fixture page in CI with a fixed seed; the harness is part of the repo.
  3. A budget breach fails the CI job with the measured number and the budget in the log.
  4. Budgets are reviewed when the fixture changes; the review note lands in this entry's history.
  5. Memory: a 5,000-block page stays under 300 MB heap in the harness (proposal).
- **Data:** budget constants in `packages/core/src/blocks/perf-budget.ts` (new, proposal).
- **API and events:** CI job emits metrics as build artifacts.
- **UI:** none.
- **Repo placement:** benchmark `packages/core/bench/editor.bench.ts` (new), CI job in `.github/workflows/` (`unknown` file name, follow existing workflow layout); tests via the bench itself.
- **Dependencies:** BLK-001, BLK-112.
- **Acceptance:**
  - [ ] The bench exists, runs in CI and fails on an injected 2x slowdown (proven once, then kept).
  - [ ] Budgets documented here and in the bench file match exactly (test reads both).
- **Test plan:** the bench is the test; one deliberate-breach run to prove it fails.
- **Sources:** original design (proposal); no research file cited.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the fixture page includes an Arabic section so shaping cost is measured too.
