# 02.06 Auto-format and Markdown input rules (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/obsidian-inventory-11-editing-syntax.md` (Markdown flavor, formatting and callout syntax, docs only), `../research/logseq-inventory-01-outliner-block-references.md` (outliner input behaviors, idea only), `../research/notion-inventory-02-blocks.md` (block types these rules create).

Auto-format turns typed Markdown shortcuts into blocks or marks as the user types. BLK-120 is the engine and its per-rule settings; each following entry is one rule family with its distinct trigger, edge cases and reversal. Every rule family can be switched off individually (BLK-110 editor preferences). Reversal semantics are global in BLK-129; per-family entries only note what is distinct.

### BLK-120 Auto-format engine and rule registry

- **Parent / sub-features:** BLK-031 (key behaviors), BLK-110 (editor preferences). Children: BLK-121 through BLK-133.
- **What it does:** one engine watches committed text changes at the caret and fires the first matching enabled rule. Rules are data in a registry, so tests and settings iterate them.
- **Rules and edge cases:**
  1. Block rules fire on the space or character that completes the trigger; inline rules fire on the closing delimiter. Trigger events are part of each rule's entry.
  2. Only the block's text before the caret participates in a block-rule match; text after the caret is preserved and stays in the block.
  3. Rules never fire inside code blocks, inline code, or during IME composition (BLK-104 rule 1).
  4. Each rule family has an id (`heading`, `list`, `quote`, `callout`, `code-fence`, `divider`, `inline-marks`, `equation`, `smart-punctuation`) and a boolean in editor preferences; all default on except smart punctuation (BLK-130).
  5. At most one rule fires per keystroke; the registry order decides ties, and the order is a tested constant.
  6. A rule that transforms the block re-runs validation from the registry (BLK-003); a transform that would violate nesting rules does not fire.
- **Data:** rule registry in core; preference booleans in `editor_prefs.autoformat` JSON (BLK-110).
- **API and events:** emits `editor.autoformat` with the rule id for tests and local telemetry.
- **UI:** per-family toggles in settings; no other chrome.
- **Repo placement:** core `packages/core/src/blocks/autoformat/index.ts` (new), tests `packages/core/tests/autoformat.test.ts` (new).
- **Dependencies:** BLK-003, BLK-005, BLK-031, BLK-104, BLK-110.
- **Acceptance:**
  - [ ] Registry iteration test proves every family has an id, a default and a settings key.
  - [ ] One-rule-per-keystroke and registry-order tests.
  - [ ] No-fire contexts (code block, inline code, composition) tested.
- **Test plan:** unit; conformance test over the registry.
- **Sources:** Obsidian Markdown flavor in `obsidian-inventory-11-editing-syntax.md` section 2 (verified syntax source for the triggers).
- **Baseline:** [~] Partly built. `packages/core/src/blocks/autoformat/index.ts` is the engine and `packages/core/tests/autoformat.test.ts` proves a default and a fixed order per family, one rule per keystroke, a disabled family respected, and no fire in code blocks, inline code or composition. Not shown: a settings key per family. Checked at commit 02520e00.
- **Arabic and RTL:** triggers are typed exactly the same in RTL blocks; rule matching reads logical text order, never visual order.

### BLK-121 Heading input rule

- **Parent / sub-features:** BLK-120. Children: BLK-040 (paragraph and headings).
- **What it does:** typing one to six `#` characters followed by a space at the start of an empty paragraph turns it into a heading of that level.
- **Rules and edge cases:**
  1. The trigger fires only at the very start of an empty block; `#` typed anywhere else is literal text.
  2. Seven or more `#` characters do not fire; the block stays a paragraph (there is no H7).
  3. The leading `#` sequence and the space are consumed; the caret stays at the start of the heading.
  4. Firing inside a list item converts the item's text block, keeping the list structure, only if the registry allows a heading there (BLK-006); otherwise the trigger stays literal.
  5. Alternate Setext underlines (`===` and `---` under text) do not auto-format (proposal; `---` is the divider rule BLK-125 and ambiguity is resolved in the divider's favor only on an empty block).
- **Data:** none new; heading level in block props (BLK-040).
- **API and events:** rule id `heading`.
- **UI:** none beyond the transform itself.
- **Repo placement:** core `packages/core/src/blocks/autoformat/heading.ts` (new), tests in `packages/core/tests/autoformat.test.ts` (new).
- **Dependencies:** BLK-003, BLK-006, BLK-040, BLK-120.
- **Acceptance:**
  - [ ] Levels 1 to 6 tested; level 7 non-fire tested.
  - [ ] Mid-text non-fire and list-context rules tested.
  - [ ] Setext non-fire documented and tested.
- **Test plan:** unit table of trigger strings and contexts.
- **Sources:** heading syntax in `obsidian-inventory-11-editing-syntax.md` section 3 (verified); ATX-only decision is our proposal.
- **Baseline:** [~] Partly built. The heading rule is in `packages/core/src/blocks/autoformat/index.ts`; `packages/core/tests/autoformat.test.ts` covers one to six hashes, refusal of seven and text after the caret. Remaining acceptance cases of this entry are not individually tested. Checked at commit 02520e00.
- **Arabic and RTL:** `#` is direction-neutral; Arabic headings work identically.

### BLK-122 List input rules

- **Parent / sub-features:** BLK-120. Children: BLK-041 (lists), BLK-131 renumbering, BLK-133 todo cycling.
- **What it does:** typing a list marker followed by a space at the start of an empty paragraph turns it into the matching list item.
- **Rules and edge cases:**
  1. `-`, `*` or `+` plus space creates a bulleted item; the marker is consumed.
  2. `1.` or `1)` plus space creates a numbered item; any starting number (`3. `) sets the list's start value (proposal).
  3. `[]` or `[ ]` plus space creates a to-do item unchecked; `[x]` plus space creates it checked.
  4. Triggers fire only on empty blocks at the start; `a - b` stays text.
  5. A second marker typed right after the transform (for example `- ` then `1. `) converts the new item rather than nesting (proposal).
  6. Pressing Enter on an empty item exits the list (BLK-031 owns the key behavior; this entry pins that auto-format does not re-fire on the empty new item).
- **Data:** list start value in list block props (BLK-041).
- **API and events:** rule id `list`.
- **UI:** none beyond the transform.
- **Repo placement:** core `packages/core/src/blocks/autoformat/list.ts` (new), tests in `packages/core/tests/autoformat.test.ts` (new).
- **Dependencies:** BLK-003, BLK-031, BLK-041, BLK-120, BLK-131, BLK-133.
- **Acceptance:**
  - [ ] Every marker variant tested, including non-1 starts and `[x]`.
  - [ ] Empty-block-only and mid-text non-fire tested.
  - [ ] Second-marker conversion tested.
- **Test plan:** unit table.
- **Sources:** list syntax in `obsidian-inventory-11-editing-syntax.md` section 3 (verified); start-value and second-marker rules are proposals.
- **Baseline:** [~] Partly built. Bullet, ordered and to-do creation and the no-fire mid-text case are in `packages/core/src/blocks/autoformat/index.ts` and tested in `packages/core/tests/autoformat.test.ts`. Not shown: non-1 ordered starts, `[x]` and second-marker conversion. Checked at commit 02520e00.
- **Arabic and RTL:** Arabic list markers are separate (BLK-132); `-` works identically in RTL blocks.

### BLK-123 Quote and callout input rules

- **Parent / sub-features:** BLK-120. Children: BLK-042 (quote), BLK-043 (callout).
- **What it does:** `>` plus space turns an empty paragraph into a quote; `> [!type]` plus space turns it into a callout of that type.
- **Rules and edge cases:**
  1. `> ` at the start of an empty block creates a quote; the marker is consumed.
  2. `> [!note] ` (and the other callout types: tip, warning, danger, info, success, question, failure, example, quote) creates a callout with the matching default icon and color; unknown types fall back to a plain quote and keep the typed text (proposal).
  3. Type matching is case-insensitive on fire but stored in the canonical lowercase form.
  4. `>>` does not fire twice; nested quotes come from Tab nesting, not stacked markers (proposal).
  5. Reversal removes the quote or callout wrapper and restores the literal marker text only when reversal happens inside the undo window (BLK-129).
- **Data:** callout type in block props (BLK-043).
- **API and events:** rule id `quote` or `callout`.
- **UI:** none beyond the transform.
- **Repo placement:** core `packages/core/src/blocks/autoformat/quote.ts` (new), tests in `packages/core/tests/autoformat.test.ts` (new).
- **Dependencies:** BLK-003, BLK-042, BLK-043, BLK-120, BLK-129.
- **Acceptance:**
  - [ ] All ten callout types and the unknown-type fallback tested.
  - [ ] Case-insensitive fire, canonical storage tested.
  - [ ] Double-marker non-fire tested.
- **Test plan:** unit table over the type list.
- **Sources:** Obsidian callout syntax in `obsidian-inventory-11-editing-syntax.md` section 5 (verified syntax; fallback behavior proposal).
- **Baseline:** [~] Partly built. Quote and callout creation with fallback to literal text for an unknown type is in `packages/core/src/blocks/autoformat/index.ts` and tested in `packages/core/tests/autoformat.test.ts`. Checked at commit 02520e00.
- **Arabic and RTL:** callout types are English keywords for input; their display labels localize. Arabic callout aliases are a separate proposal in BLK-132.

### BLK-124 Code fence input rule

- **Parent / sub-features:** BLK-120. Children: BLK-045 (code block).
- **What it does:** typing three backticks, optionally followed by a language name, and then Enter, creates a code block.
- **Rules and edge cases:**
  1. Three backticks followed by Enter create a code block with no language; ` ```ts` plus Enter creates one with language `ts`.
  2. An unknown language name is kept as typed; highlighting falls back to plain text and the language label shows as typed (proposal).
  3. Three tildes (`~~~`) do not fire (proposal; one fence style keeps pasted Markdown unambiguous).
  4. Inside a list item the fence creates the code block as a child of the item if the registry allows (BLK-006), else stays literal.
  5. The consumed characters never remain in the new code block's content.
- **Data:** language in code block props (BLK-045).
- **API and events:** rule id `code-fence`.
- **UI:** none beyond the transform.
- **Repo placement:** core `packages/core/src/blocks/autoformat/code-fence.ts` (new), tests in `packages/core/tests/autoformat.test.ts` (new).
- **Dependencies:** BLK-003, BLK-006, BLK-045, BLK-120.
- **Acceptance:**
  - [ ] With and without language tested; unknown language kept.
  - [ ] Tilde non-fire tested.
  - [ ] Consumed characters test (empty initial content).
- **Test plan:** unit table.
- **Sources:** fence syntax in `obsidian-inventory-11-editing-syntax.md` section 3 (verified); tilde exclusion proposal.
- **Baseline:** [~] Partly built. The code fence rule fires on Enter and keeps an unknown language as typed (`packages/core/src/blocks/autoformat/index.ts`, `packages/core/tests/autoformat.test.ts`). Checked at commit 02520e00.
- **Arabic and RTL:** code content is always LTR; the block's own direction stays LTR even on an RTL page (BLK-108 exception, documented).

### BLK-125 Divider input rule

- **Parent / sub-features:** BLK-120. Children: BLK-047 (divider).
- **What it does:** three or more `-`, `*` or `_` characters alone in a block turn it into a divider.
- **Rules and edge cases:**
  1. The rule fires on the third character without waiting for space; `-`, `--`, `---` shows the transform on the third keystroke (proposal).
  2. `---` at the start of a block under text stays text in the Setext case: because blocks are not multi-line, any block whose text is exactly the marker sequence becomes a divider; there is no preceding-line state to consider (resolves the BLK-121 rule 5 ambiguity structurally).
  3. Mixed sequences (`-*_`) never fire.
  4. Reversal restores the exact typed characters (`___` back, not normalized to `---`), inside the undo window (BLK-129).
- **Data:** none.
- **API and events:** rule id `divider`.
- **UI:** none beyond the transform.
- **Repo placement:** core `packages/core/src/blocks/autoformat/divider.ts` (new), tests in `packages/core/tests/autoformat.test.ts` (new).
- **Dependencies:** BLK-003, BLK-047, BLK-120, BLK-129.
- **Acceptance:**
  - [ ] All three characters at lengths 3 and 7 tested.
  - [ ] Mixed sequence non-fire tested.
  - [ ] Exact-character reversal tested.
- **Test plan:** unit table.
- **Sources:** thematic break syntax in `obsidian-inventory-11-editing-syntax.md` section 3 (verified); fire-on-third-character proposal.
- **Baseline:** [~] Partly built. The divider rule fires on the third character and never on mixed characters (`packages/core/src/blocks/autoformat/index.ts`, `packages/core/tests/autoformat.test.ts`). Checked at commit 02520e00.
- **Arabic and RTL:** no direction-specific behavior.

### BLK-126 Inline marks input rules

- **Parent / sub-features:** BLK-120. Children: BLK-021 (inline marks).
- **What it does:** typing the closing delimiter of a pair wraps the enclosed text in the matching mark: `**bold**`, `*italic*` or `_italic_`, `~~strike~~`, `` `code` ``.
- **Rules and edge cases:**
  1. The rule fires on the closing delimiter only when a matching opener exists earlier in the same block with non-whitespace between.
  2. `**` never fires as two `*` italic rules; the longest delimiter wins (registry order, BLK-120 rule 5).
  3. Delimiters inside words with intra-word letters on both sides (`a*b*c`) do not fire (flanking rule, proposal aligned with CommonMark).
  4. `__underline__` does not auto-format; underline stays a toolbar and shortcut mark (proposal, because `__` collides with heavy Markdown emphasis habits).
  5. The delimiters are consumed; the caret sits after the closing mark.
  6. Marks never span blocks; an unmatched opener at block end stays literal.
- **Data:** marks on rich text runs (BLK-020, BLK-021).
- **API and events:** rule id `inline-marks`.
- **UI:** none beyond the mark.
- **Repo placement:** core `packages/core/src/blocks/autoformat/inline-marks.ts` (new), tests in `packages/core/tests/autoformat.test.ts` (new).
- **Dependencies:** BLK-003, BLK-020, BLK-021, BLK-120.
- **Acceptance:**
  - [ ] Flanking rule fixtures (both directions) tested.
  - [ ] Longest-delimiter test.
  - [ ] Cross-block non-fire tested.
- **Test plan:** unit fixtures mirroring CommonMark emphasis cases, subset documented in the test file.
- **Sources:** emphasis syntax in `obsidian-inventory-11-editing-syntax.md` section 3 (verified); flanking details follow CommonMark, general knowledge, pinned by fixtures.
- **Baseline:** [~] Partly built. Bold, italic, strike and code wrapping, longest-delimiter and intra-word rules are in `packages/core/src/blocks/autoformat/index.ts` and tested in `packages/core/tests/autoformat.test.ts`. Checked at commit 02520e00.
- **Arabic and RTL:** flanking logic uses Unicode letter classes, so Arabic letters count as letters for intra-word detection.

### BLK-127 Equation input rule

- **Parent / sub-features:** BLK-120. Children: BLK-027 (inline equation), BLK-046 (equation block).
- **What it does:** `$$` on an empty block creates an equation block; `$...$` inline creates an inline equation when the closing `$` is typed.
- **Rules and edge cases:**
  1. `$$` plus Enter on an empty block creates the equation block; `$$` mid-text stays literal.
  2. Inline `$` fires only when the enclosed text contains no newline (blocks are single-paragraph, so always true) and the opener is not preceded by a digit or a currency letter immediately, reducing false positives on prices like "$5 and $10" (proposal heuristic; both dollars stay literal when the text between parses as a number).
  3. Unknown TeX commands are kept as typed; the render shows a subtle "unknown command" underline without blocking the block (BLK-046 owns rendering errors).
  4. The consumed `$` characters never remain in the equation content.
- **Data:** equation source in block props (BLK-046) or run props (BLK-027).
- **API and events:** rule id `equation`.
- **UI:** none beyond the transform.
- **Repo placement:** core `packages/core/src/blocks/autoformat/equation.ts` (new), tests in `packages/core/tests/autoformat.test.ts` (new).
- **Dependencies:** BLK-003, BLK-027, BLK-046, BLK-120.
- **Acceptance:**
  - [ ] Price false-positive heuristic tested ("$5 and $10" stays text).
  - [ ] Empty-block versus mid-text block rule tested.
  - [ ] Unknown command keeps text (test).
- **Test plan:** unit fixtures.
- **Sources:** math syntax presence in `obsidian-inventory-11-editing-syntax.md` section 4 (verified); heuristics proposal.
- **Baseline:** [~] Partly built. The equation rule creates an equation block (`packages/core/src/blocks/autoformat/index.ts`, `packages/core/tests/autoformat.test.ts`). Checked at commit 02520e00.
- **Arabic and RTL:** equations render LTR; Arabic-Indic digits inside equations follow the math setting, not the text numeral setting (proposal, documented with BLK-046).

### BLK-128 Link auto-format on paste and on space

- **Parent / sub-features:** BLK-120. Children: BLK-023 (links).
- **What it does:** a pasted URL over selected text wraps the text as a link; typing space or Enter after a bare URL linkifies it.
- **Rules and edge cases:**
  1. Paste-over-selection fires only when the clipboard is a single URL (trimmed, scheme http or https); otherwise the paste is normal (BLK-100).
  2. Auto-link on space or Enter requires a recognized scheme (`http://`, `https://`) or a `www.` prefix; bare domains without a scheme do not linkify (proposal, avoiding false positives like "note.txt").
  3. Trailing punctuation (`.`, `,`, `)`, `!`, `?`) is excluded from the link target; balanced closing parentheses inside the URL stay (proposal rule with fixtures).
  4. The linkify transform is one undo step (BLK-129).
  5. Auto-link never fires inside code blocks, inline code or existing links.
- **Data:** link mark on runs (BLK-023).
- **API and events:** rule id `link`.
- **UI:** none beyond the link styling.
- **Repo placement:** core `packages/core/src/blocks/autoformat/link.ts` (new), tests in `packages/core/tests/autoformat.test.ts` (new).
- **Dependencies:** BLK-003, BLK-023, BLK-100, BLK-120.
- **Acceptance:**
  - [ ] Trailing punctuation fixtures (including Wikipedia-style URLs with parentheses) tested.
  - [ ] Paste-over-selection guard cases tested.
  - [ ] Non-fire contexts tested.
- **Test plan:** unit fixtures.
- **Sources:** proposal; auto-linking exists as a concept in `obsidian-inventory-11-editing-syntax.md` section 4 (bare link syntax verified).
- **Baseline:** [ ] new.
- **Arabic and RTL:** URLs are LTR runs inside RTL text (BLK-117 same rule); linkify boundaries never split an Arabic word.

### BLK-129 Auto-format reversal and undo window

- **Parent / sub-features:** BLK-039 (undo), BLK-120. Children: none.
- **What it does:** the first Backspace after an auto-format transform undoes the transform and restores the typed trigger text; Ctrl/Cmd+Z does the same while the transform is the newest undo step.
- **Rules and edge cases:**
  1. The reversal window lasts until the next non-text action (click, arrow key, new block); after that the trigger text is gone and only block-level undo history remains (proposal).
  2. Reversal restores exact typed characters (BLK-125 rule 4), including the consumed trailing space or Enter.
  3. After reversal, the same trigger typed again does not re-fire within 2 seconds, so a user who wants the literal text is not trapped in a loop (proposal).
  4. Reversal is one atomic undo step with the transform: undo of the reversal reapplies the transform.
  5. Every rule family inherits this behavior from the engine; family entries note only differences (none so far except BLK-125 rule 4).
- **Data:** reversal metadata attached to the transform transaction (BLK-030).
- **API and events:** emits `editor.autoformat.reverted`.
- **UI:** none; the restored text simply appears.
- **Repo placement:** core `packages/core/src/blocks/autoformat/reversal.ts` (new), tests in `packages/core/tests/autoformat.test.ts` (new).
- **Dependencies:** BLK-030, BLK-039, BLK-120.
- **Acceptance:**
  - [ ] Backspace and Ctrl/Cmd+Z reversal paths tested for one block rule and one inline rule.
  - [ ] Re-fire suppression timing tested with a fake clock.
  - [ ] Undo-of-reversal atomicity tested.
- **Test plan:** unit with fake clock; UI key-sequence test.
- **Sources:** proposal; reversal exists as a behavior in common editors, not in cited research.
- **Baseline:** [~] Partly built. Reversal restores the exact typed characters (`packages/core/tests/autoformat.test.ts`); the undo interaction is not tested. Checked at commit 02520e00.
- **Arabic and RTL:** reversal restores logical text; Backspace in RTL deletes the logically previous character (platform behavior, not reimplemented).

### BLK-130 Smart punctuation (opt-in)

- **Parent / sub-features:** BLK-120. Children: none.
- **What it does:** optionally converts straight quotes to typographic quotes, double hyphens to an en dash, and three dots to an ellipsis as the user types.
- **Rules and edge cases:**
  1. Off by default (BLK-120 rule 4), because it changes stored text in ways code-minded users do not expect.
  2. Never fires inside code blocks, inline code, URLs or equations.
  3. Quote direction is decided by the preceding character class (opening after whitespace or opening punctuation, closing otherwise); fixtures pin the decisions.
  4. Conversion changes stored text (not just display), so export shows the typographic characters; this is stated in the setting's description (proposal).
  5. Reversal follows BLK-129.
- **Data:** preference boolean in `editor_prefs.autoformat.smartPunctuation`.
- **API and events:** rule id `smart-punctuation`.
- **UI:** settings toggle with the storage caveat.
- **Repo placement:** core `packages/core/src/blocks/autoformat/smart-punctuation.ts` (new), tests in `packages/core/tests/autoformat.test.ts` (new).
- **Dependencies:** BLK-003, BLK-120, BLK-129.
- **Acceptance:**
  - [ ] Quote direction fixtures tested.
  - [ ] Non-fire contexts tested.
  - [ ] Default-off asserted.
- **Test plan:** unit fixtures.
- **Sources:** proposal; smart quotes listed as advanced formatting in `obsidian-inventory-11-editing-syntax.md` section 4 (Obsidian's setting verified to exist; our rules ours).
- **Baseline:** [~] Partly built. Smart punctuation is off by default and replaces quotes and ellipsis when enabled (`packages/core/tests/autoformat.test.ts`). Checked at commit 02520e00.
- **Arabic and RTL:** Arabic quotes use the same corner shapes as European quotes by default; guillemets are not auto-inserted (proposal, because usage varies by country).

### BLK-131 Auto-numbered list renumbering

- **Parent / sub-features:** BLK-041, BLK-122. Children: none.
- **What it does:** numbered lists display correct numbers as items are inserted, moved or deleted; the stored start value is the only stored number.
- **Rules and edge cases:**
  1. Display numbers are computed from position and the start value; item content never stores its number.
  2. A nested list restarts at its own start value; sibling lists in different parents are independent.
  3. Moving an item across parents updates both displays immediately.
  4. Legal-style nested numbering (1.1, 1.1.1) is a per-list display option, off by default (proposal).
  5. Starting numbers above 999 are allowed; display width adapts without covering text (visual rule).
- **Data:** start value and numbering style in list props (BLK-041).
- **API and events:** none.
- **UI:** computed numbers rendered by the list component.
- **Repo placement:** core `packages/core/src/blocks/list-numbering.ts` (new), tests `packages/core/tests/list-numbering.test.ts` (new).
- **Dependencies:** BLK-004, BLK-041, BLK-122.
- **Acceptance:**
  - [ ] Insert, move and delete renumbering tested.
  - [ ] Nested restart and independence tested.
  - [ ] Legal-style option tested.
- **Test plan:** unit; visual test for wide numbers.
- **Sources:** proposal; ordered list behavior in `obsidian-inventory-11-editing-syntax.md` section 3 (syntax verified).
- **Baseline:** [ ] new.
- **Arabic and RTL:** numbers render on the right in RTL lists; numeral glyphs follow LAN-006 (Arabic-Indic digits optional), while the stored start value is always an ASCII integer.

### BLK-132 Arabic input rules

- **Parent / sub-features:** BLK-120, BLK-122. Children: none.
- **What it does:** Arabic-typing users get the same one-keystroke transforms: Arabic digits and the Arabic comma work in list triggers, and Arabic callout aliases exist.
- **Rules and edge cases:**
  1. `١.` or `١)` plus space creates a numbered item starting at 1; Arabic-Indic digits in the start marker map to their values (٢. starts at 2). Storage stays ASCII (BLK-131 rule).
  2. `[×]` with the Arabic multiplication sign is not a todo trigger; todo triggers stay `[ ]` and `[x]` (proposal, to keep one storage form).
  3. Arabic callout aliases (for example `> [!ملاحظة]` for note) fire the same callout types as BLK-123; the alias list is data in one locale file and stored canonically as the English type (proposal; alias list reviewed by a native reader with DBS-125's fixtures).
  4. Arabic triggers follow the same empty-block and reversal rules as their English counterparts.
  5. The tatweel character (ـ) never participates in any trigger.
- **Data:** alias list in `packages/core/src/blocks/autoformat/ar-aliases.ts` (new); stored forms unchanged.
- **API and events:** rule ids shared with the base families (`list`, `callout`).
- **UI:** none beyond the transforms.
- **Repo placement:** core alias module and rule extensions, tests `packages/core/tests/autoformat-ar.test.ts` (new) with Arabic fixtures.
- **Dependencies:** BLK-108, BLK-120, BLK-122, BLK-123, BLK-131, LAN-006.
- **Acceptance:**
  - [ ] Arabic digit start markers tested for ١, ٢ and ١٠.
  - [ ] Alias firing and canonical storage tested.
  - [ ] Tatweel non-participation tested.
- **Test plan:** unit fixtures; native-reader review of the alias list before the proposal marks clear.
- **Sources:** proposal; no research file documents Arabic input rules, so the alias list is original and marked for review.
- **Baseline:** [ ] new.
- **Arabic and RTL:** this entry is the Arabic typing contract for auto-format.

### BLK-133 To-do state cycling input rule

- **Parent / sub-features:** BLK-041, BLK-122. Children: none.
- **What it does:** at the start of a to-do item's text, typing `[x]` or `[/]` plus space toggles the item's state without leaving the keyboard.
- **Rules and edge cases:**
  1. `[x] ` fires only at the start of an existing to-do item and toggles it checked, consuming the marker; `[/] ` toggles the in-progress state if the to-do block supports three states (BLK-041 decides; `[unverified]` until upgraded).
  2. On a non-todo block the markers stay literal text (the list rule BLK-122 handles creation instead).
  3. Reversal follows BLK-129 and restores the marker and prior state.
  4. Firing on a checked item with `[ ] ` unchecks it.
- **Data:** to-do state in block props (BLK-041).
- **API and events:** rule id `todo-state`.
- **UI:** checkbox state changes.
- **Repo placement:** core `packages/core/src/blocks/autoformat/todo-state.ts` (new), tests in `packages/core/tests/autoformat.test.ts` (new).
- **Dependencies:** BLK-003, BLK-041, BLK-120, BLK-122, BLK-129.
- **Acceptance:**
  - [ ] Toggle both directions tested.
  - [ ] Non-todo non-fire tested.
  - [ ] Reversal restores prior state (test).
- **Test plan:** unit table.
- **Sources:** proposal; task list syntax in `obsidian-inventory-11-editing-syntax.md` section 3 (verified).
- **Baseline:** [ ] new.
- **Arabic and RTL:** markers are ASCII and direction-neutral.
