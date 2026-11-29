# 02.32 Emoji and special character details (full template entries)

Header: repo checked at commit 0599f25. Template: `../00-entry-template.md`. Research: `../research/appflowy-inventory-01-editor-blocks.md` (colon trigger and recents, verified concept), `../research/notion-inventory-02-blocks.md` (emoji picker concepts, ideas).

These entries expand BLK-028 (emoji picker and shortcodes, short entry, P2). The core decisions are pinned from BLK-028: inserted emoji are plain Unicode text (never refs), the dataset bundles locally, recents of 16, skin tone memory, one-grapheme cursor steps.

### BLK-428 The emoji dataset

- **Parent / sub-features:** BLK-028, BLK-028.1. Children: BLK-431.
- **What it does:** the bundled, offline emoji data.
- **Rules and edge cases:**
  1. The dataset bundles locally with no network calls (BLK-028.1, verified from the lane file); the license note ships with it (pinned; the dataset license must be permissive, verified at vendor selection, no paid dependency per LANES).
  2. Dataset size budget: under 500 KB compressed, loaded lazily on first picker open or shortcode trigger (proposal; the editor's startup never pays for emoji).
  3. One canonical emoji version ships per release (proposal; the version is pinned in the dataset file; mixed-version rendering differences are the platform's, documented).
  4. The dataset carries per-emoji: sequence, shortcode(s), English keywords, Arabic keywords where the source dataset provides them (BLK-028 acceptance, pinned), group, and skin-tone support flags (proposal).
  5. ZWJ sequences (family, profession, flag combos) are single entries, never decomposed in search or display (proposal; the BLK-432 grapheme rule's data side).
- **Data:** the bundled dataset file.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/emoji/dataset.ts` plus the data file (new), tests (new).
- **Dependencies:** BLK-028, BLK-431, BLK-432.
- **Acceptance:**
  - [ ] Size budget test.
  - [ ] License note presence test.
  - [ ] ZWJ-entry integrity test.
- **Test plan:** unit.
- **Sources:** dataset per BLK-028.1 (verified from the lane file); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** Arabic keywords per BLK-431.

### BLK-429 The emoji picker UI and recents

- **Parent / sub-features:** BLK-028, BLK-028.2. Children: BLK-433, BLK-435.
- **What it does:** the picker popover: search, groups, recents, skin tones.
- **Rules and edge cases:**
  1. Opening paths: the colon shortcode (BLK-430), the slash command ("emoji"), and the toolbar smiley (proposal; three paths, one picker).
  2. Layout: search field on top, recents row of 16 (BLK-028 UX, pinned), then groups in a stable order with a group jump rail (proposal).
  3. A selection inserts the character at the caret and records it in recents (most recent first, capped at 16, duplicates collapse) (BLK-028 UX, pinned with cap semantics proposal).
  4. The picker closes on selection, Escape, or click-away; mid-shortcode Escape keeps the literal text (BLK-028 UX, pinned).
  5. The picker renders emoji at 20 px grid cells with the system emoji font (proposal; no image sprites, no font bundling in v1, documented rendering variance across platforms).
- **Data:** recents (local, per device).
- **API and events:** none.
- **UI:** the popover.
- **Repo placement:** web `apps/web/src/components/editor/EmojiPicker.tsx` (new), tests (new).
- **Dependencies:** BLK-028, BLK-428, BLK-430, BLK-433, BLK-435.
- **Acceptance:**
  - [ ] Recents cap and ordering test.
  - [ ] Close-path test.
  - [ ] Group order stability test.
- **Test plan:** UI tests.
- **Sources:** picker UX per BLK-028 (verified from the lane file); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the popover mirrors; the group rail flips to the inline-end side.

### BLK-430 The shortcode trigger

- **Parent / sub-features:** BLK-028, BLK-028.3. Children: BLK-125 (input-rule family pinned).
- **What it does:** typing `:smi` opens the filtered list inline.
- **Rules and edge cases:**
  1. The trigger is a colon followed by two or more word characters (proposal; `:s` alone stays quiet, noise control).
  2. The filtered list appears within 50 ms (BLK-028 acceptance, pinned; the dataset is memory-resident after first load per BLK-428 rule 2).
  3. Arrow keys move, Enter inserts, Escape keeps the literal text (BLK-028 UX, pinned).
  4. The trigger never fires inside code spans, code blocks, or URLs (proposal; the BLK-127 family context gating).
  5. A second colon closes and commits: `:smile:` typed fully inserts on the closing colon without opening the list (proposal; the fast path for people who know codes).
- **Data:** none.
- **API and events:** none.
- **UI:** the inline filtered list.
- **Repo placement:** input rule (new), tests (new).
- **Dependencies:** BLK-028, BLK-125, BLK-127, BLK-428, BLK-429.
- **Acceptance:**
  - [ ] 50 ms budget test.
  - [ ] Context-gating test.
  - [ ] Closing-colon fast path test.
- **Test plan:** unit; UI.
- **Sources:** shortcode UX per BLK-028 (verified from the lane file, AppFlowy concept); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** shortcodes stay LTR ASCII; the list anchors correctly in RTL text.

### BLK-431 Emoji search and localized keywords

- **Parent / sub-features:** BLK-428. Children: BLK-028 acceptance (Arabic search, pinned).
- **What it does:** finding emoji by name, in English and Arabic.
- **Rules and edge cases:**
  1. Search matches shortcodes and keywords, prefix-first then substring (proposal; `smi` finds `smile` before `smith`-like noise, per the BLK-028 acceptance example).
  2. Arabic keyword search works where the dataset provides Arabic names (BLK-028 acceptance, pinned); coverage gaps fall back to English without a warning (proposal; missing translations are a dataset property, not an error).
  3. Search is diacritic-insensitive in Arabic and case-insensitive in English (proposal; the BLK-243 family matching philosophy).
  4. No fuzzy matching in v1 (proposal; `smiel` finds nothing; documented, typo tolerance is a later call).
  5. Search runs over the loaded dataset synchronously (proposal; no index build, the set is small enough, measured per BLK-430 rule 2's budget).
- **Data:** none.
- **API and events:** none.
- **UI:** the search field behavior.
- **Repo placement:** core search (new), tests (new).
- **Dependencies:** BLK-028, BLK-243, BLK-428, BLK-429, BLK-430.
- **Acceptance:**
  - [ ] Arabic keyword test.
  - [ ] Diacritic-insensitivity test.
  - [ ] Prefix-before-substring ordering test.
- **Test plan:** unit.
- **Sources:** search behavior per BLK-028 acceptance (verified from the lane file); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** Arabic search is the point of this entry.

### BLK-432 Emoji rendering and grapheme handling

- **Parent / sub-features:** BLK-020 (run model pinned). Children: BLK-428.
- **What it does:** emoji in the text model: one grapheme, one cursor step.
- **Rules and edge cases:**
  1. An inserted emoji is one grapheme and one cursor step (BLK-028 acceptance, pinned); this covers ZWJ sequences, skin-tone modifiers, keycap sequences and flags (proposal; segmentation uses the platform's grapheme segmenter, tested per class).
  2. Backspace deletes the whole grapheme, never a modifier or joiner fragment (proposal; the fragmentation bug class this prevents).
  3. Selection boundaries snap to grapheme boundaries around emoji (proposal; no half-emoji selections).
  4. Emoji count as one character in character counts (BLK-301's family, proposal; user-perceived characters, not code units).
  5. Variation selectors from paste are preserved as pasted (proposal; text-versus-emoji presentation is the author's choice; the picker always inserts the emoji presentation).
- **Data:** none.
- **API and events:** none.
- **UI:** cursor and selection behavior.
- **Repo placement:** core text utilities (new), tests (new).
- **Dependencies:** BLK-020, BLK-028, BLK-301, BLK-428.
- **Acceptance:**
  - [ ] Grapheme cursor test per emoji class.
  - [ ] Backspace integrity test.
  - [ ] Character-count test.
- **Test plan:** unit with a grapheme fixture table.
- **Sources:** grapheme rule per BLK-028 acceptance (verified from the lane file); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** cursor behavior verified in RTL runs.

### BLK-433 Skin tone memory

- **Parent / sub-features:** BLK-429, BLK-028 UX (remembered preference, pinned).
- **What it does:** the skin tone preference applies where supported and is remembered.
- **Rules and edge cases:**
  1. Long-press or right-click on a tone-supporting emoji opens the tone selector (proposal; hover-hold on desktop per platform norms).
  2. The chosen tone applies to all tone-supporting emoji thereafter, picker and shortcode paths alike (BLK-028 UX, pinned generalized; one preference, not per-emoji).
  3. The preference stores locally per device (proposal; a personal rendering choice, not page data; pages stay portable).
  4. Inserted emoji carry the chosen modifier in the text (proposal; the document shows the tone the author picked, everywhere Unicode renders it).
  5. The tone selector shows on the emoji's hover state only for tone-supporting entries (proposal; no dead affordances on flags and objects).
- **Data:** the preference (local).
- **API and events:** none.
- **UI:** the tone selector.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-028, BLK-428, BLK-429, BLK-432.
- **Acceptance:**
  - [ ] Preference application test across both insert paths.
  - [ ] Locality test (no page-data writes).
  - [ ] Support-flag gating test.
- **Test plan:** unit; UI.
- **Sources:** tone memory per BLK-028 UX (verified from the lane file); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the selector mirrors.

### BLK-434 Emoji in export, Markdown and copy

- **Parent / sub-features:** BLK-160 (contract pinned). Children: BLK-432.
- **What it does:** emoji survive every export path.
- **Rules and edge cases:**
  1. Emoji export as literal Unicode in Markdown, HTML and plain text (BLK-028 summary, pinned: plain text, not refs; portable by construction).
  2. Copy to clipboard puts the Unicode character on the plain-text clipboard (proposal; pasting into any app works).
  3. PDF export renders emoji with a bundled fallback font when the platform lacks color emoji (proposal; the one place a font bundle is justified, print must not show tofu; budget 2 MB, lazy-loaded by the exporter).
  4. The export manifest needs no emoji entries (proposal; plain text carries them, nothing to declare).
  5. Shortcodes never appear in exports: `:smile:` in source text exports literally (proposal; shortcodes are an input method, not a markup, pinned distinction).
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** serializers (new), PDF exporter (new), tests (new).
- **Dependencies:** BLK-028, BLK-160, BLK-432.
- **Acceptance:**
  - [ ] Literal-export test per format.
  - [ ] PDF fallback-font test.
  - [ ] Clipboard test.
- **Test plan:** golden-file; unit.
- **Sources:** portability per BLK-028 summary (verified from the lane file); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-435 Emoji picker accessibility

- **Parent / sub-features:** BLK-107. Children: BLK-429.
- **What it does:** the picker for keyboard and reader users.
- **Rules and edge cases:**
  1. The picker is one composite widget: arrows move between emoji, the search field keeps focus, results announce counts ("24 emoji") (proposal; the DBS-206 picker-family pattern, applied here).
  2. Each emoji exposes its name to readers ("smiling face with sunglasses"), from the dataset's English or Arabic names per UI language (proposal; BLK-358 catalog row).
  3. The group rail is reachable and labeled; group jumps announce the group (proposal).
  4. The tone selector is keyboard operable with tone names announced ("medium skin tone") (proposal).
  5. Focus returns to the caret on close (proposal; the BLK-243 dialog-family focus rule).
- **Data:** none.
- **API and events:** none.
- **UI:** announcements.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-107, BLK-243, BLK-358, BLK-367, BLK-428, BLK-429, BLK-433.
- **Acceptance:**
  - [ ] Composite-widget keyboard test.
  - [ ] Announcement test in both UI languages.
  - [ ] Focus-return test.
- **Test plan:** UI tests; axe per BLK-367.
- **Sources:** proposal implementing BLK-107.
- **Baseline:** [ ] new.
- **Arabic and RTL:** Arabic emoji names announce in Arabic UI.

### BLK-436 Emoji on mobile

- **Parent / sub-features:** BLK-322 (mobile families pinned). Children: BLK-429.
- **What it does:** the picker and shortcodes on touch devices.
- **Rules and edge cases:**
  1. The picker opens as a bottom sheet above the keyboard (proposal; the BLK-322 sheet family), with the same search, groups and recents.
  2. The system emoji keyboard remains a valid path: emoji typed there are identical text (proposal; our picker is a convenience, never the only door).
  3. Tone selection on mobile uses long-press, matching platform norms (proposal; BLK-433's selector, touch variant).
  4. The shortcode trigger works with software keyboards, including the colon on symbol pages (proposal; no hardware assumptions per BLK-425's family posture).
  5. The sheet dismisses on selection or swipe-down, returning focus to the editor (proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** the sheet.
- **Repo placement:** web mobile (new), tests (new).
- **Dependencies:** BLK-322, BLK-425, BLK-428, BLK-429, BLK-430, BLK-433.
- **Acceptance:**
  - [ ] Sheet behavior test.
  - [ ] System-keyboard parity test.
  - [ ] Long-press tone test.
- **Test plan:** UI tests.
- **Sources:** proposal extending BLK-322.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the sheet mirrors.

### BLK-437 Emoji beyond paragraph text

- **Parent / sub-features:** BLK-428. Children: BLK-273 (callout icons pinned), DBS-385 (database icons family).
- **What it does:** one picker, every emoji surface.
- **Rules and edge cases:**
  1. The picker component is shared: page icons, callout icons, database icons, select-option icons and status icons all open the same picker (proposal; one dataset, one UI, one a11y story).
  2. Icon contexts insert into icon fields, not text (proposal; the picker's output adapts: character for text, icon reference for icon fields, both Unicode-backed).
  3. Icon removal ("no icon") is a picker affordance in icon contexts only (proposal; text has no such concept).
  4. Search and recents share across contexts (proposal; recents are per device, not per surface).
  5. Contexts that historically allowed image icons (pages, callouts) keep image support separate; the emoji picker never offers uploads (proposal; scope stays Unicode).
- **Data:** none.
- **API and events:** none.
- **UI:** the shared picker.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-273, BLK-428, BLK-429, BLK-433, DBS-385.
- **Acceptance:**
  - [ ] Cross-context reuse test.
  - [ ] Icon-field output test.
  - [ ] Shared recents test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** icon pickers mirror.
