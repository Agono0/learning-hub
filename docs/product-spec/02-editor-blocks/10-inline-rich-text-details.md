# 02.10 Inline rich text details (full template entries)

**Status:** reachable - `apps/web/src/lib/search-kinds.ts` exists and the import graph reaches it; `packages/core/tests/blocks-footnotes.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/obsidian-inventory-11-editing-syntax.md` (inline syntax, verified), `../research/notion-inventory-02-blocks.md` (rich text structure and mentions, sections 5 and 7, verified).

These entries deepen BLK-020 to BLK-029 with combination rules, editor flows, states and validations for inline content. The run model is BLK-020; the auto-format triggers are BLK-126 to BLK-128; this file owns editing behavior after the text exists.

### BLK-200 Mark combination and normalization rules

- **Parent / sub-features:** BLK-021. Children: none.
- **What it does:** defines how marks combine, nest and normalize, so the document never holds redundant or ambiguous run structures.
- **Rules and edge cases:**
  1. Marks on a run are a set: bold, italic, underline, strikethrough, code, color, highlight, link. Any combination is allowed except code with any other mark (code is exclusive, proposal; code-styled text does not also bold).
  2. Applying a mark to a selection that partially has it extends it to the whole selection (toggle-up rule); applying to a fully marked selection removes it (toggle-down). There is no third state (proposal).
  3. Adjacent runs with identical mark sets merge on every write (normalization); a conformance test asserts no two adjacent identical runs exist after any edit.
  4. Color and highlight are exclusive within their family: setting a text color replaces the previous one.
  5. Marks survive block conversion (paragraph to heading keeps them); marks are dropped only where the target type forbids them (code block content is plain, BLK-045).
  6. Export order for nested Markdown markers is fixed: code innermost, then strikethrough, then bold-italic combined as `***`, links outermost (proposal; pinned so round-trips are byte-stable, BLK-160 rule 1).
- **Data:** run model per BLK-020; no new fields.
- **API and events:** none.
- **UI:** toolbar states reflect the selection's common marks (fully marked shown active, partial shown indeterminate where the platform allows).
- **Repo placement:** core `packages/core/src/blocks/marks.ts` (new), tests `packages/core/tests/marks.test.ts` (new) with the conformance assertion.
- **Dependencies:** BLK-020, BLK-021, BLK-022, BLK-036, BLK-160.
- **Acceptance:**
  - [ ] Toggle-up and toggle-down tested per mark.
  - [ ] Adjacent-merge conformance test.
  - [ ] Export nesting order fixture test.
  - [ ] Code exclusivity tested.
- **Test plan:** unit; conformance.
- **Sources:** emphasis syntax per `obsidian-inventory-11-editing-syntax.md` section 3 (verified); combination rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** marks are direction-neutral; bold synthesis for Arabic fonts falls back to the platform's synthetic bold when the font family lacks a bold cut (visual note, proposal).

### BLK-201 Link editor

- **Parent / sub-features:** BLK-023. Children: BLK-128 auto-linking.
- **What it does:** creating, editing and removing links on text, with link preview and safety checks.
- **Rules and edge cases:**
  1. Create: select text, paste a URL (BLK-128 rule 1) or use the toolbar action; the dialog accepts a URL, a page search, or a heading anchor within the page (`#heading`, proposal).
  2. Validation: http(s), mailto, tel and the internal `lh://` scheme (BLK-175 rule 4) are accepted; javascript: and data: refuse with a reason (same rule as BLK-182 rule 2).
  3. Edit: clicking a link shows the hover card (title, URL, edit, unlink, open); keyboard focus on the link shows the same card (BLK-107).
  4. Unlink removes the mark and keeps the text.
  5. Open follows the safe-link rule (DBS-185 rule 3); internal `lh://` links navigate in-app.
  6. A link whose target page moved or was renamed keeps working (id-based, BLK-002); a deleted target shows "page deleted" on the hover card with restore-from-trash if available (BLK-007, proposal).
- **Data:** link mark `{ url }` on runs (BLK-020); internal links store `lh://page/<id>` or `lh://block/<id>`.
- **API and events:** page search reuses the search kinds (`apps/web/src/lib/search-kinds.ts`, verified anchor from lane 04 brief; confirm reuse at implementation).
- **UI:** link dialog, hover card, deleted-target notice.
- **Repo placement:** web `apps/web/src/components/editor/LinkEditor.tsx` (new), core validation `packages/core/src/blocks/links.ts` (new), tests `packages/core/tests/links.test.ts` (new).
- **Dependencies:** BLK-002, BLK-007, BLK-020, BLK-023, BLK-107, BLK-128, DBS-185.
- **Acceptance:**
  - [ ] Scheme validation matrix tested.
  - [ ] Rename-stability and deleted-target paths tested.
  - [ ] Hover card keyboard path tested.
- **Test plan:** unit; UI tests.
- **Sources:** link and mention structures per `notion-inventory-02-blocks.md` section 7 (verified); safety rules proposal.
- **Baseline:** [~] Partly built. `packages/core/src/blocks/links.ts` validates addresses, refuses unsafe schemes and keeps the pasted address (`packages/core/tests/blocks-links.test.ts`). Not built: a link editor component, hover card and deleted-target path. Checked at commit 02520e00.
- **Arabic and RTL:** the hover card mirrors; URLs render LTR inside RTL text (BLK-117 rule).

### BLK-202 Page mention picker

- **Parent / sub-features:** BLK-024. Children: none.
- **What it does:** typing `[[` or `@` opens a picker to mention a page; the mention renders as a live chip with the page's icon and title.
- **Rules and edge cases:**
  1. Both `[[` and `@` open the same picker (proposal; one mental model), filtered to pages. The trigger text is consumed on selection.
  2. Search matches titles with the database text matching rules (DBS-100 folding; DBS-125 loose mode off by default), ranked: exact prefix, then substring, then recent pages (proposal).
  3. "Create page" from the picker creates the page as a sub-page of the current one and links it (proposal); the new page title is the search text.
  4. The chip title updates live on rename; the chip on a deleted page shows "deleted page" with restore (BLK-201 rule 6 pattern).
  5. The picker closes on Escape without changes and restores the trigger text (proposal).
  6. Mentions in a page's title property are not supported (titles are plain, DBS-180 rule 4); the picker never opens there.
- **Data:** mention run `{ type: 'page', pageId }` (BLK-020).
- **API and events:** search via the workspace search (04 lane, coordinate on the search API); events none.
- **UI:** picker popover, chip rendering, deleted state.
- **Repo placement:** web `apps/web/src/components/editor/MentionPicker.tsx` (new), core mention model in `packages/core/src/blocks/mentions.ts` (new), tests `apps/web/tests/mention-picker.test.tsx` (new).
- **Dependencies:** BLK-002, BLK-020, BLK-024, DBS-100, 04-lane search.
- **Acceptance:**
  - [ ] Trigger variants and consumption tested.
  - [ ] Ranking order tested with fixtures.
  - [ ] Create-page path tested.
  - [ ] No-picker-in-title tested.
- **Test plan:** UI tests.
- **Sources:** page links and mentions per `notion-inventory-02-blocks.md` section 7.1 (verified); Logseq `[[` triggers per `logseq-inventory-01-outliner-block-references.md` section 2.2 (idea only).
- **Baseline:** [ ] new.
- **Arabic and RTL:** the picker mirrors; Arabic titles match per DBS-100; chips `dir="auto"`.

### BLK-203 Block mention and reference picker

- **Parent / sub-features:** BLK-024. Children: BLK-061 (synced block cousin), BLK-152.
- **What it does:** referencing a specific block elsewhere: an inline chip that jumps, or an embedded live copy (transclusion) where allowed.
- **Rules and edge cases:**
  1. Trigger `((` opens the block picker: search over block plain text (`toPlainText`, BLK-003) across pages, ranked by recency of edit (proposal).
  2. Two insert choices: reference chip (jumps to the block, BLK-002.3 permalink) or embed (a synced-block instance of that block, BLK-152 rules apply, including the no-nesting rule).
  3. The chip label is the block's first 40 characters at insert time and updates live (proposal).
  4. Referencing a block in a page the user cannot read is refused at insert with a permission notice (PRM lane; the picker filters unreadable pages out of results, proposal).
  5. A deleted target shows the deleted state (BLK-201 rule 6 pattern).
- **Data:** mention run `{ type: 'block', blockId, mode: 'ref' | 'embed' }`.
- **API and events:** block search endpoint (proposal addition to the search surface, 04 lane coordinate).
- **UI:** picker, chip, embed rendering per BLK-152.
- **Repo placement:** as BLK-202; tests in the same suite.
- **Dependencies:** BLK-002, BLK-003, BLK-024, BLK-061, BLK-152, PRM entries.
- **Acceptance:**
  - [ ] Ref versus embed insert tested.
  - [ ] Permission filtering tested.
  - [ ] Live label update tested.
- **Test plan:** UI tests.
- **Sources:** block references per `logseq-inventory-01-outliner-block-references.md` section 2.3 (idea only) and Obsidian `^id` per its research (idea only); design ours.
- **Baseline:** [ ] new.
- **Arabic and RTL:** search matches Arabic block text per DBS-100; chips `dir="auto"`.

### BLK-204 Date mention editing

- **Parent / sub-features:** BLK-025. Children: RMD-010.
- **What it does:** an inline date chip with optional reminder; editing flows and states.
- **Rules and edge cases:**
  1. The chip shows the date in the reader's locale and zone (CAL-004); the stored value is an ISO instant or day.
  2. Editing opens the date picker (DBS-224 component reused); changing the date moves its reminder by the same offset (RMD-010 rule 4).
  3. A date mention in the past renders with a subtle "past" style; the text is unchanged (proposal).
  4. Removing the chip's reminder is a chip action, not text editing; deleting the chip text deletes the reminder with a confirm (proposal).
  5. Export writes the ISO date as plain text plus the envelope for the reminder link (BLK-160).
- **Data:** mention run `{ type: 'date', value, reminderId? }`.
- **API and events:** reminder events per RMD-010.
- **UI:** chip, picker popover, past style.
- **Repo placement:** as BLK-202; tests in the same suite.
- **Dependencies:** BLK-020, BLK-025, CAL-004, DBS-224, RMD-010.
- **Acceptance:**
  - [ ] Reminder offset move tested.
  - [ ] Chip-delete confirm tested.
  - [ ] Locale-zone rendering tested with fixed clock and two zones.
- **Test plan:** UI tests.
- **Sources:** date mentions per `notion-inventory-02-blocks.md` section 5.2 (verified to exist); reminder coupling per RMD-010, proposal details.
- **Baseline:** [ ] new.
- **Arabic and RTL:** chip text localizes with Hijri display when enabled (CAL-003); direction `auto`.

### BLK-205 Person mention editing

- **Parent / sub-features:** BLK-026. Children: BLK-202 (shared picker).
- **What it does:** an inline person chip; mentioning can notify, per workspace settings.
- **Rules and edge cases:**
  1. The picker lists members (DBS-186 rules); guests are mentionable, and a guest mention queues its notification for when the guest upgrades (proposal, coordinate PRM).
  2. Notification on mention is per-workspace setting, default on, delivered per NTF-001's gate (no bypass, NTF-005 `[unverified]`).
  3. The chip shows the live display name and avatar; former members show the snapshot name with the muted style (DBS-118 rule 3).
  4. Clicking the chip opens the person card (profile summary surface, 04 or PRM lane owns it, `unknown`).
  5. Export writes "@Name" as plain text plus the envelope (BLK-160).
- **Data:** mention run `{ type: 'person', personId }`.
- **API and events:** mention notification events to NTF (coordinate event names).
- **UI:** chip, person card hook.
- **Repo placement:** as BLK-202; tests in the same suite.
- **Dependencies:** BLK-020, BLK-026, DBS-186, NTF entries, PRM entries.
- **Acceptance:**
  - [ ] Notification gating through NTF-001 tested (quiet hours suppress).
  - [ ] Former member rendering tested.
  - [ ] Guest queue path tested with mocks.
- **Test plan:** UI tests; NTF integration test.
- **Sources:** mentions per `notion-inventory-02-blocks.md` section 7 (verified); notification rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** chip names `dir="auto"`; notification text localizes.

### BLK-206 Inline equation editing

- **Parent / sub-features:** BLK-027. Children: BLK-127, BLK-150.
- **What it does:** editing an inline equation in a small overlay with live preview.
- **Rules and edge cases:**
  1. Clicking or entering the equation opens the overlay with source and live preview; Enter commits, Escape cancels (BLK-103 table entries).
  2. Parse errors show in the overlay with position (BLK-150 rule 2) and never blank the existing render while editing (proposal).
  3. The overlay offers the symbol palette for common TeX commands (proposal; palette content is data with its own test).
  4. An equation deleted to empty removes the run entirely (no empty equation runs exist, normalization rule with BLK-200 rule 3).
- **Data:** run `{ type: 'equation', source }`.
- **API and events:** none.
- **UI:** overlay editor, palette, error display.
- **Repo placement:** web `apps/web/src/components/editor/InlineEquation.tsx` (new), tests `apps/web/tests/inline-equation.test.tsx` (new).
- **Dependencies:** BLK-020, BLK-027, BLK-127, BLK-150.
- **Acceptance:**
  - [ ] Commit and cancel paths tested.
  - [ ] Error-keeps-render tested.
  - [ ] Empty-removal normalization tested.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the overlay is an LTR island (DBS-189 rule for expressions applies here too).

### BLK-207 Footnote editing flow

- **Parent / sub-features:** BLK-029, BLK-072. Children: none.
- **What it does:** inserting and editing footnotes: an inline anchor and a definitions block kept in sync.
- **Rules and edge cases:**
  1. Insert creates the anchor at the caret and a definition entry in the page's footnote definitions block (BLK-072), creating that block if missing (proposal).
  2. Anchors auto-number in reading order; deleting an anchor renumbers immediately and removes its definition after confirm if it had text (proposal).
  3. Editing a definition happens in the definitions block or through the anchor's popover; both edit the same text (single source).
  4. Clicking an anchor scrolls to the definition and back (bidirectional jump, BLK-002.3 highlight).
  5. Export uses the `[^id]` and `[^id]: text` Markdown forms; import parses them back (BLK-160; syntax per Obsidian flavor, verified in the research).
  6. Moving a block containing anchors to another page moves its definitions with it (proposal).
- **Data:** anchor run `{ type: 'footnote', noteId }`; definitions in the definitions block (BLK-072 structure).
- **API and events:** none.
- **UI:** anchor superscripts, definitions block, popover editor.
- **Repo placement:** core `packages/core/src/blocks/footnotes.ts` (new), web popover (new), tests `packages/core/tests/footnotes.test.ts` (new) plus Markdown fixtures.
- **Dependencies:** BLK-002, BLK-020, BLK-029, BLK-072, BLK-160.
- **Acceptance:**
  - [ ] Insert, renumber, delete-with-confirm tested.
  - [ ] Markdown round-trip fixtures.
  - [ ] Cross-page move tested.
- **Test plan:** unit; UI tests.
- **Sources:** footnote syntax per `obsidian-inventory-11-editing-syntax.md` section 4 (verified); flow proposal.
- **Baseline:** [~] Partly built. `packages/core/src/blocks/footnotes.ts` parses definitions, finds references, numbers by first reference and reports undefined labels (`packages/core/tests/blocks-footnotes.test.ts`, `footnotes.test.ts`). Insert, delete-with-confirm and cross-page move are not shown in this module. Checked at commit 02520e00.
- **Arabic and RTL:** superscript numbers follow LAN-006 in display; the `[^id]` markers are ASCII.

### BLK-208 Comment anchor mechanics

- **Parent / sub-features:** BLK-029. Children: 09-collab-sync-ai lane (comments themselves).
- **What it does:** the editor side of inline comments: anchoring a comment thread to a text range or a block, and what happens when the text changes.
- **Rules and edge cases:**
  1. An anchor stores the block id plus start and end offsets in logical text order (BLK-108: offsets are logical, never visual).
  2. Text edits shift anchors; an anchor whose range is fully deleted becomes an orphan shown at the block's end with an "orphaned comment" marker, never silently dropped (proposal).
  3. Block conversion keeps anchors when the target type holds text (BLK-200 rule 5 pattern); conversion to a non-text type orphans the anchor.
  4. Resolved threads keep their anchors but render collapsed; reopening restores the highlight (proposal).
  5. Export omits comment anchors entirely (comments are not content, proposal; the collab lane owns comment export if any).
- **Data:** anchor records in the comments storage (09 lane owns the table; this entry pins the offset semantics only).
- **API and events:** comment events per the 09 lane.
- **UI:** highlight, orphan marker, collapsed resolved state.
- **Repo placement:** core anchor math `packages/core/src/blocks/comment-anchors.ts` (new), tests `packages/core/tests/comment-anchors.test.ts` (new).
- **Dependencies:** BLK-020, BLK-029, BLK-108, 09-lane comment entries.
- **Acceptance:**
  - [ ] Offset shift math tested with inserts and deletes.
  - [ ] Orphan rules tested (delete-all, convert-away).
  - [ ] Export omission tested.
- **Test plan:** unit offset math; UI highlight tests.
- **Sources:** proposal; comment anchors exist as a concept in `notion-inventory-02-blocks.md` (not detailed there; ours is original).
- **Baseline:** [ ] new.
- **Arabic and RTL:** logical-offset rule is the Arabic-correctness core here; a fixture with diacritics asserts offsets land on the right characters.

### BLK-209 Color and highlight picker

- **Parent / sub-features:** BLK-022. Children: BLK-142 (callout palette shared).
- **What it does:** text color and background highlight pickers with a fixed accessible palette.
- **Rules and edge cases:**
  1. The palette is 10 text colors and 10 highlight tints from design tokens (`packages/core/src/design-tokens.ts`, verified anchor), the same set as callouts (BLK-142 rule 6) for coherence (proposal).
  2. Every combination of text color on highlight tint is not guaranteed to pass contrast; the picker marks combinations that fail 4.5:1 with a warning dot instead of forbidding them (proposal; user choice with information).
  3. "Default" entries remove the color or highlight mark.
  4. The picker shows the last used color first within the session (proposal).
  5. Export maps colors to the envelope (Markdown has no color); strict export drops colors with the drop count (BLK-178).
- **Data:** marks `color` and `highlight` with palette keys (not raw hex), so theme changes re-tint existing text (proposal, pinned).
- **API and events:** none.
- **UI:** picker popover, contrast warnings, last-used slot.
- **Repo placement:** web `apps/web/src/components/editor/ColorPicker.tsx` (new), core palette keys in `packages/core/src/blocks/colors.ts` (new), tests `packages/core/tests/colors.test.ts` (new) with the contrast matrix.
- **Dependencies:** BLK-020, BLK-022, BLK-142, BLK-178, design tokens.
- **Acceptance:**
  - [ ] Palette-key storage and theme re-tint test.
  - [ ] Contrast warning matrix test.
  - [ ] Default-removes-mark test.
- **Test plan:** unit; visual.
- **Sources:** colors exist in similar editors per `notion-inventory-02-blocks.md` section 5 (verified as concept); palette-key decision proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** color names localize; swatches are direction-neutral.

### BLK-210 Inline code rules

- **Parent / sub-features:** BLK-021. Children: BLK-126.
- **What it does:** inline code spans with their exclusivity and editing rules.
- **Rules and edge cases:**
  1. Code is exclusive with other marks (BLK-200 rule 1); applying code to a selection clears other marks; applying another mark to code removes code (proposal toggle behavior).
  2. Auto-format, smart punctuation, linkify and spellcheck never apply inside code spans (BLK-109 rule 1, BLK-120 rule 3, BLK-128 rule 5; pinned here as the complete list).
  3. A code span can hold any characters except the backtick sequence that would close it; typing a backtick inside extends the delimiter on export per CommonMark (BLK-164 rule 1 analogue for inline, proposal).
  4. Code spans never break across blocks (BLK-126 rule 6).
  5. The code font is the mono font from the editor preferences (BLK-110), applied to the span only.
- **Data:** mark `code` on runs.
- **API and events:** none.
- **UI:** mono styling, subtle background.
- **Repo placement:** core in `packages/core/src/blocks/marks.ts` (new), tests there.
- **Dependencies:** BLK-020, BLK-021, BLK-110, BLK-126, BLK-200.
- **Acceptance:**
  - [ ] Exclusivity both directions tested.
  - [ ] No-processing list asserted by fixtures (autocorrect, linkify, spellcheck off inside).
- **Test plan:** unit fixtures.
- **Sources:** inline code syntax per `obsidian-inventory-11-editing-syntax.md` section 3 (verified); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** code spans render LTR (same rule as BLK-124); Arabic text inside a code span keeps logical order.

### BLK-211 Selection toolbar details

- **Parent / sub-features:** BLK-036. Children: none.
- **What it does:** the floating toolbar over a text selection; which actions appear depends on the selection and context.
- **Rules and edge cases:**
  1. Action sets by context: text selection (marks, link, color, comment, turn-into), block selection (turn-into, duplicate, delete, move), mixed (common denominator: turn-into, delete, copy). The full matrix is data with a conformance test (proposal).
  2. The toolbar appears after a 150 ms selection-settle delay and hides on scroll or Escape (proposal).
  3. It never covers the selection: it flips above or below as needed, and on touch it docks to the bottom bar instead of floating (proposal).
  4. Every action has a keyboard equivalent in the BLK-103 table; the toolbar is a shortcut surface, never the only path (BLK-107 rule).
  5. The comment action appears only when comments are enabled for the page (09 lane setting, `unknown` until that lane lands).
- **Data:** action matrix as data in core.
- **API and events:** none.
- **UI:** floating toolbar, docked variant, overflow menu for narrow screens.
- **Repo placement:** web `apps/web/src/components/editor/SelectionToolbar.tsx` (new), core matrix `packages/core/src/blocks/toolbar-matrix.ts` (new), tests `packages/core/tests/toolbar-matrix.test.ts`, `apps/web/tests/selection-toolbar.test.tsx` (new).
- **Dependencies:** BLK-036, BLK-103, BLK-107, BLK-200, 09-lane comments.
- **Acceptance:**
  - [ ] Matrix conformance test over selection kinds.
  - [ ] Flip and docking behavior tested (visual).
  - [ ] Keyboard-equivalence completeness test against the BLK-103 table.
- **Test plan:** unit and visual tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the toolbar mirrors; action labels localize.

### BLK-117 Bidirectional text and embedded LTR runs

- **Parent / sub-features:** BLK-020, BLK-108 (owns block-level direction resolution, pinned). Children: BLK-302 to BLK-305 (RTL family), BLK-128 (linkify cousin).
- **What it does:** run-level bidi detail inside a paragraph: Arabic or Hebrew text containing URLs, code, numbers and Latin words. Block-level direction is BLK-108's; this entry owns what happens at run boundaries.
- **Rules and edge cases:**
  1. Paragraph direction resolution is BLK-108's (pinned: first strong character, per-block override, no invisible control characters in stored text); this entry owns runs INSIDE the paragraph.
  2. URLs, email addresses, inline code and Latin-letter sequences render as LTR runs inside RTL text, per the Unicode Bidirectional Algorithm (proposal; the implementation uses the platform's bidi support, never a hand-rolled reordering).
  3. Neutral characters at direction boundaries (punctuation, spaces, digits) attach per the Unicode rules; a fixture set pins the visible cases: trailing period after a URL in Arabic text, parentheses around Latin words, numbers with units (proposal fixtures).
  4. Cursor movement across a boundary is visual, not logical: arrow keys move through the rendered order, Home and End go to the visual line edges (BLK-303's family, pinned).
  5. Selection across a boundary may be visually discontiguous; the model selection stays a contiguous range (proposal; pinned because copy must yield the logical order).
  6. Linkify (BLK-128) never splits an Arabic word and never flips a URL's run direction (proposal; the 02/06 citation rule).
- **Data:** none.
- **API and events:** none.
- **UI:** none beyond rendering and caret behavior.
- **Repo placement:** web rendering and caret layers (new), fixtures `packages/core/tests/bidi/` (new).
- **Dependencies:** BLK-020, BLK-030, BLK-108, BLK-128, BLK-302, BLK-303.
- **Acceptance:**
  - [ ] The boundary fixture set passes (rendered order expectations).
  - [ ] Visual caret movement test across a URL inside Arabic text.
  - [ ] Copy across a boundary yields logical order.
- **Test plan:** fixture-based unit tests; caret integration tests.
- **Sources:** bidi behavior per `obsidian-inventory-11-editing-syntax.md` (editing conventions, ideas); Unicode rules are the standard; fixtures proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** this entry IS the Arabic core behavior; fixtures carry Arabic, Hebrew and mixed text.
