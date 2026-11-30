# 06.40 Page designer: help and first use

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the board and page settings code plus `apps/web/app/globals.css`. Everything below is our design unless a Sources line says otherwise.

### DSG-4000 The first page a designer makes

- **Parent / sub-features:** child of DSG-200, children DSG-4000.1 (first run), DSG-4000.2 (dismissal), DSG-4000.3 (limits)
- **What it does:** Gets a designer from an empty board to a usable page in one short flow, without a tutorial that cannot be skipped.
- **Rules and edge cases:**
  - 1. The first visit to the designer offers three starting points: a template, a blank page, or a page copied from an existing one.
  - 2. The offer is one screen with three buttons and one line each, and it can be dismissed for good in one click.
  - 3. Choosing a template goes straight to the new page, with no tour overlay on top of it.
  - 4. The offer never appears again once dismissed, and the gallery stays reachable from the page menu.
  - 5. No step requires an account setting, a source or a share before the page exists.
  - 6. The flow works offline, since templates are built in (DSG-3900 rule 6).
  - 7. A test asserts dismissing the offer does not hide the template gallery.
- **Data:** first run state.
- **API and events:** none.
- **UI:** one starting screen with three choices.
- **Repo placement:** board.
- **Dependencies:** DSG-200, DSG-3900.
- **Acceptance:**
  - [ ] Three starting points.
  - [ ] Dismissable for good.
  - [ ] No tour overlay after choosing.
  - [ ] Gallery stays reachable.
- **Test plan:** integration (first run each path), unit (dismissal persistence).
- **Sources:** our design.
- **Baseline:** `[ ]` no first run flow.
- **Arabic and RTL:** The screen is translated and mirrored.

### DSG-4001 Explaining what a block will do

- **Parent / sub-features:** child of DSG-4000, children DSG-4001.1 (copy), DSG-4001.2 (placement), DSG-4001.3 (limits)
- **What it does:** Puts one honest sentence beside each block in the picker, so a designer knows what it shows before adding it.
- **Rules and edge cases:**
  - 1. Every block in the picker has a description of at most 90 characters, written as what it shows, not what it is called.
  - 2. A block that reads from a source says so in its line, and a block that needs a source is marked when no page source is set (DSG-3800 rule 4).
  - 3. Descriptions never claim a block is recommended, best or most popular.
  - 4. The description appears in the picker and in the block's settings header, from one string.
  - 5. A block with no description is refused by a test, so the picker cannot ship a bare label.
  - 6. Descriptions are translated per language, and a missing translation falls back to English with a marker in the picker.
  - 7. A test asserts every registered block has a description.
- **Data:** block descriptions.
- **API and events:** none.
- **UI:** description lines in the picker.
- **Repo placement:** block registry, strings.
- **Dependencies:** DSG-4000.
- **Acceptance:**
  - [ ] 90 characters max per block.
  - [ ] Source reading stated.
  - [ ] No recommendation wording.
  - [ ] Every block covered by a test.
- **Test plan:** unit (registry completeness), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` blocks have names only.
- **Arabic and RTL:** Descriptions translated; the picker mirrors.

### DSG-4002 Help inside the designer

- **Parent / sub-features:** child of DSG-4000, children DSG-4002.1 (help panel), DSG-4002.2 (topics), DSG-4002.3 (limits)
- **What it does:** Answers the five questions a designer actually asks, in a panel that does not take them out of the page.
- **Rules and edge cases:**
  - 1. The panel covers five topics: adding and removing blocks, resizing, page settings and sources, sharing, and exporting.
  - 2. It opens beside the page, not as a modal, so the designer can read and act at the same time.
  - 3. Each topic is at most 100 words and links to the matching spec level feature by name.
  - 4. The panel is reachable by keyboard and closes with the same key that opened it.
  - 5. The panel never plays a video, opens a new tab or starts a tour.
  - 6. Content is static and bundled, so it works offline.
  - 7. A test asserts every topic link points to a feature that exists in the product.
- **Data:** help content.
- **API and events:** none.
- **UI:** a side help panel.
- **Repo placement:** board, strings.
- **Dependencies:** DSG-4000.
- **Acceptance:**
  - [ ] Five topics.
  - [ ] Side panel, not modal.
  - [ ] 100 words max per topic.
  - [ ] Keyboard reachable and closable.
- **Test plan:** unit (link check), manual keyboard pass.
- **Sources:** our design.
- **Baseline:** `[ ]` no in designer help.
- **Arabic and RTL:** Panel mirrors to the other side in RTL.

### DSG-4003 What to do when a page will not save

- **Parent / sub-features:** child of DSG-4000, children DSG-4003.1 (message), DSG-4003.2 (recovery), DSG-4003.3 (limits)
- **What it does:** Tells a designer why a page did not save and what is safe to do next, instead of a generic failure.
- **Rules and edge cases:**
  - 1. A failed save states one of four causes: no connection, storage full, a page too large, or an internal error.
  - 2. The designer's work stays in the editor with the failed state shown, and is never discarded.
  - 3. For a connection failure the page retries on reconnect, and the state says it will.
  - 4. For storage full the message offers the storage screen (AMB-3701 is the pack equivalent; here it names cache).
  - 5. For a page too large the message names the limit and the current size, in blocks.
  - 6. Copying the page's content out is always possible from the failed state, so the work is never trapped.
  - 7. A test asserts a failed save leaves the page open with its content intact.
- **Data:** save failure state.
- **API and events:** none.
- **UI:** a failed save line with one action.
- **Repo placement:** board, page save.
- **Dependencies:** DSG-4000, DSG-3000.
- **Acceptance:**
  - [ ] Four stated causes.
  - [ ] Work never discarded.
  - [ ] Retry on reconnect.
  - [ ] Content can always be copied out.
- **Test plan:** failure tests for each cause, unit (content intact).
- **Sources:** our design.
- **Baseline:** `[ ]` generic save failure.
- **Arabic and RTL:** Messages translated; sizes use locale digits.

### DSG-4004 A designer's own settings

- **Parent / sub-features:** child of DSG-4000, children DSG-4004.1 (settings), DSG-4004.2 (scope), DSG-4004.3 (limits)
- **What it does:** Collects the few designer settings in one place, so they are not scattered across pages.
- **Rules and edge cases:**
  - 1. The settings are: grid visibility, snap strength, default block width, and whether new pages open with the template offer.
  - 2. Each setting has a default and a one line explanation, and none needs a restart.
  - 3. Settings apply to the designer only, never to a shared page's guest view.
  - 4. Grid visibility and snap strength affect only editing, and never appear in a shared or exported page.
  - 5. A setting change takes effect on the open page immediately, with no reload.
  - 6. There are no more than six designer settings, and adding one requires removing another in the same change.
  - 7. A test asserts no designer setting reaches the export or guest payload.
- **Data:** designer settings.
- **API and events:** none.
- **UI:** a designer settings section.
- **Repo placement:** settings, board.
- **Dependencies:** DSG-4000, DSG-2500.
- **Acceptance:**
  - [ ] Four settings, each with a default.
  - [ ] Designer only, never guest view.
  - [ ] Takes effect without reload.
  - [ ] Six setting cap.
- **Test plan:** unit (payload exclusion), integration (change a setting mid edit).
- **Sources:** our design.
- **Baseline:** `[ ]` no designer settings.
- **Arabic and RTL:** Labels translated; the section mirrors.

### DSG-4005 What the designer does not teach

- **Parent / sub-features:** child of DSG-4000, children DSG-4005.1 (no method), DSG-4005.2 (wording), DSG-4005.3 (limits)
- **What it does:** Keeps the help from teaching a productivity method or implying the product has one right way.
- **Rules and edge cases:**
  - 1. No help text recommends a planning method, a review cadence or a habit system.
  - 2. No help text says a page layout is the correct or intended one.
  - 3. The help states that a page is a layout of blocks and that the user decides what belongs on it.
  - 4. Templates are described as starting points, matching DSG-3905.
  - 5. No help text mentions a competing product by name.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no help string names a method or a competitor.
- **Data:** help text.
- **API and events:** none.
- **UI:** the statement in the help panel.
- **Repo placement:** strings.
- **Dependencies:** DSG-4002.
- **Acceptance:**
  - [ ] No method recommended.
  - [ ] No correct layout claim.
  - [ ] Starting point wording matches DSG-3905.
  - [ ] No competitor names.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Translated with the same limits.
