# 07.61 Design marketplace: there are no reviews or ratings

Repo checked at commit 4ac509ef. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the item page code. Everything below is our design unless a Sources line says otherwise. Reports are MKT-3405 and publisher support is MKT-2200s; this covers what stands in place of reviews.

### MKT-6100 The decision, and what it means for the page

- **Parent / sub-features:** child of MKT-3603, children MKT-6100.1 (decision), MKT-6100.2 (page), MKT-6100.3 (limits)
- **What it does:** Keeps an item page free of stars and scores, since a small number of ratings would mislead more than it informs.
- **Rules and edge cases:**
  - 1. There are no ratings, no star averages, no review counts and no user written reviews anywhere in the marketplace.
  - 2. An item page therefore shows no score and no empty star row implying a score is coming.
  - 3. No sort order uses a rating and no category shows a top rated section (MKT-5403 rule 1).
  - 4. The absence is stated in the help, in one sentence, so a reader does not look for it.
  - 5. The app never shows a rating imported from another marketplace or a publisher's own claim of a rating.
  - 6. A test asserts no rating field is rendered and no rating appears in any order function.
  - 7. A test asserts no imported or claimed rating is shown.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** marketplace pages, item page.
- **Dependencies:** MKT-3603.
- **Acceptance:**
  - [ ] No ratings, reviews or counts.
  - [ ] No empty star row.
  - [ ] Never used in ordering.
  - [ ] Absence stated in help.
- **Test plan:** unit (no rating field), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no rating system exists; no statement of the decision.
- **Arabic and RTL:** Not applicable.

### MKT-6101 What a reader can judge an item by

- **Parent / sub-features:** child of MKT-6100, children MKT-6101.1 (facts), MKT-6101.2 (preview), MKT-6101.3 (limits)
- **What it does:** Points a reader at the facts the page does hold, since those are what a review would otherwise summarise.
- **Rules and edge cases:**
  - 1. The page shows what the item contains, its kind, its size, its price, its version, its publisher's display name and its last update date.
  - 2. The preview and the trial (MKT-2400) let a reader hear or see the item before installing, which is the honest substitute for a rating.
  - 3. The page states that these are the facts available, in one line, without calling them a score.
  - 4. The page never summarises the facts into a word like good, popular or well made.
  - 5. The publisher's own description is labelled as the publisher's words, so it is not read as an independent judgement.
  - 6. A test asserts the seven facts are present and that the description is labelled.
  - 7. A test asserts no summary word is generated.
- **Data:** item facts.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** marketplace pages, item page.
- **Dependencies:** MKT-6100.
- **Acceptance:**
  - [ ] Seven facts shown.
  - [ ] Preview and trial offered.
  - [ ] Description labelled as the publisher's.
  - [ ] No summary word.
- **Test plan:** unit (page fields), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no stated substitute.
- **Arabic and RTL:** The label is translated.

### MKT-6102 When a reader wants to say something is wrong

- **Parent / sub-features:** child of MKT-6100, children MKT-6102.1 (report), MKT-6102.2 (no public), MKT-6102.3 (limits)
- **What it does:** Gives a reader one honest channel instead of a review box, since a complaint needs an owner rather than an audience.
- **Rules and edge cases:**
  - 1. A reader can report an item for one of the reasons in MKT-3405, and the report goes to review rather than to a public page.
  - 2. No report is ever published, and no report count appears on the item page.
  - 3. A reader who wants a fix rather than a report uses the item help route (MKT-3500), which reaches the publisher without a public post.
  - 4. The page never shows a complaint count, a flag count or a warning count.
  - 5. Reporting never changes the item's page for other readers, beyond a withdrawal if review decides on one (MKT-3502).
  - 6. A test asserts no report or complaint count is rendered.
  - 7. A test asserts a report never publishes anything.
- **Data:** reports.
- **API and events:** none.
- **UI:** a report action.
- **Repo placement:** marketplace pages, moderation.
- **Dependencies:** MKT-6100, MKT-3405.
- **Acceptance:**
  - [ ] Report route only.
  - [ ] Nothing published.
  - [ ] Help route for a fix.
  - [ ] No counts on the page.
- **Test plan:** integration (file a report), unit (no public write).
- **Sources:** our design.
- **Baseline:** `[ ]` report route exists; no rule against public counts.
- **Arabic and RTL:** Report labels are translated.

### MKT-6103 What a publisher is told about interest

- **Parent / sub-features:** child of MKT-6100, children MKT-6103.1 (counts), MKT-6103.2 (privacy), MKT-6103.3 (limits)
- **What it does:** Keeps a publisher from reading a number as approval, since there is no such number here.
- **Rules and edge cases:**
  - 1. A publisher sees their own item's install count as a total only, with no per person detail and no list (MKT-4702).
  - 2. A publisher sees no rating, no review text and no complaint count.
  - 3. The count is never shown next to another publisher's count and there is no leaderboard.
  - 4. The count never appears on the public item page.
  - 5. No copy calls the count a score, a rating or a measure of quality.
  - 6. A test asserts the public page has no count and that no comparison view exists.
  - 7. A test asserts no per person data reaches a publisher.
- **Data:** install totals.
- **API and events:** none.
- **UI:** the publisher view.
- **Repo placement:** publisher view.
- **Dependencies:** MKT-6100, MKT-4702.
- **Acceptance:**
  - [ ] Total only.
  - [ ] No rating or complaints.
  - [ ] No leaderboard.
  - [ ] Not called a score.
- **Test plan:** unit (publisher payload), integration (publisher view).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule about counts as approval.
- **Arabic and RTL:** Counts use locale digits.

### MKT-6104 What this decision does not promise

- **Parent / sub-features:** child of MKT-6100, children MKT-6104.1 (no future), MKT-6104.2 (wording), MKT-6104.3 (limits)
- **What it does:** States plainly that there are no reviews, so nobody waits for a feature that is not coming in this spec.
- **Rules and edge cases:**
  - 1. No copy says reviews are coming, planned or temporarily unavailable.
  - 2. No copy says an item is reviewed, vetted for quality or tested by the app, since review checks rules rather than quality (MKT-1202).
  - 3. No copy calls a reviewed item approved in a way that implies quality.
  - 4. The help states that there are no ratings or reviews and that a preview is the way to judge an item, in one sentence.
  - 5. No copy invites a reader to leave feedback that would never be shown.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no coming soon or quality claim string exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-6100.
- **Acceptance:**
  - [ ] No coming soon.
  - [ ] No quality claim.
  - [ ] Preview stated as the way to judge.
  - [ ] No feedback invitation.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
