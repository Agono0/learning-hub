# 07.49 Design marketplace: a publisher looking at their own item

Repo checked at commit e6988733. Template: `../00-entry-template.md`. Baseline read from the publisher console code and `apps/web/src/lib/plugins.ts`. Everything below is our design unless a Sources line says otherwise. The reader's item page is MKT-3603; this is the same item as its publisher sees it.

### MKT-4900 The publisher's view of one item

- **Parent / sub-features:** child of MKT-4300, children MKT-4900.1 (contents), MKT-4900.2 (states), MKT-4900.3 (limits)
- **What it does:** Puts the publisher's facts about their item on one screen, in a fixed order, with no figures they cannot act on.
- **Rules and edge cases:**
  - 1. The order is: state and next step, versions with notes, size against the ceiling, declared data kinds, decisions and findings, and the help and report routes.
  - 2. It shows no install count, no view count, no rating and no ranking position, because none exist.
  - 3. Each version row shows whether it is still installable (MKT-4502 rule 6).
  - 4. The declared kinds are shown exactly as a reader sees them, so the publisher knows what they promised (MKT-3000).
  - 5. Decisions and findings are read only, with the reviewer role and date (MKT-3403).
  - 6. The screen states that it shows the publisher's view and is not what a reader sees, in one line.
  - 7. A test asserts the screen has no metric fields.
- **Data:** publisher item view.
- **API and events:** none.
- **UI:** a fixed order item screen in the console.
- **Repo placement:** publisher console.
- **Dependencies:** MKT-4300, MKT-3603.
- **Acceptance:**
  - [ ] Six parts in order.
  - [ ] No counts, ratings or ranking.
  - [ ] Version installability shown.
  - [ ] Publisher view stated.
- **Test plan:** unit (field set), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no publisher item view.
- **Arabic and RTL:** The screen mirrors; kinds match the reader's wording.

### MKT-4901 A paused item, from the publisher's side

- **Parent / sub-features:** child of MKT-4900, children MKT-4901.1 (what is shown), MKT-4901.2 (fix), MKT-4901.3 (limits)
- **What it does:** Tells a publisher exactly what a pause means for them and what action lifts it.
- **Rules and edge cases:**
  - 1. The screen states the rule that paused the item, the date and the reviewer role, and nothing about the reviewer as a person.
  - 2. It states that the item is still visible to readers but cannot be installed while paused (MKT-3302 rule 4).
  - 3. It states that installed copies keep working, so the publisher knows the effect on existing users.
  - 4. The fix list is shown with each item, and the resubmit action is available once every item is marked done.
  - 5. The publisher can appeal once from the same screen, within 30 days (MKT-3303).
  - 6. No copy says the item was taken down, removed or deleted, since a pause is none of those.
  - 7. A test asserts the pause screen shows the rule, the date and the role.
- **Data:** pause record.
- **API and events:** none.
- **UI:** a pause section with the fix list.
- **Repo placement:** publisher console.
- **Dependencies:** MKT-4900, MKT-3302.
- **Acceptance:**
  - [ ] Rule, date and role shown.
  - [ ] Visible but not installable, stated.
  - [ ] Installed copies keep working, stated.
  - [ ] No takedown wording.
- **Test plan:** integration (pause fixture), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no pause view.
- **Arabic and RTL:** The section is translated.

### MKT-4902 A rejected item, from the publisher's side

- **Parent / sub-features:** child of MKT-4900, children MKT-4902.1 (what is shown), MKT-4902.2 (resubmit), MKT-4902.3 (limits)
- **What it does:** Turns a rejection into a list of things to change, without hiding the rule that was not met.
- **Rules and edge cases:**
  - 1. The screen shows the rule, the finding, the fix list and the date, in that order.
  - 2. The item returns to draft so it can be edited, and the rejection record stays visible on it (MKT-4300 rule 3).
  - 3. Resubmitting enters the queue as a new submission with a new position, and the screen says so.
  - 4. The screen never shows a score, a rating of the submission or a count of how many times it was rejected.
  - 5. The publisher can appeal a rejection once, within 30 days (MKT-3303).
  - 6. No copy calls the item poor, unusable or not good enough.
  - 7. A test asserts the rejection record survives an edit and a resubmit.
- **Data:** rejection record.
- **API and events:** none.
- **UI:** a rejection section with the fix list.
- **Repo placement:** publisher console.
- **Dependencies:** MKT-4900, MKT-3104.
- **Acceptance:**
  - [ ] Four parts in order.
  - [ ] Back to draft with the record kept.
  - [ ] New queue position, stated.
  - [ ] No score or rejection count.
- **Test plan:** integration (reject, edit, resubmit), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no rejection view.
- **Arabic and RTL:** The section is translated; rule numbers stay ASCII.

### MKT-4903 Editing a live item

- **Parent / sub-features:** child of MKT-4900, children MKT-4903.1 (what can change), MKT-4903.2 (review), MKT-4903.3 (limits)
- **What it does:** Separates the parts of a live item a publisher can change without review from the parts that need it.
- **Rules and edge cases:**
  - 1. Without review, a publisher can change the change note for the next version, the translations of the description, and the display name on their account.
  - 2. With review, a publisher can change the description, the declared data kinds, the licence and any shipped file, and these go through the queue as a new version.
  - 3. The item stays published while a new version is in review, and the screen states which version readers are getting.
  - 4. A change to the declared kinds cannot take effect without review, since it changes what a reader agreed to (MKT-4003).
  - 5. The screen lists the two groups separately, so the publisher knows before editing whether it will wait.
  - 6. No copy says a change takes effect immediately when it needs review.
  - 7. A test asserts a description change enters review and does not alter the live listing.
- **Data:** edit paths.
- **API and events:** none.
- **UI:** a two group edit list.
- **Repo placement:** publisher console, moderation.
- **Dependencies:** MKT-4900, MKT-4000.
- **Acceptance:**
  - [ ] Two groups listed separately.
  - [ ] Live version stays published during review.
  - [ ] Kind changes always reviewed.
  - [ ] No immediate effect claim.
- **Test plan:** unit (edit path matrix), integration (edit a live item).
- **Sources:** our design.
- **Baseline:** `[ ]` no edit path rules.
- **Arabic and RTL:** The list is translated; version numbers stay ASCII.

### MKT-4904 What the publisher's view leaves out

- **Parent / sub-features:** child of MKT-4900, children MKT-4904.1 (omitted), MKT-4904.2 (wording), MKT-4904.3 (limits)
- **What it does:** States the things a publisher cannot see about their own item, and why, so the absence is not read as a bug.
- **Rules and edge cases:**
  - 1. A publisher cannot see how many people installed, opened or removed their item, since no such figures are collected.
  - 2. A publisher cannot see who reported their item, or what a reporter wrote beyond what the reviewer forwards as a finding.
  - 3. A publisher cannot see other publishers' items or their decisions.
  - 4. A publisher cannot see a reviewer's identity, only the role (MKT-3403 rule 2).
  - 5. The screen states these four omissions in one line each, in the same section.
  - 6. No copy implies that figures exist but are hidden.
  - 7. A test asserts no usage field is present on the publisher's view.
- **Data:** statement text.
- **API and events:** none.
- **UI:** an omissions section.
- **Repo placement:** publisher console, strings.
- **Dependencies:** MKT-4900.
- **Acceptance:**
  - [ ] Four omissions listed.
  - [ ] No implied hidden figures.
  - [ ] No reporter identity.
  - [ ] No reviewer identity.
- **Test plan:** unit (field check), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no omissions section.
- **Arabic and RTL:** The section is translated.

### MKT-4905 What the publisher's view is not

- **Parent / sub-features:** child of MKT-4900, children MKT-4905.1 (not analytics), MKT-4905.2 (wording), MKT-4905.3 (limits)
- **What it does:** Keeps the screen from being read as a dashboard or an analytics view.
- **Rules and edge cases:**
  - 1. No copy calls the screen a dashboard, analytics, insights or performance.
  - 2. There are no charts, no trends and no comparisons to other items.
  - 3. The screen never shows a time series of anything.
  - 4. No copy suggests the publisher should improve their numbers.
  - 5. No copy offers a recommendation to increase reach, since reach is not measured.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no console string uses a dashboard or analytics word.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line at the top of the screen.
- **Repo placement:** strings.
- **Dependencies:** MKT-4900.
- **Acceptance:**
  - [ ] No dashboard or analytics wording.
  - [ ] No charts or trends.
  - [ ] No improvement advice.
  - [ ] No reach recommendation.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The line is translated.
