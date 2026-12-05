# 06.166 Page designer: a template the user picks that has been removed

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The template gallery is DSG-12500 and page templates are DSG-3900. Pages are written through `packages/db/src/repos/canvas.ts`.

### DSG-16600 A template the user picks that has been removed

- **Parent / sub-features:** child of DSG-12500, children DSG-16600.1 (the pick), DSG-16600.2 (the page), DSG-16600.3 (limits)
- **What it does:** Keeps a pick from a template that is no longer there from making an empty page without saying so.
- **Rules and edge cases:**
  - 1. A template removed before the user picks it leaves the gallery without it and the app never shows a dead tile.
  - 2. The app says in one line that the template is gone and the app never opens an empty page for it.
  - 3. The app never puts the user on a page they did not ask for.
  - 4. The app keeps the other templates in the gallery and the app never reloads it for one removal.
  - 5. The app never counts a pick that failed.
  - 6. The app keeps a page the user already made from that template and the app never removes it, on the rule in DSG-3900.
  - 7. The app never shows a line about a template's publisher.
- **Data:** none.
- **API and events:** the pick endpoint refuses a removed template.
- **UI:** the template gallery; states: available, removed.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, template gallery (path unknown at 37105ab).
- **Dependencies:** DSG-12500, DSG-3900.
- **Acceptance:**
  - [ ] Dead tile not shown.
  - [ ] One line shown.
  - [ ] No empty page opened.
  - [ ] Gallery kept.
  - [ ] Existing pages kept.
- **Test plan:** unit (removed template), manual script (remove a template, then pick it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds pages at commit 37105ab and no rule covers a removed template.
- **Arabic and RTL:** Direction independent.

### DSG-16601 A page made from a template that changed later

- **Parent / sub-features:** child of DSG-16600, children DSG-16601.1 (the page), DSG-16601.2 (the template), DSG-16601.3 (limits)
- **What it does:** Keeps a page the user made from changing when its template is edited.
- **Rules and edge cases:**
  - 1. A page made from a template keeps its own blocks when the template is edited and the app never updates the page.
  - 2. The app never links the page to the template after it is made.
  - 3. The app keeps the user's own edits to the page and the app never writes over them.
  - 4. The app never shows a line about a template that changed.
  - 5. The app never offers to apply the template again in a message.
  - 6. The app never counts the page as a use of the template after it is made, on the rule in DSG-3900.
  - 7. The app keeps the page's own name and address and the app never renames it after the template.
- **Data:** pages written with their own blocks.
- **API and events:** none.
- **UI:** the page; states: made from a template, edited.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-16600, DSG-3900.
- **Acceptance:**
  - [ ] Page unchanged.
  - [ ] No link kept.
  - [ ] User edits kept.
  - [ ] No message sent.
  - [ ] Name and address kept.
- **Test plan:** unit (template edited), manual script (make a page, edit the template, open the page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a template edited after a page is made at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-16602 A template that needs a block the page cannot hold

- **Parent / sub-features:** child of DSG-16600, children DSG-16602.1 (the block), DSG-16602.2 (the page), DSG-16602.3 (limits)
- **What it does:** Keeps a page whole when its template holds a block the page's own limits refuse.
- **Rules and edge cases:**
  - 1. A template with a block the page cannot hold makes the page without that block and the app never fails the whole page.
  - 2. The app says in one line that a part of the template did not fit and the app never lists every block.
  - 3. The app keeps every block that does fit and their order.
  - 4. The app never adds a block the user's plan does not allow, on the rule in DSG-4900.
  - 5. The app never shows a broken block in the place of the refused one.
  - 6. The app never counts the refused block.
  - 7. The app never asks the user to upgrade to get the block.
- **Data:** pages and blocks written for what fits.
- **API and events:** the template pick writes only allowed blocks.
- **UI:** the page; states: whole template, partial template.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-16600, DSG-4900, DSG-7700.
- **Acceptance:**
  - [ ] Page made without the block.
  - [ ] One line shown.
  - [ ] Other blocks kept in order.
  - [ ] No broken block.
  - [ ] No upgrade asked.
- **Test plan:** unit (block over a limit), manual script (pick a template with a block the plan refuses).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a template block over a limit at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-16603 A template from another language

- **Parent / sub-features:** child of DSG-16600, children DSG-16603.1 (the text), DSG-16603.2 (the page), DSG-16603.3 (limits)
- **What it does:** Keeps a template's own language when it makes a page in the user's language.
- **Rules and edge cases:**
  - 1. A template's text stays as its author wrote it and the app never translates its blocks.
  - 2. The app sets the page's language from the user's own app and the app never takes the template's, on the rule in DSG-1700.
  - 3. The app keeps each block's own direction inside the page and the app never flips a block, on the rule in DSG-6300.
  - 4. The app never shows a line about a template's language.
  - 5. The app never asks the user to translate a template.
  - 6. The app keeps the template's numbers as typed and the app never converts them, on the rule in DSG-5600.
  - 7. The app never marks a page as translated from a template.
- **Data:** pages.language from the user's app.
- **API and events:** none.
- **UI:** the page; states: template text in another script.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-16600, DSG-1700, DSG-6300.
- **Acceptance:**
  - [ ] Template text unchanged.
  - [ ] Page language from the user.
  - [ ] Block directions kept.
  - [ ] No line shown.
  - [ ] Numbers unchanged.
- **Test plan:** unit (template language), manual script (pick a template written in another language).
- **Sources:** our design; `research/cldr-arabic-numbers-dates-bidi-04.md`.
- **Baseline:** `[ ]` no rule covers a template in another language at commit 37105ab.
- **Arabic and RTL:** A block written right to left keeps its direction inside a left to right page.

### DSG-16604 What a template pick never does

- **Parent / sub-features:** child of DSG-16600, children DSG-16604.1 (no overwrite), DSG-16604.2 (no report), DSG-16604.3 (limits)
- **What it does:** Keeps a pick from overwriting a page, spending a limit or reporting the user.
- **Rules and edge cases:**
  - 1. A pick never overwrites a page the user already has and the app never reuses its address.
  - 2. The app never counts a pick against a limit the user did not reach.
  - 3. The app never reports which templates a user picks and never counts picks per template.
  - 4. The app never tells a template's author that their template was used.
  - 5. The app never adds the author as a person on the page, on the rule in DSG-3100.
  - 6. The app never shows a line asking the user to share their page back.
  - 7. The help states in one sentence that a template makes a new page of the user's own.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-16600, DSG-3100.
- **Acceptance:**
  - [ ] Nothing overwritten.
  - [ ] Limits honest.
  - [ ] Nothing reported.
  - [ ] Author not told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (pick a template twice).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a pick may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
