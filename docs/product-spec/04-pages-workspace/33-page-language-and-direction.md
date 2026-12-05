# 04.33 Page language and text direction

**Status:** reachable - `packages/core/src/pages/direction.ts` exists and the import graph reaches it; `packages/core/tests/pages-direction.test.ts` imports it; not driven in a browser.

Per page language and direction: how a page decides right to left or left to right, mixed text, numerals, spellcheck and hyphenation. Lane 13 owns interface language and lane 24 regional content; this file owns the page level settings and detection rules.

Research: `../research/obsidian-inventory-11-editing-syntax.md` (text direction setting), `../research/notion-inventory-02-blocks.md` (text blocks), `../research/appflowy-inventory-11-settings.md` (document direction setting). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `apps/web/app/globals.css` `.prose-hub` (line 836) has no direction rules. Direction comes from the document root and is not set per page or per block.

### PGS-440 [ ] Page direction setting

- **Parent / sub-features:** parent PGS-440. Children .1 modes, .2 default, .3 override.
- **What it does:** A page has a direction mode: auto, left to right or right to left.
- **Rules and edge cases:**
  1. Auto sets the page direction from the first strong character of the title, else the interface language direction.
  2. Left to right and right to left force the page direction.
  3. The setting is stored on the page and defaults come from the workspace default (PGS-121).
  4. Changing the mode applies at once and keeps the scroll position.
  5. The title, properties strip and breadcrumbs follow the page direction; the sidebar follows the interface direction.
  6. Lists, quotes and callouts inherit the page direction unless a block has its own.
  7. The mode is shown in the page menu with the current effective direction in words.
  8. An export writes the direction as the dir attribute or a front matter key.
- **Data:** `pages.direction` values auto, ltr, rtl. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/pages/[id]` with `{direction}`; emits `page.direction.changed`.
- **UI:** a direction menu in the page menu.
- **Repo placement:** `apps/web/src/components/pages/PageDirection.tsx` (new), `packages/core/src/pages/direction.ts` (new).
- **Dependencies:** PGS-121.
- **Acceptance:**
  - [ ] Auto uses the first strong character.
  - [ ] Sidebar follows the interface.
  - [ ] Export keeps direction.
- **Test plan:** direction resolution table test.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our direction rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** This entry is the direction setting itself; labels are Arabic and English.

### PGS-441 [ ] Per block direction

- **Parent / sub-features:** parent PGS-440. Children .1 auto, .2 manual, .3 mixed.
- **What it does:** Each text block can resolve its own direction.
- **Rules and edge cases:**
  1. By default a text block uses auto direction from its first strong character, so an English paragraph in an Arabic page reads left to right.
  2. A manual override on a block is available from the block menu and stores ltr or rtl.
  3. A block with no strong characters, such as numbers, uses the page direction.
  4. Alignment follows direction: text aligns to the start side unless a block alignment is set.
  5. An explicit alignment of left or right is stored as start or end when direction can change, with a preference for logical values.
  6. Code blocks are always left to right and their content never mirrors.
  7. Tables take the table direction from the page and each cell resolves its own text direction.
  8. A list nest indentation uses the block direction.
- **Data:** `blocks.direction` nullable. New migration, number assigned at implementation.
- **API and events:** block patch field `direction`.
- **UI:** a block menu item.
- **Repo placement:** `packages/core/src/pages/block-direction.ts` (new).
- **Dependencies:** PGS-440.
- **Acceptance:**
  - [ ] Auto uses the first strong character.
  - [ ] Code is always left to right.
  - [ ] Alignment stores logical values.
- **Test plan:** mixed block fixtures.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our direction rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The first strong character rule follows Unicode bidi classes.

### PGS-442 [ ] Mixed script text and isolates

- **Parent / sub-features:** parent PGS-440. Children .1 isolates, .2 punctuation, .3 numbers.
- **What it does:** Mixed Arabic and Latin text keeps its order and punctuation.
- **Rules and edge cases:**
  1. Inline runs of the opposite direction are wrapped in bidi isolates when the editor inserts links, mentions or tags.
  2. Punctuation at the boundary between runs takes the direction of the paragraph, and the editor shows the logical caret position.
  3. Digits stay as typed; a setting converts display digits between Western and Arabic Indic without changing stored text.
  4. Phone numbers, versions and identifiers are kept in order using isolates when pasted from a known pattern.
  5. The caret moves in visual order for arrow keys and in logical order for selection by word.
  6. Backspace removes one logical character, with combining marks removed together with their base letter.
  7. Copy keeps the logical text and not visual order.
  8. A test set of 30 mixed strings is part of the suite.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/pages/bidi.ts` (new).
- **Dependencies:** PGS-440.
- **Acceptance:**
  - [ ] Copy keeps logical order.
  - [ ] Digits display setting does not change stored text.
  - [ ] 30 string fixture set passes.
- **Test plan:** fixture set; caret movement test.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our direction rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Combining marks such as Arabic diacritics are removed with their base in one backspace.

### PGS-443 [ ] Page language tag

- **Parent / sub-features:** parent PGS-440. Children .1 tag, .2 spellcheck, .3 hyphenation.
- **What it does:** A page has a language that drives spellcheck, hyphenation and quotes.
- **Rules and edge cases:**
  1. The language tag is a BCP 47 code chosen from a list, default from the workspace.
  2. The tag sets the lang attribute on the page and the spellcheck dictionary.
  3. A block can override the language, shown as a small label while the caret is in it.
  4. Automatic hyphenation is off by default and uses the page language when on.
  5. Smart quotes use the language rules, with Arabic using the guillemet style only when chosen.
  6. Changing the tag does not change text.
  7. Pages with no tag use the workspace language.
  8. Export carries the lang attribute.
- **Data:** `pages.lang`, `blocks.lang`. New migration, number assigned at implementation.
- **API and events:** page and block patches.
- **UI:** a language menu.
- **Repo placement:** `apps/web/src/components/pages/PageLanguage.tsx` (new).
- **Dependencies:** PGS-440.
- **Acceptance:**
  - [ ] The lang attribute is set.
  - [ ] Block override shows a label.
  - [ ] Hyphenation is off by default.
- **Test plan:** attribute test; spellcheck lang test.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our direction rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Arabic dialect tags such as ar-EG are accepted and fall back to ar for spellcheck.

### PGS-444 [ ] Numerals and dates in a page

- **Parent / sub-features:** parent PGS-440. Children .1 digits, .2 calendar, .3 format.
- **What it does:** Dates and numbers in properties follow the person's display choices.
- **Rules and edge cases:**
  1. Digit display has three modes: Western, Arabic Indic and follow locale.
  2. The calendar display has Gregorian and Hijri modes, with the stored value always Gregorian.
  3. A date property shows both when the person turns on the secondary calendar.
  4. Sort and filter always use the stored Gregorian value.
  5. Number grouping and decimal separators follow the locale and are not stored.
  6. Free text typed by a person is never rewritten by digit display.
  7. Hijri date display uses a documented calculation method named in settings.
  8. A page can show a date in the formats short, long and relative.
- **Data:** `user_settings.digits`, `calendar`.
- **API and events:** settings patch.
- **UI:** a display settings section.
- **Repo placement:** `packages/core/src/pages/format-date.ts` (new).
- **Dependencies:** PGS-440.
- **Acceptance:**
  - [ ] Stored value is Gregorian.
  - [ ] Typed text is not rewritten.
  - [ ] The method is named.
- **Test plan:** format tests per mode.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our direction rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Hijri display names are Arabic; method name is shown.

### PGS-445 [ ] Direction aware layout of page chrome

- **Parent / sub-features:** parent PGS-440. Children .1 header, .2 panels, .3 icons.
- **What it does:** Page chrome mirrors correctly.
- **Rules and edge cases:**
  1. The page header, breadcrumbs, property strip and action buttons use logical start and end properties.
  2. Side panels dock to the inline end side for the interface direction.
  3. Icons that imply direction, such as back, forward, indent and send, mirror; icons that do not, such as search and check, do not.
  4. A mirrored icon list is a constant with a test.
  5. The scroll bar and resize handles follow the document direction.
  6. Number inputs and code stay left to right inside RTL forms.
  7. Keyboard arrows follow the visual direction in horizontal controls.
  8. A pseudo RTL test mode flips all chrome for QA.
- **Data:** none.
- **API and events:** none.
- **UI:** mirrored chrome.
- **Repo placement:** `apps/web/src/lib/rtl-icons.ts` (new).
- **Dependencies:** PGS-440.
- **Acceptance:**
  - [ ] Mirror list has a test.
  - [ ] Panels dock by logical side.
  - [ ] Pseudo RTL mode exists.
- **Test plan:** visual snapshot in both directions.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our direction rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Verified with a native reader on the reference screens.
