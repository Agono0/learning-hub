# 02.19 Text tool details (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/obsidian-inventory-11-editing-syntax.md` (syntax, verified), `../research/obsidian-inventory-16-commands-hotkeys.md` (command requirements, verified where cited).

These entries cover text transformations, smart punctuation, spellcheck, word count, direction overrides, language tagging, copy-as commands and reading mode. Registry and command plumbing is BLK-297.

### BLK-298 Text case transforms

- **Parent / sub-features:** BLK-036 family (block actions). Children: BLK-297 (commands).
- **What it does:** commands to change the case of the selected text: upper, lower, title, sentence.
- **Rules and edge cases:**
  1. Four commands (proposal): uppercase, lowercase, title case, sentence case; they act on the selection or the current word (proposal).
  2. Title case follows the locale's rules (English title case rules as data; Arabic has no case, so the commands are no-ops with a hint for Arabic-only selections, proposal).
  3. Transforms skip code spans and URLs (BLK-210 rule 2 family, proposal; case is load-bearing in code).
  4. Each transform is one undo step (BLK-244).
- **Data:** locale rules as data in core.
- **API and events:** none.
- **UI:** commands in the selection toolbar overflow and the palette.
- **Repo placement:** core `packages/core/src/blocks/case.ts` (new), tests with locale fixtures (new).
- **Dependencies:** BLK-200, BLK-210, BLK-244, BLK-297.
- **Acceptance:**
  - [ ] Locale fixtures (English, Arabic, Turkish dotted-i) pass.
  - [ ] Code-span skipping tested.
- **Test plan:** unit fixtures.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the Arabic no-op hint localizes; Turkish i is a named fixture.

### BLK-299 Smart punctuation details

- **Parent / sub-features:** BLK-109 family, BLK-120 (auto-format). Children: none.
- **What it does:** typographic replacements as the user types: quotes, dashes, ellipsis.
- **Rules and edge cases:**
  1. Replacements: straight quotes to locale-correct curly quotes (English "…", Arabic contexts keep the same curly forms, proposal), `--` to en dash, `...` to ellipsis (proposal set; the table is data with fixtures).
  2. Never inside code, code spans, equations or URLs (BLK-210 rule 2 complete list, pinned).
  3. Quote direction detection: opening versus closing follows the preceding character class (whitespace or opening punctuation versus word character), per-locale rules as data (proposal).
  4. Every replacement is a marked auto-format transaction: one undo restores the typed characters (BLK-039 acceptance, pinned).
  5. The feature is a per-user preference (BLK-110), default on (proposal).
- **Data:** replacement tables per locale in core.
- **API and events:** none.
- **UI:** preference toggle.
- **Repo placement:** core `packages/core/src/blocks/smart-punctuation.ts` (new), fixtures per locale (new).
- **Dependencies:** BLK-039, BLK-109, BLK-110, BLK-120, BLK-210.
- **Acceptance:**
  - [ ] Per-locale fixture sets pass (English, Arabic, French guillemets recorded as v2).
  - [ ] Undo-restores-typed tested per replacement.
- **Test plan:** unit fixtures.
- **Sources:** proposal; undo rule pinned from BLK-039.
- **Baseline:** [ ] new.
- **Arabic and RTL:** Arabic fixtures included; quotes are direction-aware in RTL runs.

### BLK-300 Spellcheck details

- **Parent / sub-features:** BLK-109. Children: BLK-242 (context menu pass-through).
- **What it does:** spell and proofing marks, per-language, never in the way.
- **Rules and edge cases:**
  1. Languages: the page's language plus the user's configured languages (BLK-110); per-block language tags (BLK-304) override for that block (proposal).
  2. Marks render as underlines without changing layout (proposal); suggestions come from the platform spellcheck where available (BLK-037.2 pass-through preserves it, pinned) with a built-in English and Arabic wordlist fallback (proposal).
  3. Never checked: code, equations, URLs, mention chips, person names learned from the workspace member list (proposal; the member list feeds the dictionary, a nice self-host touch).
  4. "Add to dictionary" is per user per workspace (proposal; stored per workspace, not synced to other users).
  5. Marks never export or print (proposal; they are assistance, not content).
- **Data:** user dictionary (new storage, `unknown` location until settings storage lands).
- **API and events:** none.
- **UI:** underlines, suggestion menu, add-to-dictionary.
- **Repo placement:** core checking glue `packages/core/src/blocks/spellcheck.ts` (new), tests with wordlist fixtures (new).
- **Dependencies:** BLK-037, BLK-109, BLK-110, BLK-242, BLK-304.
- **Acceptance:**
  - [ ] Never-checked list tested per kind.
  - [ ] Member-name learning tested.
  - [ ] No-export assertion.
- **Test plan:** unit; UI.
- **Sources:** proposal; grounded on BLK-109.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the Arabic wordlist fallback is the Arabic-critical piece; diacritic-insensitive matching per DBS-100 folding.

### BLK-301 Word count and reading time

- **Parent / sub-features:** page chrome. Children: none.
- **What it does:** live document statistics.
- **Rules and edge cases:**
  1. Counts: words, characters, blocks; reading time at 200 words per minute (proposal; the rates are data so Arabic rates can differ, recorded).
  2. The count popover (page menu) shows selection counts when a selection exists, document counts otherwise (proposal).
  3. Words split on whitespace per the Unicode word rules; Arabic and Latin text count by the same rule (proposal; no spaceless-script support needed for our languages).
  4. Code blocks count in characters but not in reading time (proposal).
  5. Counts compute incrementally on transactions (BLK-281 events), never a full re-scan per keystroke (BLK-115 budget, proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** count popover.
- **Repo placement:** core `packages/core/src/blocks/stats.ts` (new), tests (new).
- **Dependencies:** BLK-115, BLK-281.
- **Acceptance:**
  - [ ] Count fixtures (mixed Arabic-English, code) pass.
  - [ ] Incremental compute asserted (no full scan, performance test).
- **Test plan:** unit; performance.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the popover localizes; Arabic reading-rate note recorded.

### BLK-302 Text direction override per block

- **Parent / sub-features:** BLK-108. Children: BLK-020.
- **What it does:** a block can pin its direction when auto-detection gets it wrong.
- **Rules and edge cases:**
  1. Per-block direction setting: auto (default), LTR, RTL (proposal; the common bad case is a Hebrew or Arabic quote inside an English document starting with a number).
  2. The setting is content (stored on the block), exports in the envelope, and applies to editing, rendering and print (proposal).
  3. Auto-detection per BLK-108 (first strong character rule); the override replaces it entirely for the block (proposal).
  4. The setting lives in the block menu (BLK-240) and the palette (BLK-297) (proposal).
- **Data:** `direction?: 'ltr' | 'rtl'` on text blocks (proposal).
- **API and events:** none.
- **UI:** menu items; a subtle alignment cue when overridden (proposal).
- **Repo placement:** core block field (new), web rendering (new), tests (new).
- **Dependencies:** BLK-020, BLK-108, BLK-160, BLK-240, BLK-297.
- **Acceptance:**
  - [ ] Override applies in edit, render, print (three-surface test).
  - [ ] Envelope round-trip tested.
- **Test plan:** unit; visual.
- **Sources:** proposal; grounded on BLK-108.
- **Baseline:** [ ] new.
- **Arabic and RTL:** this is a core Arabic-correctness tool; the fixture set includes the number-leading Arabic quote case.

### BLK-303 Quick format bar on touch

- **Parent / sub-features:** BLK-211. Children: BLK-239 (touch patterns).
- **What it does:** the touch selection toolbar as a bottom bar.
- **Rules and edge cases:**
  1. On touch, selection shows the docked bar (BLK-211 rule 3, pinned) with the context's actions (BLK-211 rule 1 matrix).
  2. The bar scrolls horizontally when actions overflow; the overflow menu is last (proposal).
  3. The bar dismisses on selection collapse, scroll, or the system back action (proposal).
  4. Targets are 44 px minimum (BLK-032.4, pinned pattern).
- **Data:** none.
- **API and events:** none.
- **UI:** the docked bar.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-032, BLK-211, BLK-239.
- **Acceptance:**
  - [ ] Dismissal paths tested.
  - [ ] Target size audit.
- **Test plan:** UI on a touch viewport.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the bar mirrors; scroll starts inline-start.

### BLK-304 Language tagging per block

- **Parent / sub-features:** BLK-108. Children: BLK-300 (spellcheck), BLK-334 pattern (accessibility).
- **What it does:** a block can declare its language, driving spellcheck, assistive tech and hyphenation.
- **Rules and edge cases:**
  1. Auto-detection: the block's dominant script sets the language tag (Arabic, English; proposal set to start, extensible data).
  2. Manual override per block in the block menu (proposal; auto-detection fails on mixed or short text).
  3. The tag renders as the `lang` attribute (BLK-107 requirement; screen readers switch voices) and feeds spellcheck (BLK-300 rule 1).
  4. The tag exports in the envelope (BLK-160); it is content metadata, not view state (proposal).
- **Data:** `lang?: string` on text blocks (proposal).
- **API and events:** none.
- **UI:** menu item; no persistent visual chrome (proposal).
- **Repo placement:** core block field (new), tests (new).
- **Dependencies:** BLK-107, BLK-108, BLK-160, BLK-300.
- **Acceptance:**
  - [ ] Auto-detect and override tested.
  - [ ] `lang` attribute assertion in the accessibility tree test.
- **Test plan:** unit; accessibility.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** Arabic auto-detection on Arabic-script blocks is the main path; mixed-language blocks are the named edge case.

### BLK-305 Copy as Markdown and copy as plain text

- **Parent / sub-features:** BLK-101. Children: BLK-160.
- **What it does:** explicit copy commands per format, beyond the three-format clipboard write.
- **Rules and edge cases:**
  1. Commands: "Copy as Markdown" and "Copy as plain text" for the selection or the current block (proposal; they write only the named format to the clipboard).
  2. Copy as Markdown uses the BLK-160 export mapping exactly (one mapping, pinned), including the envelope where the flavor allows comments (proposal).
  3. Copy as plain text is the plain-text rendering (BLK-003 `toPlainText` with block separators, proposal).
  4. Both commands confirm with a toast naming the format and the block count (proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** commands in the block menu and palette.
- **Repo placement:** core in BLK-160's module; web command glue (new); tests (new).
- **Dependencies:** BLK-003, BLK-101, BLK-160, BLK-240, BLK-297.
- **Acceptance:**
  - [ ] Format-exactness fixtures (only the named format on the clipboard).
- **Test plan:** unit.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** toasts localize.

### BLK-306 Reading mode

- **Parent / sub-features:** BLK-106. Children: BLK-113 (read-only pages are different: reading mode is a view choice, not a permission).
- **What it does:** a distraction-free reading presentation of the current page.
- **Rules and edge cases:**
  1. Reading mode hides editing chrome (handles, menus, placeholders) and widens the measure per the design tokens (proposal).
  2. Interactive blocks stay interactive: toggles open, links follow, flashcards flip (BLK-257 rule 3 pattern), checkboxes are disabled (proposal; reading is not doing).
  3. Exit with Escape or the toggle action; scroll position is preserved both ways (proposal).
  4. Reading mode is per session per page, not stored (proposal).
  5. Print from reading mode prints the normal print rendering (BLK-114), not a special one (proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** mode toggle in the page menu.
- **Repo placement:** web editor shell (new), tests (new).
- **Dependencies:** BLK-106, BLK-113, BLK-114, BLK-227, BLK-257.
- **Acceptance:**
  - [ ] Interactive-versus-disabled matrix tested per block type.
  - [ ] Scroll preservation tested.
- **Test plan:** UI.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the mode mirrors; nothing direction-specific beyond content rules.

### BLK-307 Editor help and shortcut reference

- **Parent / sub-features:** BLK-103. Children: BLK-297.
- **What it does:** an in-app shortcut and command reference.
- **Rules and edge cases:**
  1. The reference lists every command from the registry (BLK-297) grouped by area, with its current binding (including user rebinds, pinned from the research requirement).
  2. Opened by `?` (Shift+/) when no text field is focused, and from the palette (proposal; the `?` convention is common, recorded as proposal).
  3. The reference is searchable and every row links to run the command (proposal; a reference you can act on).
  4. It localizes fully, including key names per platform (proposal).
- **Data:** from the command registry.
- **API and events:** none.
- **UI:** the reference dialog.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-103, BLK-297.
- **Acceptance:**
  - [ ] Completeness test (every registered command listed).
  - [ ] Run-from-reference tested.
- **Test plan:** UI.
- **Sources:** command requirements per `obsidian-inventory-16-commands-hotkeys.md` (verified requirements); dialog design proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the dialog mirrors; Arabic key names localize.
