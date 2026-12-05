# 02.09 Additional block types (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/notion-inventory-02-blocks.md` (type catalog, verified, used here to avoid collisions), `../research/appflowy-inventory-01-editor-blocks.md` (idea only). Types not in those catalogs are original ideas and say so.

New block types beyond the catalog in `04-block-types.md` (BLK-040 to BLK-083). Each entry defines registration data (BLK-003), settings, states, errors, validation, Markdown mapping (BLK-160 family) and Arabic behavior. Where a type touches another lane's area, the dependency is named and the handoff point marked.

### BLK-180 Audio recording block

- **Parent / sub-features:** BLK-052 (audio playback), BLK-145. Children: none.
- **What it does:** records audio in place and embeds the result as a playable block, for lectures, pronunciation practice and voice notes.
- **Rules and edge cases:**
  1. Settings: none beyond playback settings inherited from BLK-145; the recording side has `quality: 'standard' | 'high'` (default standard, proposal) mapped to codec bitrates in one constant table.
  2. Recording states: idle, requesting-permission, recording (timer and level meter), paused, processing, ready, denied (mic permission refused: instructions per platform and a retry), error (device lost mid-recording: keeps the partial take and offers save or discard, proposal).
  3. Permission is requested through the OS capability catalog (PRM lane, `packages/core/src/permissions/index.ts`, verified anchor); the block never calls the mic API before the permission flow resolves.
  4. Pause keeps one file; resume appends to the same take (proposal; no multi-take splicing in v1).
  5. A page with an in-progress recording warns on navigation; a backgrounded recording stops and saves as a partial take (proposal).
  6. The recorded file goes through the asset layer (BLK-056) like an upload; size limit applies with a pre-recording estimate shown (minutes remaining, proposal).
- **Data:** props `{ assetId, durationMs, quality }`, version 1.
- **API and events:** asset API (BLK-056); permission events from the catalog; no server transcoding (local capture only, lane rule 8).
- **UI:** record button, timer, level meter, state notices, playback per BLK-145.
- **Repo placement:** web `apps/web/src/components/editor/blocks/AudioRecordBlock.tsx` (new), capture shim in `apps/web/src/platform/` (new file, follow existing platform shims), tests `apps/web/tests/audio-record-block.test.tsx` (new) with a mocked MediaRecorder.
- **Dependencies:** BLK-003, BLK-052, BLK-056, BLK-145, PRM permission catalog.
- **Acceptance:**
  - [ ] Every state transition tested with the mocked recorder.
  - [ ] Denied-permission instructions tested per platform mock.
  - [ ] Partial-take save and discard tested.
- **Test plan:** UI tests with mocks; manual on Android, iOS and one desktop browser.
- **Sources:** original idea (no catalog entry in the cited research); MediaRecorder capability per platform `[unverified]` until measured.
- **Baseline:** [ ] new.
- **Arabic and RTL:** timer numerals follow LAN-006; controls localize; waveform is direction-neutral.

### BLK-181 Sketch block

- **Parent / sub-features:** BLK-050 (image). Children: none.
- **What it does:** a freehand drawing surface whose result stores as an image asset plus the stroke data for re-editing.
- **Rules and edge cases:**
  1. The existing ink surface is `apps/web/src/ui/InkPad.tsx` (verified anchor; PNG data URL today). This block wraps it and adds stroke persistence: strokes store as vector JSON so the sketch re-opens editable (proposal; the 18-reading-annotation-ink lane owns ink evolution, coordinate before changing InkPad).
  2. Settings: `canvasHeight` (small 200, medium 400, large 600 px; default medium), `background: 'transparent' | 'paper'` (default transparent).
  3. Tools: pen, highlighter, eraser, undo; colors from the design token palette; no custom colors in v1 (proposal).
  4. States: empty (blank canvas hint), editing, ready (rendered image with an edit action), error (corrupt stroke JSON: shows the last rendered PNG with a "strokes lost" notice, never a blank, proposal).
  5. Export renders the PNG into the assets bundle (BLK-168 rules) and the envelope carries the stroke JSON (BLK-160 rule 3).
  6. Stroke JSON caps at 1 MB per block; over the cap the block offers "flatten to image" which drops strokes after confirm (proposal).
- **Data:** props `{ assetId, strokes?, canvasHeight, background }`, version 1.
- **API and events:** asset API (BLK-056).
- **UI:** canvas toolbar, edit mode, rendered mode.
- **Repo placement:** web block wrapper `apps/web/src/components/editor/blocks/SketchBlock.tsx` (new), stroke model `packages/core/src/blocks/sketch.ts` (new), tests `packages/core/tests/sketch.test.ts` (new).
- **Dependencies:** BLK-003, BLK-050, BLK-056, BLK-160, BLK-168, InkPad (18 lane).
- **Acceptance:**
  - [ ] Stroke round-trip (draw, save, reopen, edit) tested.
  - [ ] Corrupt-stroke fallback tested.
  - [ ] Cap and flatten flow tested.
- **Test plan:** unit stroke model tests; UI tests with synthetic pointer events; visual tests.
- **Sources:** InkPad exists in repo (verified); block design is original.
- **Baseline:** [~] InkPad exists as a UI component; no block, no stroke persistence.
- **Arabic and RTL:** toolbar mirrors; canvas coordinates are direction-neutral.

### BLK-182 Button block

- **Parent / sub-features:** BLK-003. Children: DBS-190 (button property, database cousin).
- **What it does:** a page-level button that runs one action: open a URL, insert a template (BLK-183), or toggle a setting like focus mode (proposal set).
- **Rules and edge cases:**
  1. Settings: `label`, `style: 'primary' | 'ghost'` (default primary), `action` discriminated union `{ kind: 'open_url', url } | { kind: 'insert_template', templateId } | { kind: 'toggle_focus' }`.
  2. URL opens follow the safe-link rule (DBS-185 rule 3); javascript: and data: URLs refuse at set time (validated).
  3. States: ready, disabled (in locked pages and read-only contexts, BLK-113), error (template missing: shows "template deleted" and offers edit or remove, proposal).
  4. Clicks are never recorded as data; a button is chrome, not input (proposal; analytics-free by design).
  5. The block is excluded from print and strict Markdown export (BLK-114, BLK-178); default Markdown export writes the label as a link for open_url and drops other kinds with the drop notice.
- **Data:** props `{ label, style, action }`, version 1.
- **API and events:** none server-side.
- **UI:** button render, settings dialog.
- **Repo placement:** web `apps/web/src/components/editor/blocks/ButtonBlock.tsx` (new), core schema `packages/core/src/blocks/types/button.ts` (new), tests `apps/web/tests/button-block.test.tsx` (new).
- **Dependencies:** BLK-003, BLK-113, BLK-114, BLK-160, BLK-178, BLK-183, DBS-185.
- **Acceptance:**
  - [ ] URL validation refusals tested.
  - [ ] Disabled contexts tested.
  - [ ] Export behavior per kind tested.
- **Test plan:** UI tests.
- **Sources:** original idea; Notion button block exists in `notion-inventory-02-blocks.md` section 6.5 area (template button verified there; our action set is ours).
- **Baseline:** [ ] new.
- **Arabic and RTL:** labels `dir="auto"`; styles mirror.

### BLK-183 Template button block

- **Parent / sub-features:** BLK-182. Children: DBS-005 (database templates, cousin mechanism).
- **What it does:** one click inserts a stored block structure (a page template) below the button, for repeated scaffolds like meeting notes or lecture sheets.
- **Rules and edge cases:**
  1. Settings: `templateId` (a saved block template), `buttonLabel`, `insertPosition: 'below' | 'top' | 'bottom'` (default below).
  2. Templates are named block subtrees stored per workspace (new storage; new migration, number assigned at implementation).
  3. Insertion deep-copies the template with new block ids (BLK-002), so later edits never mutate the template.
  4. Inserting into a locked page is refused (BLK-113 rule 2 covers automation writes).
  5. A deleted template puts the block in the error state of BLK-182 rule 3.
  6. Placeholders in templates (`{{today}}`, `{{me}}`, proposal set) resolve at insertion time in the user's zone and locale.
- **Data:** template storage table (new migration, number assigned at implementation); props `{ templateId, buttonLabel, insertPosition }`.
- **API and events:** template CRUD routes under `apps/web/src/server/handlers/templates/` (new, `unknown` until handler layout verified); events template.inserted.
- **UI:** template picker, save-selection-as-template action in the block menu.
- **Repo placement:** core `packages/core/src/blocks/templates.ts` (new), db repo (new), web block and dialogs (new), tests `packages/core/tests/templates.test.ts` (new).
- **Dependencies:** BLK-001, BLK-002, BLK-003, BLK-113, BLK-182.
- **Acceptance:**
  - [ ] Deep-copy id uniqueness test.
  - [ ] Placeholder resolution tested with fixed clock and user.
  - [ ] Locked-page refusal tested.
- **Test plan:** unit; UI insertion test.
- **Sources:** template block in `notion-inventory-02-blocks.md` section 6.5 (verified); placeholder set proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** placeholders resolve with localized dates (CAL-003); template content keeps per-block direction.

### BLK-184 Live calculation block

- **Parent / sub-features:** BLK-003. Children: DBS-060 (formula language cousin; shares the evaluator where the syntax overlaps, proposal).
- **What it does:** a notepad where lines with arithmetic compute their results inline as you type, for budgets and quick math inside notes.
- **Rules and edge cases:**
  1. Each line is text; an expression after `=` at line end computes and shows the result right-aligned, stored nowhere (results are derived, proposal).
  2. Supported: numbers with the locale decimal separator, + - * / ^ %, parentheses, and line references by `name: expression` assignments (proposal; the grammar lives in one core parser with golden tests).
  3. Errors show inline as `#!` with a tooltip message; they never break neighboring lines.
  4. Currency and unit conversion are out of scope (no network rates, lane rule 8); the block computes plain numbers only and says so in its placeholder.
  5. The block exports as a code block with the computed results in comments (proposal) so strict Markdown keeps the math visible.
  6. Arabic-Indic digits in input parse per LAN-006; results display in the user's numerals.
- **Data:** source in block text; no other props.
- **API and events:** none.
- **UI:** text area with result gutter, error tooltips.
- **Repo placement:** core `packages/core/src/blocks/calc.ts` (new parser), web `apps/web/src/components/editor/blocks/CalcBlock.tsx` (new), tests `packages/core/tests/calc.test.ts` (new) with golden files.
- **Dependencies:** BLK-003, LAN-006.
- **Acceptance:**
  - [ ] Grammar golden tests, including assignment references and error lines.
  - [ ] Locale parsing fixtures (three notations, DBS-181 rule 6 shared).
  - [ ] Export form test.
- **Test plan:** unit golden tests; UI typing test.
- **Sources:** original idea (Soulver-style, no research file cited; no behavior claimed from any product).
- **Baseline:** [ ] new.
- **Arabic and RTL:** the result gutter sits on the left in LTR and right in RTL? No: the gutter follows reading direction, results align to the block's end side (proposal, pinned); Arabic-Indic input per rule 6.

### BLK-185 Countdown and date chip block

- **Parent / sub-features:** BLK-003. Children: BLK-025 (date mention, inline cousin).
- **What it does:** shows a live countdown or count-up to a fixed date and time, for exam dates and deadlines.
- **Rules and edge cases:**
  1. Settings: `target: ISO datetime`, `zoneMode: 'fixed' | 'device'` (default fixed with the zone stored, CAL-004), `style: 'days' | 'detailed' | 'progress'` (default detailed: days, hours, minutes), `doneText` (default "Done", localized).
  2. After the target passes, the block counts up with a "+" prefix unless `doneText` behavior `hide` is chosen (proposal).
  3. Updating cadence: per minute for days style, per second for detailed; updates pause when the page is hidden (proposal; no background timers).
  4. Export writes the target date and the static text "N days" at export time (snapshot, BLK-175 rule 1 pattern).
  5. The block links to the exam-prep area when the date belongs to an exam (10-learning or 19-study-planning lane owns the linkage; optional setting `examId`, `unknown` until that lane defines it).
- **Data:** props `{ target, zone, zoneMode, style, doneText, examId? }`, version 1.
- **API and events:** none server-side.
- **UI:** live counter, settings dialog, optional progress ring.
- **Repo placement:** web `apps/web/src/components/editor/blocks/CountdownBlock.tsx` (new), core formatting `packages/core/src/blocks/countdown.ts` (new), tests `packages/core/tests/countdown.test.ts` (new) with fixed clocks.
- **Dependencies:** BLK-003, BLK-025, CAL-004.
- **Acceptance:**
  - [ ] Fixed versus device zone display tested across a zone change.
  - [ ] Post-target count-up and hide modes tested.
  - [ ] Hidden-page pause tested with visibility mock.
- **Test plan:** unit formatting tests; UI test with fake timers.
- **Sources:** original idea; exam-date anchor from the repo's `examDates` table (`packages/db/src/schema.ts`, verified to exist per lane 20 brief) used only as a link target.
- **Baseline:** [ ] new.
- **Arabic and RTL:** numerals and units localize with Arabic plural forms (LAN rules); the counter layout mirrors.

### BLK-186 Progress bar block

- **Parent / sub-features:** BLK-003. Children: none.
- **What it does:** a manual or formula-driven progress bar for tracking anything on a page.
- **Rules and edge cases:**
  1. Settings: `mode: 'manual' | 'formula'` (default manual), `value` 0 to 100 for manual, `expression` for formula mode (uses the DBS-060 evaluator with page variables, proposal), `showLabel: bool` (default on), `color` from the palette.
  2. Manual mode edits by drag or number input; value clamps to 0 to 100 (validated).
  3. Formula mode errors display as the error chip (DBS-061) and the bar renders at 0 with the error visible (never a fake 100).
  4. Export writes a text line "Progress: 40%" (snapshot) with the envelope for fidelity.
  5. The bar meets contrast rules in both themes and has an accessible name with the value (BLK-107).
- **Data:** props `{ mode, value, expression?, showLabel, color }`, version 1.
- **API and events:** none.
- **UI:** bar with optional label, drag handle, settings.
- **Repo placement:** web `apps/web/src/components/editor/blocks/ProgressBlock.tsx` (new), tests `apps/web/tests/progress-block.test.tsx` (new).
- **Dependencies:** BLK-003, BLK-107, DBS-060, DBS-061.
- **Acceptance:**
  - [ ] Clamp validation tested.
  - [ ] Formula error display tested.
  - [ ] Accessibility name test.
- **Test plan:** UI tests; visual both themes.
- **Sources:** original idea.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the bar fills from the right in RTL (mirrored, as DBS-160); label localizes.

### BLK-187 Rating block

- **Parent / sub-features:** BLK-003. Children: none.
- **What it does:** a clickable star or emoji rating stored on the page, for rating books, lectures and materials inline.
- **Rules and edge cases:**
  1. Settings: `max: 3 | 5 | 10` (default 5), `icon: 'star' | 'heart' | 'circle'` (default star), `value` 0 to max (0 means unrated).
  2. Clicking the current value clears to 0 (toggle-off rule, proposal).
  3. Half ratings are not supported; keyboard arrows move by whole steps (proposal).
  4. Export writes "Rating: 4/5" text plus envelope.
  5. Accessible as a radio group with labels "1 of 5" and so on, localized (BLK-107).
- **Data:** props `{ max, icon, value }`, version 1.
- **API and events:** none.
- **UI:** icon row, hover preview (pointer only; keyboard commits directly).
- **Repo placement:** web `apps/web/src/components/editor/blocks/RatingBlock.tsx` (new), tests `apps/web/tests/rating-block.test.tsx` (new).
- **Dependencies:** BLK-003, BLK-107.
- **Acceptance:**
  - [ ] Toggle-off rule tested.
  - [ ] Keyboard step test.
  - [ ] Radio group accessibility test.
- **Test plan:** UI tests.
- **Sources:** original idea.
- **Baseline:** [ ] new.
- **Arabic and RTL:** icon order mirrors in RTL (lowest value rightmost); labels localize.

### BLK-188 Poll block

- **Parent / sub-features:** BLK-003. Children: 21-social-groups-tutoring lane (shared polls coordinate).
- **What it does:** a small poll inside a shared page; each voter picks one option and sees the tally.
- **Rules and edge cases:**
  1. Settings: `question`, `options` (2 to 6), `multiple: bool` (default off), `anonymous: bool` (default on), `closesAt?: ISO`.
  2. One vote per person per poll; changing the vote is allowed until close (proposal).
  3. Anonymous mode stores votes without identity in the tally view; the stored vote still carries the voter id to enforce one-vote, and the tally never joins them (proposal; privacy rule reviewed with the permissions lane `[unverified]`).
  4. After `closesAt` the poll shows final results and refuses votes with a "closed" notice.
  5. Offline votes queue and merge by voter id (last write wins, BLK-105 merge model).
  6. Export writes the question, options and the tally snapshot at export time.
- **Data:** props `{ question, options, multiple, anonymous, closesAt }`, votes table (new migration, number assigned at implementation).
- **API and events:** vote route under page handlers (`unknown`); events poll.voted, poll.closed.
- **UI:** option list, tally bars, closed banner.
- **Repo placement:** web `apps/web/src/components/editor/blocks/PollBlock.tsx` (new), core tally `packages/core/src/blocks/poll.ts` (new), tests `packages/core/tests/poll.test.ts` (new).
- **Dependencies:** BLK-003, BLK-105, PRM entries, 21 lane (shared polls).
- **Acceptance:**
  - [ ] One-vote enforcement and change-vote tested.
  - [ ] Anonymity separation tested (tally query cannot return voter ids).
  - [ ] Closed refusal tested.
- **Test plan:** unit; handler test with two voters.
- **Sources:** original idea.
- **Baseline:** [ ] new.
- **Arabic and RTL:** tally bars fill from the right in RTL; options `dir="auto"`.

### BLK-189 Definition list block

- **Parent / sub-features:** BLK-003. Children: none.
- **What it does:** term and definition pairs with hanging layout, for vocabulary and glossary pages.
- **Rules and edge cases:**
  1. Structure: the block holds term-definition children; Enter after a definition starts a new term; Tab on a term turns it into the previous term's definition (keyboard rules join the BLK-103 table).
  2. Export uses the PHP-Markdown-Extra style `Term` newline `: definition` (proposal; documented as an extension, since CommonMark lacks it); import parses that form back.
  3. Strict export (BLK-178) flattens to `Term - definition` paragraphs (proposal).
  4. Terms participate in page search and can be link targets (KNW lane owns backlinks; the block exposes term anchors, proposal).
- **Data:** props none; structure as children with `role: term | definition` markers (proposal).
- **API and events:** none.
- **UI:** hanging indent layout, term styling.
- **Repo placement:** web `apps/web/src/components/editor/blocks/DefinitionListBlock.tsx` (new), core mapping hooks (new), tests `packages/core/tests/markdown/definition-list.md` (fixture, new).
- **Dependencies:** BLK-003, BLK-103, BLK-160, BLK-178, KNW entries.
- **Acceptance:**
  - [ ] Keyboard transform rules tested.
  - [ ] Extension export and import round-trip.
  - [ ] Strict flatten test.
- **Test plan:** unit fixtures; UI keyboard test.
- **Sources:** original idea; Markdown extension syntax general knowledge, documented as extension.
- **Baseline:** [ ] new.
- **Arabic and RTL:** hanging indent flips side in RTL; term anchors are direction-neutral.

### BLK-190 Steps block

- **Parent / sub-features:** BLK-003. Children: none.
- **What it does:** a numbered procedure with optional per-step checkboxes, for lab protocols and recipes; progress can persist per user.
- **Rules and edge cases:**
  1. Structure: ordered step children; numbers compute from position (BLK-131 numbering).
  2. Settings: `checkable: bool` (default off); when on, each step carries a per-user check state (local, per user, never shared, proposal).
  3. Reset action clears the user's checks with a confirm.
  4. A "copy as checklist" action copies the steps as to-do blocks (BLK-041) for personal tracking (proposal).
  5. Export: numbered list; check state never exports (it is per-user).
- **Data:** props `{ checkable }`; check state in local view state storage (DBS-002 sub-feature 4 pattern).
- **API and events:** none server-side.
- **UI:** numbered steps, per-step checkbox, progress count ("2 of 6"), reset action.
- **Repo placement:** web `apps/web/src/components/editor/blocks/StepsBlock.tsx` (new), tests `apps/web/tests/steps-block.test.tsx` (new).
- **Dependencies:** BLK-003, BLK-041, BLK-131.
- **Acceptance:**
  - [ ] Per-user check isolation tested.
  - [ ] Reset with confirm tested.
  - [ ] Copy-as-checklist output tested.
- **Test plan:** UI tests.
- **Sources:** original idea.
- **Baseline:** [ ] new.
- **Arabic and RTL:** step numbers follow LAN-006; checkboxes mirror.

### BLK-191 Verse block

- **Parent / sub-features:** BLK-040. Children: none.
- **What it does:** a text block that preserves line breaks and spacing exactly, for poetry, lyrics and quoted verse.
- **Rules and edge cases:**
  1. Enter inserts a line break inside the block (not a new block); Shift+Enter also inserts a line break (both do the same here, pinned difference from paragraphs, BLK-031 table entry).
  2. Leading spaces are preserved and render (white-space: pre-wrap); auto-format rules are limited inside (BLK-120 rule: only inline-marks fire, proposal).
  3. Export preserves the text with hard breaks (BLK-161 rule 1 applies per line).
  4. Typographic styling (larger line height, serif option) comes from the theme, not from per-block settings (proposal; page designer lane owns theme).
- **Data:** text in block content; no props.
- **API and events:** none.
- **UI:** distinct styling per theme.
- **Repo placement:** web `apps/web/src/components/editor/blocks/VerseBlock.tsx` (new), tests in `packages/core/tests/autoformat.test.ts` (limited-rules fixture).
- **Dependencies:** BLK-003, BLK-031, BLK-040, BLK-120, BLK-161.
- **Acceptance:**
  - [ ] Line break behavior tested (Enter and Shift+Enter).
  - [ ] Whitespace preservation round-trip through Markdown.
  - [ ] Limited auto-format set tested.
- **Test plan:** unit; visual.
- **Sources:** original idea; verse-style blocks exist in editors generally, no behavior claimed from research.
- **Baseline:** [ ] new.
- **Arabic and RTL:** verse blocks are the natural home for Arabic poetry: line breaks and takhallus spacing preserved exactly, direction per BLK-108, and centered alignment follows the theme.
