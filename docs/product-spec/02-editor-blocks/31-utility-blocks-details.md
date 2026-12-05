# 02.31 Utility blocks details (full template entries)

**Status:** reachable - `packages/core/src/design-tokens.ts` exists and the import graph reaches it; `packages/core/tests/design-tokens-harness.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 0599f25. Template: `../00-entry-template.md`. Research: `../research/notion-inventory-02-blocks.md` (divider and spacing concepts, ideas), `../research/appflowy-inventory-01-editor-blocks.md` (three divider insertion paths, verified concept), `../research/obsidian-inventory-11-editing-syntax.md` (thematic break syntax, ideas).

These entries expand the short entries BLK-047 (divider) and BLK-049 (page break, spacer, placeholder). Markdown mapping for all three is pinned in BLK-166; this file adds the block behavior, not the mapping.

### BLK-418 Divider block model

- **Parent / sub-features:** BLK-047, BLK-047.1. Children: BLK-166 (mapping pinned).
- **What it does:** a horizontal rule with three theme-tied styles.
- **Rules and edge cases:**
  1. Props `{ style: 'line' | 'dots' | 'ornament' }`, default `line` (BLK-047 data model, verified from the lane file).
  2. Styles render from design tokens (`packages/core/src/design-tokens.ts`, verified): stroke weight, color and ornament glyph come from the active theme, never per-block custom values (proposal; dividers stay consistent with the document's voice).
  3. The divider is an empty leaf block: no content, no children, no nesting (proposal; it participates in the tree as a leaf only).
  4. Consecutive dividers are legal but the editor offers no affordance to create them adjacently; paste and import may produce runs, which render with collapsed spacing (proposal; two rules back to back read as one visual break).
  5. The block has a 24 px hit area (proposal; the BLK-347 family minimum) for selection and dragging.
- **Data:** props per rule 1, version 1.
- **API and events:** block events (BLK-173).
- **UI:** the three renderings.
- **Repo placement:** web block (new), `packages/core/src/blocks/types/divider.ts` (new), tests (new).
- **Dependencies:** BLK-003, BLK-047, BLK-166, BLK-173, BLK-347.
- **Acceptance:**
  - [ ] Token-driven style test in both themes.
  - [ ] Collapsed consecutive rendering test.
- **Test plan:** unit; visual tests in light and dark.
- **Sources:** divider per BLK-047 (verified from the lane file); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** direction-neutral.

### BLK-419 Divider insertion and conversion

- **Parent / sub-features:** BLK-047.2. Children: BLK-125 (the `---` input rule, pinned), BLK-133 (slash and plus paths family).
- **What it does:** the three insertion paths behave identically.
- **Rules and edge cases:**
  1. Typing `---` on an empty paragraph and pressing Enter converts the paragraph to a divider (BLK-047.2, pinned); `***` and `___` convert too (BLK-125 rule 1, pinned) but the block is the same divider.
  2. The slash command ("divider") and the plus menu insert at the caret, splitting the current paragraph when it has text (proposal; text before and after becomes two paragraphs around the divider).
  3. Conversion is one undo step restoring the original paragraph text (BLK-039's auto-format reversal family, pinned).
  4. `---` inside a code block, equation or block quote line never converts (proposal; context-gated per BLK-127's family rule).
  5. The Setext ambiguity (text line directly followed by `---`) resolves per BLK-166 rule 3 on import; in live typing, Enter after `---` in a non-empty paragraph inserts a new paragraph, not a divider (proposal; the ambiguity only exists for raw text import).
- **Data:** none.
- **API and events:** none.
- **UI:** insertion affordances.
- **Repo placement:** input rule (new), tests (new).
- **Dependencies:** BLK-039, BLK-047, BLK-125, BLK-127, BLK-133, BLK-166, BLK-418.
- **Acceptance:**
  - [ ] Three-path equivalence test.
  - [ ] Undo-reversal test.
  - [ ] Context-gating test (code, quote, Setext).
- **Test plan:** unit; UI.
- **Sources:** insertion paths per BLK-047 (verified from the lane file, AppFlowy concept); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-420 Page break block

- **Parent / sub-features:** BLK-049, BLK-049.1. Children: BLK-166, BLK-277 (print families pinned).
- **What it does:** forces a new page in print and PDF output.
- **Rules and edge cases:**
  1. The block is invisible in normal editing beyond a thin labeled marker ("page break", toggleable in view settings, default visible, proposal; writers must see what they placed, readers in reading mode do not).
  2. It affects only paginated output: print, PDF export (BLK-049 acceptance, pinned); continuous web reading ignores it (proposal).
  3. A page break directly before a block that starts a natural page (a top-level heading with page-break-before styling) collapses to one break (proposal; double breaks produce blank pages).
  4. Page breaks inside non-paginating containers (toggles, columns) act on the container's print rendering per the container's print rules (BLK-277 family, pinned).
  5. The block never exports to Markdown visibly (BLK-166 rule 4's envelope family, pinned).
- **Data:** props `{}`, version 1.
- **API and events:** none.
- **UI:** the marker, the view-setting toggle.
- **Repo placement:** web block (new), print stylesheet rule (new), tests (new).
- **Dependencies:** BLK-003, BLK-049, BLK-166, BLK-277.
- **Acceptance:**
  - [ ] Print-only effect test.
  - [ ] Double-break collapse test.
  - [ ] Marker visibility toggle test.
- **Test plan:** unit; print rendering tests.
- **Sources:** page break per BLK-049 (verified from the lane file); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the marker localizes.

### BLK-421 Spacer block

- **Parent / sub-features:** BLK-049, BLK-049.2. Children: BLK-166.
- **What it does:** vertical space of a set size without empty paragraphs.
- **Rules and edge cases:**
  1. Height is a token: small (16), medium (32), large (64 px) (BLK-049 acceptance, pinned); no free-form pixel entry (proposal; spacing stays on the design scale).
  2. The spacer renders its height in editing with a faint outline on hover so it can be found and selected (proposal; invisible blocks are lost blocks).
  3. In reading mode, print and PDF it renders as pure space with no outline (proposal).
  4. Consecutive spacers do not stack visually beyond their sum, and the editor offers "merge spacers" cleanup when it detects three or more adjacent (proposal; the BLK-418 rule 4 collapse philosophy).
  5. Empty paragraphs remain legal; the spacer is the recommended path and the "convert empty paragraphs to spacer" cleanup appears in the page cleanup menu (proposal; both coexist without forced migration).
- **Data:** props `{ size: 'small' | 'medium' | 'large' }`, version 1.
- **API and events:** none.
- **UI:** hover outline, cleanup action.
- **Repo placement:** web block (new), tests (new).
- **Dependencies:** BLK-003, BLK-049, BLK-166, BLK-418.
- **Acceptance:**
  - [ ] Token height rendering test.
  - [ ] Cleanup action test.
  - [ ] Reading-mode invisibility test.
- **Test plan:** unit; visual.
- **Sources:** spacer per BLK-049 (verified from the lane file); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-422 Placeholder block for missing plugins

- **Parent / sub-features:** BLK-049, BLK-049.3. Children: BLK-005 (props versioning, pinned).
- **What it does:** holds a position for a block whose type the current client cannot render.
- **Rules and edge cases:**
  1. Any block of unknown type renders as a placeholder: never dropped, never rendered blank (proposal; data preservation is the point).
  2. The placeholder shows the block type name and a summary line ("unsupported block: chart"), with a details panel showing the raw props as read-only JSON (BLK-049.3, verified from the lane file).
  3. The block round-trips losslessly: editing around it, moving it, copying it and exporting the page preserve the original props byte-identically (proposal; conformance-tested).
  4. Placeholders refuse content edits with an explanation, but allow move, copy and delete (delete asks first and names the type, proposal).
  5. When the missing plugin installs, the placeholder re-renders as the real block on next load with no migration (proposal; the props were always intact).
- **Data:** the original block's props, untouched.
- **API and events:** none.
- **UI:** the placeholder card, the details panel.
- **Repo placement:** web fallback renderer (new), tests (new).
- **Dependencies:** BLK-003, BLK-005, BLK-049, BLK-107.
- **Acceptance:**
  - [ ] Lossless round-trip conformance test.
  - [ ] Raw props panel test.
  - [ ] Re-render on plugin install test.
- **Test plan:** unit; UI.
- **Sources:** placeholder per BLK-049.3 (verified from the lane file); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the card localizes and mirrors; raw JSON stays LTR.

### BLK-423 Utility blocks in editing operations

- **Parent / sub-features:** BLK-418, BLK-420, BLK-421, BLK-422. Children: BLK-031 (key behaviors, pinned).
- **What it does:** how Enter, Backspace, split and merge treat this file's blocks.
- **Rules and edge cases:**
  1. Enter on a selected divider, page break or spacer inserts a paragraph after it (proposal; the BLK-031 leaf-block family rule).
  2. Backspace at the start of the block after one of these selects it first, deletes on second press (proposal; the two-press family rule for non-text blocks).
  3. Split and merge never apply: these blocks have no text to split (proposal; the operations skip them in multi-block selection per BLK-034's family).
  4. Turn-into offers no targets for them except divider-to-spacer and spacer-to-divider (proposal; the only semantically sane conversion pair).
  5. Duplicate (the BLK-212 family action) works on all four and produces an adjacent copy (proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** the conversion pair in turn-into.
- **Repo placement:** editor operations (new), tests (new).
- **Dependencies:** BLK-031, BLK-034, BLK-212, BLK-418, BLK-420, BLK-421, BLK-422.
- **Acceptance:**
  - [ ] Key behavior matrix test per block type.
  - [ ] Conversion-pair test.
- **Test plan:** unit; UI.
- **Sources:** proposal extending BLK-031's families.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-424 Utility blocks in print and PDF

- **Parent / sub-features:** BLK-277 (print family pinned). Children: BLK-420.
- **What it does:** the paginated-output story for all four utility blocks.
- **Rules and edge cases:**
  1. Divider: renders its style in print with print-appropriate stroke weights (proposal; hairlines vanish at 300 dpi, the print stylesheet thickens to 0.5 pt minimum).
  2. Page break: the only block whose entire job is print (BLK-420, pinned); the print engine honors it even mid-column, ending the column (proposal).
  3. Spacer: renders its token height in print; a spacer landing at a page top collapses to zero (proposal; leading space on a fresh page is a widow).
  4. Placeholder: prints its card text ("unsupported block: [type]") in a bordered box (proposal; print must not silently drop content, the BLK-422 rule 1 philosophy).
  5. All four obey the print color rules (BLK-364's contrast family; ornaments and boxes render in print grayscale when the document is printed without color, proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** print renderings.
- **Repo placement:** print stylesheet (new), tests (new).
- **Dependencies:** BLK-277, BLK-364, BLK-418, BLK-420, BLK-421, BLK-422.
- **Acceptance:**
  - [ ] Per-block print rendering test.
  - [ ] Spacer-collapse-at-page-top test.
  - [ ] Grayscale rendering test.
- **Test plan:** print rendering tests.
- **Sources:** proposal extending BLK-277.
- **Baseline:** [ ] new.
- **Arabic and RTL:** print renderings mirror per the page direction.

### BLK-425 Utility blocks on mobile

- **Parent / sub-features:** BLK-322 (mobile families pinned). Children: BLK-418 to BLK-422.
- **What it does:** this file's blocks on touch devices.
- **Rules and edge cases:**
  1. All four render faithfully on mobile (proposal; they are display blocks, the easy case).
  2. Selection uses the BLK-343 family tap and long-press model (pinned); the spacer's hover outline becomes a tap outline (proposal).
  3. Divider insertion on mobile: the slash and plus paths only; the `---` typing path works but hardware keyboards are not assumed (proposal; BLK-419 paths all function, none required).
  4. The placeholder's details panel opens as a sheet (proposal; the BLK-322 sheet family).
  5. Page break markers render in the mobile editor but the page-preview affordance shows the paginated result (proposal; seeing the break's effect needs the preview, mobile screens do not paginate).
- **Data:** none.
- **API and events:** none.
- **UI:** mobile renderings, the sheet.
- **Repo placement:** web mobile (new), tests (new).
- **Dependencies:** BLK-322, BLK-343, BLK-419, BLK-420, BLK-421, BLK-422.
- **Acceptance:**
  - [ ] Touch selection test.
  - [ ] Sheet test.
  - [ ] Preview affordance test.
- **Test plan:** UI tests.
- **Sources:** proposal extending BLK-322.
- **Baseline:** [ ] new.
- **Arabic and RTL:** controls mirror.

### BLK-426 Placeholder recovery flows

- **Parent / sub-features:** BLK-422. Children: none.
- **What it does:** getting from placeholder back to real content.
- **Rules and edge cases:**
  1. Recovery path one: install or enable the missing plugin; the block re-renders (BLK-422 rule 5, pinned).
  2. Recovery path two: convert the placeholder to a supported type when a sensible mapping exists (proposal: unknown embed to a bookmark card with the original URL; the mapping table is small, explicit and versioned).
  3. Conversion keeps the original props in the block's history (the BLK-007 undo window family; restore possible within the window, proposal).
  4. Recovery path three: copy the raw props to the clipboard from the details panel (proposal; the manual escape hatch for developers).
  5. Bulk report: a page with placeholders lists them in the page's diagnostics (proposal: count and types, one click per placeholder; the "how much of this page can't I see" question has an answer).
- **Data:** the conversion mapping table (code, versioned).
- **API and events:** conversion events.
- **UI:** the convert action, the diagnostics list.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-007, BLK-051, BLK-053, BLK-422.
- **Acceptance:**
  - [ ] Mapping-table conversion test.
  - [ ] Diagnostics list test.
  - [ ] Clipboard export test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the diagnostics list localizes.

### BLK-427 Utility blocks accessibility

- **Parent / sub-features:** BLK-107. Children: BLK-418 to BLK-422.
- **What it does:** this file's blocks for keyboard and reader users.
- **Rules and edge cases:**
  1. Divider: announced as "thematic break" (proposal; the ARIA `separator` semantics, BLK-358 catalog row); skipped in reading order navigation by default, focusable in editing (proposal).
  2. Page break and spacer: announced with their purpose ("page break", "spacer, medium") in editing; silent in reading mode (proposal; the BLK-420 rule 1 marker visibility governs).
  3. Placeholder: announced as "unsupported block, [type], details available" with the details panel fully keyboard operable (proposal; BLK-358 catalog row).
  4. All four join the block navigation order and the BLK-404 edge-detection family (pinned) as single stops.
  5. Contrast: markers, outlines and placeholder cards pass the BLK-364 matrix in both themes (pinned); the axe pass (BLK-367) includes pages containing all four.
- **Data:** none.
- **API and events:** none.
- **UI:** announcements.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-107, BLK-358, BLK-364, BLK-367, BLK-404, BLK-418, BLK-420, BLK-421, BLK-422.
- **Acceptance:**
  - [ ] Announcement catalog test.
  - [ ] Navigation-stop test.
  - [ ] axe inclusion test.
- **Test plan:** UI tests; axe.
- **Sources:** proposal implementing BLK-107.
- **Baseline:** [ ] new.
- **Arabic and RTL:** announcements localize.
