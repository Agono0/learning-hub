# 07.175 Design marketplace: an item its publisher stops updating

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Seeing that an update exists is MKT-7400 and the publisher record is MKT-4700. Item state is read through `packages/core/src/plugin.ts`.

### MKT-17500 An item its publisher stops updating

- **Parent / sub-features:** child of MKT-7400, children MKT-17500.1 (the item), MKT-17500.2 (the reader), MKT-17500.3 (limits)
- **What it does:** Keeps an old item usable without promising it will keep working.
- **Rules and edge cases:**
  - 1. An item with no update for a long time stays installed and the app never removes it for being old.
  - 2. The app never shows a line about an item being old or abandoned.
  - 3. The app keeps the item's own last update date on its page, on the rule in MKT-6400.
  - 4. The app never marks the item as broken because its publisher is quiet.
  - 5. The app keeps the item's own settings and its notes, on the rule in MKT-14200.
  - 6. The app never hides the item from search for its age, on the rule in MKT-9400.
  - 7. An item that stops working on a newer app version says so in one line and the app never leaves it looking fine.
- **Data:** the item's own last update date.
- **API and events:** none.
- **UI:** the item page; states: updated, long quiet.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-7400, MKT-6400, MKT-14200.
- **Acceptance:**
  - [ ] Item stays installed.
  - [ ] No age line.
  - [ ] Last update date shown.
  - [ ] Item still in search.
  - [ ] Broken item says so.
- **Test plan:** unit (last update read), manual script (open an item whose last update is two years old).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds an item's version at commit 37105ab and no rule covers an item with no updates for a long time.
- **Arabic and RTL:** The date uses the reader's own digits and direction.

### MKT-17501 An item whose publisher closed the account

- **Parent / sub-features:** child of MKT-17500, children MKT-17501.1 (the account), MKT-17501.2 (the item), MKT-17501.3 (limits)
- **What it does:** Keeps an installed item from breaking because its publisher's account is gone.
- **Rules and edge cases:**
  - 1. An item whose publisher's account is closed stays installed and the app never removes it, on the rule in MKT-13000.
  - 2. The app keeps the item's page readable with its own name and its own licence line, on the rule in MKT-9100.
  - 3. The app never shows the closed publisher's name as a link to an empty page.
  - 4. The app never offers an update the publisher cannot send.
  - 5. The app never shows a line about a closed account.
  - 6. The app keeps the item out of new installs and the app never offers it to a new reader.
  - 7. A reader who had the item saved keeps it saved, on the rule in MKT-9500.
- **Data:** the item's own state.
- **API and events:** none.
- **UI:** the item page; states: publisher closed.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-17500, MKT-13000, MKT-9100.
- **Acceptance:**
  - [ ] Installed item kept.
  - [ ] Page readable.
  - [ ] No link to an empty page.
  - [ ] No install offered.
  - [ ] Saved item kept.
- **Test plan:** unit (closed publisher), manual script (open an item whose publisher closed their account).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an item whose publisher closed their account at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-17502 An item that needs a newer app than the reader has

- **Parent / sub-features:** child of MKT-17500, children MKT-17502.1 (the version), MKT-17502.2 (the reader), MKT-17502.3 (limits)
- **What it does:** States plainly when an item cannot run on the reader's app version.
- **Rules and edge cases:**
  - 1. An item that needs a newer app shows one line about the version and the app never starts it half way.
  - 2. The app keeps the item's own page readable with its price and licence line.
  - 3. The app never updates the reader's app on its own.
  - 4. The app never offers the item as installable while it cannot run.
  - 5. The app keeps an item already installed working at the version it was installed for, on the rule in MKT-11100.
  - 6. The app never shows a line about a version on an item that runs.
  - 7. A reader who updates the app finds the item working with its own settings kept.
- **Data:** the item's own declared needs, on the rule in MKT-2500.
- **API and events:** none.
- **UI:** the item page; states: runs, needs a newer app.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-17500, MKT-2500, MKT-11100.
- **Acceptance:**
  - [ ] One version line.
  - [ ] Page readable.
  - [ ] No self update.
  - [ ] Not offered as installable.
  - [ ] Settings kept after an update.
- **Test plan:** unit (version check), manual script (open an item that needs a newer app).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an item that needs a newer app at commit 37105ab.
- **Arabic and RTL:** The version line is translated and its numbers keep the user's digits.

### MKT-17503 A publisher who answers no one

- **Parent / sub-features:** child of MKT-17500, children MKT-17503.1 (the questions), MKT-17503.2 (the reader), MKT-17503.3 (limits)
- **What it does:** Keeps a reader's question from being promised an answer the publisher never gives.
- **Rules and edge cases:**
  - 1. A reader's question on an item whose publisher answers no one stays where they wrote it and the app never promises an answer.
  - 2. The app never shows a response time the publisher did not set.
  - 3. The app never sends a reminder to a publisher on the reader's behalf.
  - 4. The app keeps the reader's own words and the app never edits them.
  - 5. The app never shows a line about a slow publisher.
  - 6. The app keeps the question out of the item's own review count, on the rule in MKT-6100.
  - 7. A question on an item whose publisher closed their account stays readable and the app never deletes it.
- **Data:** the question and its own time.
- **API and events:** none.
- **UI:** the item page; states: question asked, no answer.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-17500, MKT-6100.
- **Acceptance:**
  - [ ] Question kept.
  - [ ] No response time shown.
  - [ ] No reminder sent.
  - [ ] Words not edited.
  - [ ] Not counted as a review.
- **Test plan:** unit (question storage), manual script (ask a question on a quiet item).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a question on an item with no answer at commit 37105ab.
- **Arabic and RTL:** The question follows its writer's own direction.

### MKT-17504 What an old item never does

- **Parent / sub-features:** child of MKT-17500, children MKT-17504.1 (no removal), MKT-17504.2 (no report), MKT-17504.3 (limits)
- **What it does:** Keeps an item's age from removing it, ranking it down or reporting its readers.
- **Rules and edge cases:**
  - 1. An item's age never removes it from a reader's installed list.
  - 2. The app never ranks an item down for its age alone, on the rule in MKT-9400.
  - 3. The app never marks an item as unsafe on its own judgement, on the rule in MKT-3400.
  - 4. The app never reports which old items a reader uses.
  - 5. The app never tells a publisher that a reader stopped using their item.
  - 6. The app never offers to replace an old item with another one.
  - 7. The help states in one sentence that an item stays installed until its reader removes it.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-17500, MKT-9400, MKT-3400.
- **Acceptance:**
  - [ ] Item kept installed.
  - [ ] Not ranked down.
  - [ ] No unsafe mark.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (open an old item and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what an old item may not cause at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
