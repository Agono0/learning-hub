# 06.73 Page designer: a block that fails to render

Repo checked at commit cd47291d. Template: `../00-entry-template.md`. Baseline read from the designer shell and the block registry. Everything below is our design unless a Sources line says otherwise. Block errors on save are DSG-4900 and the block registry is DSG-200; this covers a block that will not draw.

### DSG-7300 One block that will not draw

- **Parent / sub-features:** child of DSG-4900, children DSG-7300.1 (contained), DSG-7300.2 (message), DSG-7300.3 (limits)
- **What it does:** Keeps one broken block from taking the page with it, since the rest of the page is still the user's work.
- **Rules and edge cases:**
  - 1. A block that throws while drawing is replaced by a placeholder in its own space, and the other blocks draw as usual.
  - 2. The placeholder states that this block could not be shown and offers remove and retry.
  - 3. The page never shows a blank page, an error page or a reload prompt because of one block.
  - 4. The block's settings are kept and are editable, so the user can fix what broke it.
  - 5. A test asserts the other blocks still draw.
  - 6. A test asserts the placeholder offers both actions.
  - 7. A test asserts the page does not error.
- **Data:** block settings.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** designer shell, block registry.
- **Dependencies:** DSG-4900.
- **Acceptance:**
  - [ ] Contained to one block.
  - [ ] Placeholder in place.
  - [ ] Page still usable.
  - [ ] Settings editable.
- **Test plan:** unit (throwing block), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a block that throws.
- **Arabic and RTL:** The placeholder is translated.

### DSG-7301 Retrying the block

- **Parent / sub-features:** child of DSG-7300, children DSG-7301.1 (retry), DSG-7301.2 (repeats), DSG-7301.3 (limits)
- **What it does:** Lets a user try a block again once, without the app retrying on its own in a loop.
- **Rules and edge cases:**
  - 1. Retry draws that block once more with the same settings.
  - 2. The app never retries on its own, and there is no timed retry and no loop.
  - 3. A block that fails three retries in a row shows the placeholder with only remove offered, and the retry action is gone.
  - 4. The retry count resets when the page is opened again, so a fixed block is not held to an old count.
  - 5. A test asserts one retry draws once.
  - 6. A test asserts no timed retry exists.
  - 7. A test asserts retry is gone after three failures.
- **Data:** retry count.
- **API and events:** none.
- **UI:** the placeholder.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-7300.
- **Acceptance:**
  - [ ] Retry draws once.
  - [ ] No automatic retry.
  - [ ] Three failures removes retry.
  - [ ] Count resets on open.
- **Test plan:** unit (retry count), integration (reload).
- **Sources:** our design.
- **Baseline:** `[ ]` no retry rule.
- **Arabic and RTL:** The actions are translated.

### DSG-7302 A page that is mostly broken blocks

- **Parent / sub-features:** child of DSG-7300, children DSG-7302.1 (many), DSG-7302.2 (notice), DSG-7302.3 (limits)
- **What it does:** Handles the case where most of a page fails, since a page of placeholders is a different situation from one broken block.
- **Rules and edge cases:**
  - 1. Where every block on a page fails, the page shows one line saying the blocks could not be shown and keeps the list of placeholders below it.
  - 2. The line states the number of blocks that failed.
  - 3. The page still opens, and the user can still add a block and edit settings.
  - 4. The app never hides a page or marks it corrupt.
  - 5. A test asserts the line and the count on a page where all blocks fail.
  - 6. A test asserts the page still opens.
  - 7. A test asserts no corrupt mark exists.
- **Data:** failure count.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-7300.
- **Acceptance:**
  - [ ] One line with a count.
  - [ ] Page still opens.
  - [ ] Adding works.
  - [ ] Never marked corrupt.
- **Test plan:** integration (all blocks fail), unit (no corrupt state).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for many failures.
- **Arabic and RTL:** The line uses locale digits.

### DSG-7303 A block that fails after the page is shared

- **Parent / sub-features:** child of DSG-7300, children DSG-7303.1 (shared), DSG-7303.2 (settings), DSG-7303.3 (limits)
- **What it does:** Keeps a broken block on a shared page from being shown as the page's fault to whoever opens it.
- **Rules and edge cases:**
  - 1. A shared page shows the same placeholder for a failing block, and the rest of the page draws.
  - 2. The placeholder on a shared page offers no retry and no remove, since the visitor cannot change the page.
  - 3. The page's owner sees a count of failing blocks in the page list.
  - 4. The app never hides the failing block from the owner's view.
  - 5. A test asserts a visitor sees no retry or remove.
  - 6. A test asserts the owner sees the count.
  - 7. A test asserts the block stays visible to the owner.
- **Data:** failure count.
- **API and events:** none.
- **UI:** the shared page and the page list.
- **Repo placement:** designer shell, share route.
- **Dependencies:** DSG-7300.
- **Acceptance:**
  - [ ] Visitor sees the placeholder.
  - [ ] No actions for a visitor.
  - [ ] Owner sees a count.
  - [ ] Not hidden from the owner.
- **Test plan:** integration (shared page), unit (no actions).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a shared page.
- **Arabic and RTL:** The placeholder is translated.

### DSG-7304 What a failing block does not do

- **Parent / sub-features:** child of DSG-7300, children DSG-7304.1 (no data), DSG-7304.2 (wording), DSG-7304.3 (limits)
- **What it does:** Keeps a failure from sending anything anywhere or from being described as a crash to the user.
- **Rules and edge cases:**
  - 1. A failing block sends no report, no stack trace and no page content anywhere, and the failure is written to the local log only.
  - 2. The local log entry holds the block's kind and the time, and no block content.
  - 3. No copy calls the failure a crash, a bug report or something the app has been told about.
  - 4. The app never asks the user to describe what happened.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no network call on failure.
  - 7. A test asserts the log entry holds no content.
- **Data:** local log.
- **API and events:** none.
- **UI:** the placeholder.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-7300.
- **Acceptance:**
  - [ ] Nothing sent.
  - [ ] Log holds no content.
  - [ ] Not called a crash.
  - [ ] Nothing asked of the user.
- **Test plan:** unit (no network), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for reporting.
- **Arabic and RTL:** Not applicable.
