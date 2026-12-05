# 07.245 Design marketplace: a publisher who stops answering readers

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A publisher who answers a reader is MKT-2100, publisher support is MKT-2100, and the plugin surface is `packages/core/src/plugin.ts`.

### MKT-24500 A publisher who stops answering readers

- **Parent / sub-features:** child of MKT-2100, children MKT-24500.1 (the silence), MKT-24500.2 (the reader), MKT-24500.3 (limits)
- **What it does:** Shows a reader how long a publisher has gone without answering, and never words it as a claim about why.
- **Rules and edge cases:**
  - 1. A publisher with no answer for a long time shows that fact beside their own name, on the rule in MKT-2100.
  - 2. The app never words the silence as a claim about the publisher's intent, on the rule in MKT-24504.
  - 3. A reader who opens the publisher's own page sees the last answer's own date, on the rule in MKT-2100.
  - 4. The app never hides a publisher's own past answers behind the silence line.
  - 5. A silence line shows only where a reader would ask the publisher something, on the rule in MKT-2100.
  - 6. The app never counts a silence as a report against the publisher, on the rule in MKT-20700.
  - 7. A publisher who answers again loses the line at once, on the rule in MKT-24501.
- **Data:** the publisher's own answers.
- **API and events:** none.
- **UI:** the listing; states: quiet, answering.
- **Repo placement:** `packages/core/src/plugin.ts` for the publisher's own record.
- **Dependencies:** MKT-2100.
- **Acceptance:**
  - [ ] Silence shown.
  - [ ] No reason given.
  - [ ] Last date shown.
  - [ ] Past answers kept.
  - [ ] Line gone on answer.
- **Test plan:** unit (last answer date), manual script (read an item from a quiet publisher).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a publisher's own record at commit 37105ab and no rule covers a publisher who stops answering.
- **Arabic and RTL:** The line follows the page's own direction.

### MKT-24501 A publisher who answers again

- **Parent / sub-features:** child of MKT-24500, children MKT-24501.1 (the answer), MKT-24501.2 (the reader), MKT-24501.3 (limits)
- **What it does:** Takes the silence line off when a publisher answers, and never leaves a stale line on a page a reader has open.
- **Rules and edge cases:**
  - 1. A publisher's own answer clears the silence line on every item of theirs, on the rule in MKT-24500.
  - 2. The app never keeps a silence line on a page a reader left open, on the rule in MKT-24402.
  - 3. A reader who sees the answer sees it on the item they were reading, on the rule in MKT-2100.
  - 4. The app never counts the answer as a new item or a new version, on the rule in MKT-6400.
  - 5. A publisher who answers one reader and no other shows the line again after the same wait, on the rule in MKT-24500.
  - 6. The app never tells a reader that the publisher is back.
  - 7. An answer that is only a thanks clears the line the same as any other, on the rule in MKT-24500.
- **Data:** the publisher's own answers.
- **API and events:** none.
- **UI:** the listing; states: answered.
- **Repo placement:** `packages/core/src/plugin.ts` for the publisher's own record.
- **Dependencies:** MKT-24500.
- **Acceptance:**
  - [ ] Line cleared.
  - [ ] Open pages fresh.
  - [ ] Answer visible.
  - [ ] Not a new version.
  - [ ] No notice.
- **Test plan:** unit (line cleared), manual script (answer as a quiet publisher and read the item).
- **Sources:** our design.
- **Baseline:** no rule covers a publisher who answers again at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-24502 A reader who asks a quiet publisher

- **Parent / sub-features:** child of MKT-24500, children MKT-24502.1 (the ask), MKT-24502.2 (the reader), MKT-24502.3 (limits)
- **What it does:** Lets a reader ask a quiet publisher a question and never promises them an answer.
- **Rules and edge cases:**
  - 1. A reader asks a quiet publisher the same way they ask any other, on the rule in MKT-2100.
  - 2. The app never promises a reader an answer or a time for one, on the rule in MKT-24504.
  - 3. A reader who asks sees their own question on the item's own page, on the rule in MKT-2100.
  - 4. The app never sends a reader's own question to another publisher, on the rule in MKT-106.
  - 5. A reader who asks a quiet publisher keeps the item working while they wait, on the rule in MKT-9300.
  - 6. The app never tells a reader their question went unanswered after a set time.
  - 7. A reader who asks twice has one question, on the rule in MKT-20702.
- **Data:** the publisher's own answers and the reader's own question.
- **API and events:** none.
- **UI:** the listing; states: asked.
- **Repo placement:** `packages/core/src/plugin.ts` for the publisher's own record.
- **Dependencies:** MKT-24500.
- **Acceptance:**
  - [ ] Ask works.
  - [ ] No promise.
  - [ ] Question shown.
  - [ ] No forwarding.
  - [ ] One question.
- **Test plan:** unit (question recorded), manual script (ask a quiet publisher).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who asks a quiet publisher at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-24503 A quiet publisher whose item stops working

- **Parent / sub-features:** child of MKT-24500, children MKT-24503.1 (the pair), MKT-24503.2 (the reader), MKT-24503.3 (limits)
- **What it does:** Shows a reader both facts about a quiet publisher's broken item and never tells them the publisher will fix it.
- **Rules and edge cases:**
  - 1. A broken item from a quiet publisher shows both facts on the reader's own list, on the rule in MKT-24300.
  - 2. The app never tells a reader a fix is coming, on the rule in MKT-24504.
  - 3. A reader who bought the item keeps what they bought, on the rule in MKT-9300.
  - 4. The app never removes a quiet publisher's item on its own, on the rule in MKT-24302.
  - 5. A reader who removes the item is never asked to explain, on the rule in MKT-24302.
  - 6. The app never counts the pair of facts as one line, on the rule in MKT-24500.
  - 7. A fix from the publisher clears the broken fact and the silence line together, on the rule in MKT-24301.
- **Data:** the publisher's own answers and the item's own record.
- **API and events:** none.
- **UI:** the reader's list; states: broken and quiet.
- **Repo placement:** `packages/core/src/plugin.ts` for the publisher's own record.
- **Dependencies:** MKT-24500.
- **Acceptance:**
  - [ ] Both facts shown.
  - [ ] No promise.
  - [ ] Purchase kept.
  - [ ] Nothing removed.
  - [ ] Fix clears both.
- **Test plan:** unit (two facts), manual script (break an item from a quiet publisher).
- **Sources:** our design.
- **Baseline:** no rule covers a quiet publisher whose item stops working at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-24504 What a silence line never changes

- **Parent / sub-features:** child of MKT-24500, children MKT-24504.1 (the limits), MKT-24504.2 (the reader), MKT-24504.3 (limits)
- **What it does:** Keeps a silence line a fact about answers, and never a change to an item, a purchase, or a publisher's own mark.
- **Rules and edge cases:**
  - 1. A silence line never changes a publisher's own mark of verification, on the rule in MKT-24100.
  - 2. A silence line never changes an item's own price or version, on the rule in MKT-11000.
  - 3. A silence line never changes what a reader who bought keeps, on the rule in MKT-9300.
  - 4. A silence line never changes an item's own reviews or rating, on the rule in MKT-17600.
  - 5. A silence line never changes what a search finds, on the rule in MKT-19900.
  - 6. A silence line never reaches a publisher's own other items' prices.
  - 7. A silence line never changes the reader's own collection, on the rule in MKT-21100.
- **Data:** the publisher's own answers.
- **API and events:** none.
- **UI:** the listing; states: any silence.
- **Repo placement:** `packages/core/src/plugin.ts` for the publisher's own record.
- **Dependencies:** MKT-24500.
- **Acceptance:**
  - [ ] Mark untouched.
  - [ ] Item untouched.
  - [ ] Purchase kept.
  - [ ] Reviews untouched.
  - [ ] Search unchanged.
- **Test plan:** unit (line has no other effect), manual script (read a quiet and an answering publisher).
- **Sources:** our design.
- **Baseline:** no rule covers what a silence line never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
