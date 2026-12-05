# 02.02 Rich text and inline content

**Status:** reachable - `apps/web/app/notes/page.tsx` exists and the import graph reaches it; `packages/core/tests/notes.test.ts` imports it; not driven in a browser.

Text inside a block is an array of runs. Marks (bold, link, mention) are attributes on runs, never nested HTML. Inline objects (mentions, dates, equations) are runs with a `ref` instead of plain text.

Research credit: AppFlowy evidence labels below come from the AppFlowy research inventory (chunk 1 and supplement), built from AppFlowy's public guides, changelog and READMEs. **verified** means seen on an official source, **proposal** means an inference, **unknown** means not found. No AppFlowy code was read or copied. Learning HUB acceptance criteria are our own requirements, not claims about any other product.

### BLK-020 [ ] Rich text run model

Source: Notion (rich text objects), AppFlowy (attributed text ranges; storage shape is proposal, not verified), Obsidian (Markdown inline syntax, for export)
Priority: P0 Effort: M Depends on: BLK-001
Existing code: none
Summary: `text` is `Run[]`. A run is `{ t: string, m?: Marks, ref?: InlineRef }`. Adjacent runs with equal marks merge. An inline object is a run with `t` set to a single placeholder character (U+FFFC) and a `ref`, so cursor movement and selection treat it as one character.
Data model:

- `Marks`: `b`, `i`, `u`, `s` (strike), `code`, `sup`, `sub`, `color`, `bg`, `href`, `lang` (per-run language hint for mixed Arabic and English text).
- `InlineRef`: `{ kind: 'page' | 'block' | 'date' | 'person' | 'equation' | 'reminder' | 'emoji' | 'footnote', ... }`.
- Normalization function `normalizeRuns` is idempotent: merges equal neighbors, drops empty runs, sorts mark keys.
  UX: users never see runs. They see text that keeps its formatting through edits, splits, merges and paste.
  Acceptance:
- `normalizeRuns(normalizeRuns(x))` equals `normalizeRuns(x)` for 10,000 fuzzed inputs.
- Splitting a run at the cursor and joining it back gives the original run array.
- An inline object counts as exactly one character in selection offsets and in `Backspace` behavior (one press removes it).
  Sub-features:
- [ ] BLK-020.1 Types and zod schema for runs, marks and refs in `packages/core/src/blocks/text.ts`.
- [ ] BLK-020.2 Operations: `insertText`, `deleteRange`, `applyMark`, `removeMark`, `splitAt`, `joinRuns`, all pure and tested.
- [ ] BLK-020.3 Offsets: UTF-16 offsets for DOM, code point offsets for storage, with conversion tests on emoji and Arabic combining marks.
  - [ ] BLK-020.3.1 Grapheme-aware cursor movement (use `Intl.Segmenter`) so one family emoji is one step.
- [ ] BLK-020.4 `toPlainText(runs)` for search, previews and aria labels.

### BLK-021 [ ] Inline marks: bold, italic, underline, strikethrough, inline code

Source: Notion, Obsidian, AppFlowy (markdown-style shortcuts and a selection toolbar, verified)
Priority: P0 Effort: S Depends on: BLK-020
Existing code: `apps/web/app/notes/page.tsx` has a bold button that wraps Markdown asterisks.
Summary: Toggle marks on a selection with the toolbar or keys. Typing the Markdown form (`**x**`, `*x*`, `~~x~~`, `` `x` ``) converts live and undo reverts the conversion first.
UX: Cmd/Ctrl+B, I, U, Shift+S for strike, E for code. Toggling over a mixed selection (part bold, part not) applies bold to all, a second press removes it.
Acceptance:

- Mixed selection toggle follows the rule above in both directions.
- Typing `**word**` yields bold "word" with the asterisks removed, and one Undo restores the raw text.
- Marks survive Enter in the middle of a bold run (both halves stay bold).
  Sub-features:
- [ ] BLK-021.1 Mark toggle command with mixed-selection rule.
- [ ] BLK-021.2 Live Markdown conversion for each mark, with undo-restores-raw.
- [ ] BLK-021.3 Mark exclusivity: inline code clears color and bg inside the run, matching how code spans look.
- [ ] BLK-021.4 Keyboard shortcuts registered through the existing shortcut override store (`apps/web/src/lib/shortcut-overrides.ts`) so users can rebind them.

### BLK-022 [ ] Text color and highlight

Source: Notion (colors), AppFlowy (text and background color in toolbar and slash menu; expanded palette with custom colors, verified)
Priority: P1 Effort: M Depends on: BLK-020, MKT area tokens
Existing code: none
Summary: Color marks store a token name, not a hex value, so text color follows the active design system and stays readable in light and dark. A custom hex is allowed and is checked for contrast.
Data model: `color` and `bg` are either a token key (`red`, `coral`, `green`, `blue`, `purple`, `gray`, `yellow`, `brown`, `pink`, `orange`) or `#rrggbb`. Each token key maps to a pair of values per theme in `--hub-mark-*` variables.
UX: a color grid with a "Recent" row, a "Default" reset, and a custom field. A warning chip appears when a custom color has under 3:1 contrast against the page surface in the current theme.
Acceptance:

- Switching theme from light to dark changes the rendered token color and never produces text under 4.5:1 for token colors (the contrast test enforces it for each palette).
- A custom color survives reload and sync.
- Export to Markdown writes `<span style="color:...">` only when the user chose "keep colors", otherwise drops color.
  Sub-features:
- [ ] BLK-022.1 Token palette in `globals.css` per theme, with the contrast test extended to cover mark tokens.
- [ ] BLK-022.2 Picker UI with recent colors stored locally.
- [ ] BLK-022.3 Custom hex input with contrast warning (AppFlowy proposal: store as a style attribute, our choice is token-first).
- [ ] BLK-022.4 Block-level background color (callouts, toggles, table cells), same token rules.

### BLK-023 [ ] Links with auto title and convert

Source: Notion (paste link menu: mention, bookmark, embed), AppFlowy (auto-fill link name from URL, convert between mention and bookmark, linked images as buttons, all verified)
Priority: P1 Effort: M Depends on: BLK-020, BLK-051
Existing code: none
Summary: Pasting a URL over selected text links the text. Pasting a bare URL offers: keep as link, convert to bookmark card, convert to embed, convert to page mention when it points at one of the user's pages.
Data model: `href` mark with optional `title` cache. The paste menu records no data until chosen.
UX: a small inline popover under the pasted URL with four choices, dismissed by typing. Empty link name falls back to the URL text.
Acceptance:

- A bare URL paste shows the popover with the four choices (embed only when the host is on the embed allowlist, BLK-053).
- Choosing "bookmark" replaces the paragraph with a bookmark block and the original URL is kept in props.
- A link to the app's own page URL offers "mention" first.
- `javascript:` and `data:` hrefs are rejected at parse time and at render time.
  Sub-features:
- [ ] BLK-023.1 Link mark editor popover: edit text, edit URL, open, copy, remove.
- [ ] BLK-023.2 Paste menu with the four conversions.
- [ ] BLK-023.3 Scheme allowlist (`http`, `https`, `mailto`, `tel`, app-internal) and tests with hostile inputs.
- [ ] BLK-023.4 Title fetch for bookmarks goes through the existing guarded fetch (SSRF-safe, no private ranges). Never fetch from the client directly.

### BLK-024 [ ] Page mention and block mention

Source: Notion (@ mention, link to page), Obsidian (`[[Page]]`, `[[Page#Heading]]`, `[[Page^block]]`), AppFlowy (three triggers `@`, `[[`, `+` open a recent-pages picker; a mention links without adding to the tree while "new sub page" adds a child, verified)
Priority: P0 Effort: M Depends on: BLK-020, PGS tree, BLK-002
Existing code: `wikilinkParse` and `extractBacklinks` in `packages/core/src/notes.ts` handle the string form.
Summary: Three triggers (`@`, `[[`, `+` at the start of a word) open one picker listing recent pages and a search. Selecting inserts a page ref run. The picker has a "Create page" row and a "Create sub-page" row, and the difference is explicit: a plain mention does not touch the page tree, a sub-page adds a child.
Data model: `ref: { kind: 'page', pageId, alias? }` and `{ kind: 'block', pageId, blockId }` for block links. Backlinks are derived from refs through an index table (KNW area).
UX: the ref shows the live page title and icon, follows renames, and shows a deleted-page state with strike-through. `Alt+Enter` on a ref opens it in a side panel.
Acceptance:

- Renaming a page updates every mention display without editing the referencing blocks.
- Deleting a page turns mentions into a "deleted page" chip, and restoring from trash restores the title.
- `[[` typed in a table cell opens the same picker.
- The picker finds a page by Arabic title (normalization removes diacritics and unifies alef forms).
  Sub-features:
- [ ] BLK-024.1 Trigger handling for `@`, `[[`, `+` with escape to cancel.
- [ ] BLK-024.2 Picker with recents, search, create page, create sub-page.
  - [ ] BLK-024.2.1 Arabic-aware search normalization shared with the global search.
- [ ] BLK-024.3 Page ref and block ref runs and their render components.
- [ ] BLK-024.4 Heading link form `[[Page#Heading]]` resolved by heading text with fallback to the page when the heading is gone.
- [ ] BLK-024.5 Side-panel open (`Alt+Enter`).

### BLK-025 [ ] Date mention and reminder

Source: Notion (@date, reminder), AppFlowy (`@` date picker or `/date`, optional time, click to edit; reminder via `@` or `/reminder` with presets, delivered through the notification bell, verified)
Priority: P1 Effort: M Depends on: BLK-020, existing notifications
Existing code: `packages/core/src/reminders`, `packages/core/src/notification-center`, `NotificationBell.tsx`
Summary: A date run holds an ISO date and an optional time and timezone. A reminder is a date run that also registers a notification in the existing notification center.
Data model: `ref: { kind: 'date', start, end?, tz?, hasTime }` and `{ kind: 'reminder', at, tz, done?: boolean, notificationId }`.
UX: typing `@today`, `@tomorrow`, `@next monday` or `@2026-12-01` resolves; clicking a date opens the picker. A reminder run shows a bell glyph and strikes through when marked done. Ranges (`start` to `end`) render as `Dec 1 to Dec 3`.
Acceptance:

- Natural phrases resolve relative to the user's timezone (Africa/Cairo for the owner) and the Hijri calendar display can be switched on in settings.
- A reminder 2 minutes in the future fires one notification, and editing the time reschedules rather than duplicating.
- Deleting the run cancels the notification.
- Dates survive timezone change of the device: an all-day date stays on the same calendar day.
  Sub-features:
- [ ] BLK-025.1 Natural language date parser in core (English and Arabic phrases) with a test table of at least 60 phrases.
- [ ] BLK-025.2 Date picker popover with time, range and timezone.
- [ ] BLK-025.3 Reminder registration and cancellation through the notification center.
- [ ] BLK-025.4 Hijri display option.
- [ ] BLK-025.5 Dates feed the planner: a date run in a task note appears as a due-date suggestion (LRN area).

### BLK-026 [ ] Person mention

Source: Notion (@person), AppFlowy (`@` plus name or email; an opt-in notify control exists, and the sources do not say which channel it gates, so we do not copy that ambiguity)
Priority: P2 Effort: M Depends on: BLK-020, COL area (members)
Existing code: none. Online identity exists (`OnlineIdentityLabel.tsx`).
Summary: Mention a member of a shared workspace or room. Notification behavior is explicit in our design: mentioning someone creates an in-app notification for them always; push and email are separate opt-ins in their own settings, never forced by the sender.
Data model: `ref: { kind: 'person', userId }`, never an email address (avoids leaking emails into page text).
UX: the picker lists members of the page's share scope only. Mentioning someone who cannot open the page shows a prompt "They cannot see this page. Share it?" and does not notify until shared.
Acceptance:

- The picker never lists people outside the page's audience.
- No notification is created for a person who cannot access the page.
- A person's notification settings can mute mentions without the sender knowing (no read receipts).
  Sub-features:
- [ ] BLK-026.1 Member picker bound to share scope.
- [ ] BLK-026.2 In-app mention notification with link to the block.
- [ ] BLK-026.3 Per-user notification channel settings for mentions.
- [ ] BLK-026.4 Share-prompt flow for out-of-scope mentions.

### BLK-027 [ ] Inline equation

Source: Notion (inline equation), Obsidian (`$...$`), AppFlowy (TeX typed, select, "Create Equation"; popup editor; inline math markdown, verified)
Priority: P1 Effort: M Depends on: BLK-020
Existing code: `apps/web/src/ui/Markdown.tsx` renders KaTeX from Markdown. `katex` is a dependency.
Summary: An inline equation is a ref run holding a TeX string, rendered with KaTeX. Typing `$x^2$` converts on the closing dollar. Selecting text and choosing "Equation" wraps it.
Data model: `ref: { kind: 'equation', tex }`. Rendered output is cached by hash of `tex`.
UX: click opens a small editor with a live preview and error text under it. Arrow keys move over the run as one character.
Acceptance:

- Invalid TeX shows an inline error and keeps the source, never an empty run.
- KaTeX runs with `trust: false` and a macro limit, so a hostile equation cannot loop or fetch.
- Export writes `$...$`, import reads it back to a run.
  Sub-features:
- [ ] BLK-027.1 Run type, renderer and editor popover.
- [ ] BLK-027.2 `$...$` live conversion with escape for a literal dollar (`\$`).
- [ ] BLK-027.3 KaTeX safety settings test (macro expansion cap, `trust` off).
- [ ] BLK-027.4 Arabic math notation option (right-to-left rendering of the equation container, with digits kept per user setting).

### BLK-028 [ ] Emoji picker and shortcodes

Source: Notion, AppFlowy (colon trigger, recents, verified)
Priority: P2 Effort: S Depends on: BLK-020
Existing code: none
Summary: `:smile` opens a filtered list. Selection inserts the Unicode character as plain text, not a ref, so exports stay portable.
UX: arrows to move, Enter to insert, Escape to keep the literal text. Skin tone preference is remembered. Recents row of 16.
Acceptance:

- Typing `:smi` shows at least `smile` and `smiling` entries within 50 ms.
- Arabic keyword search finds emoji by Arabic names where the dataset provides them.
- Inserted emoji is one grapheme and one cursor step.
  Sub-features:
- [ ] BLK-028.1 Emoji dataset bundled locally (no network), with a license note.
- [ ] BLK-028.2 Picker UI, recents and skin tone memory.
- [ ] BLK-028.3 Shortcode trigger with escape.

### BLK-029 [ ] Footnotes and inline comments anchor

Source: Obsidian (footnotes `[^1]`), Notion (inline comments), AppFlowy (inline comments exist in the collaboration chunk of the research, verified there)
Priority: P2 Effort: M Depends on: BLK-020, COL comments
Existing code: none
Summary: Two inline anchors share one mechanism: a ref run (footnote) and a range mark (`comment` with a thread id). Footnote content lives in a child block of a footnotes section at the page end, so it is searchable and editable like any block.
Data model: footnote `ref: { kind: 'footnote', id }` plus a `footnote` block (BLK-072). Comment mark `m.cmt = threadId`.
UX: clicking a footnote number scrolls to the entry with a back arrow. Comment ranges show a faint highlight and open the thread on click.
Acceptance:

- Footnotes renumber by order of appearance after a move or delete.
- Deleting the anchor text of a comment keeps the thread and marks it "text removed".
- Export to Markdown writes `[^n]` and the definition block.
  Sub-features:
- [ ] BLK-029.1 Footnote ref and renumbering.
- [ ] BLK-029.2 Footnotes section auto-created and removed when empty.
- [ ] BLK-029.3 Comment range mark and its anchoring through edits (range tracking under insert and delete).

## Research input

`../research/obsidian-inventory-11-editing-syntax.md` (Obsidian editing and Markdown syntax) informs BLK-020 to BLK-029 and the Markdown shortcuts. Generic repeated formatting earns no unique credit here. The researcher did no render execution and parser versions are unverified, so syntax behaviors are proposals until tested against our own parser.
