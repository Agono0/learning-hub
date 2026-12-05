# 07.33 Design marketplace: public accessibility commitments

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/globals.css`, `packages/core/src/design-tokens/index.ts` and `apps/web/src/lib/plugins.ts`. Everything below is our design unless a Sources line says otherwise. A commitment here is a statement of what the marketplace does, checked against this spec, never a certification.

### MKT-3200 The statement page

- **Parent / sub-features:** child of MKT-1300, children MKT-3200.1 (content), MKT-3200.2 (location), MKT-3200.3 (limits)
- **What it does:** Publishes one page stating what the marketplace and its review process do about accessibility, with each claim tied to a rule in this spec.
- **Rules and edge cases:**
  - 1. The page lists: the conformance levels an item can declare, what review checks, what the marketplace does not check, and how to report a problem.
  - 2. Every claim names the spec entry it comes from, so a reader can trace it.
  - 3. The page is reachable from the marketplace footer and from every item's conformance row.
  - 4. The page states the date it was last reviewed, and a claim is removed rather than left stale if the rule changes.
  - 5. The page is written in the workspace's languages, and a missing translation says so rather than showing an English page silently.
  - 6. The page never uses the words certified, compliant, audited or guaranteed.
  - 7. The page itself meets the same conformance level it describes, and that is checked in review like any other page.
- **Data:** statement content with review date.
- **API and events:** none.
- **UI:** a statement page linked from the footer and conformance rows.
- **Repo placement:** marketplace pages, strings.
- **Dependencies:** MKT-1300.
- **Acceptance:**
  - [ ] Four sections with traced claims.
  - [ ] Last reviewed date shown.
  - [ ] Missing translations stated.
  - [ ] Page meets its own stated level.
- **Test plan:** a11y pass on the page itself, copy review, unit (claim tracing).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement page.
- **Arabic and RTL:** The page is written per language, not machine translated; direction follows each language.

### MKT-3201 What review actually checks

- **Parent / sub-features:** child of MKT-3200, children MKT-3201.1 (checks), MKT-3201.2 (evidence), MKT-3201.3 (limits)
- **What it does:** States precisely which accessibility things review verifies, so a publisher knows what passing means and a user knows what it does not.
- **Rules and edge cases:**
  - 1. Review checks: declared conformance level against the item's own strings and layout, contrast of the item's tokens at both themes, focus visibility rules, reduced motion handling, and alt text on listing media.
  - 2. Review checks the item's own surfaces, not the whole app, and the statement says so.
  - 3. The publisher supplies evidence for the declared level: a checklist they completed and, where the item ships text, the translations used.
  - 4. Review never tests with a screen reader in a live session; that limit is stated plainly.
  - 5. A failed check is reported with the rule named, using the same fix list as other refusals (MKT-3104).
  - 6. Passing review means the checks ran, not that the item is usable by everyone, and the statement says that in one sentence.
  - 7. A test asserts the review checklist includes each of the five checks with its threshold.
- **Data:** evidence per submission.
- **API and events:** none.
- **UI:** the checks listed on the statement page.
- **Repo placement:** review checklist, statement page.
- **Dependencies:** MKT-3200, MKT-3101.
- **Acceptance:**
  - [ ] Five checks named.
  - [ ] Item surfaces only, stated.
  - [ ] Screen reader limit stated.
  - [ ] Passing means checks ran, stated.
- **Test plan:** unit (checklist test), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no accessibility checks in review.
- **Arabic and RTL:** The check list is translated; the Arabic version is written, not transliterated.

### MKT-3202 Reporting an accessibility problem

- **Parent / sub-features:** child of MKT-3200, children MKT-3202.1 (route), MKT-3202.2 (outcome), MKT-3202.3 (limits)
- **What it does:** Gives a user one route to report an accessibility problem with an item, and says what will happen to the report.
- **Rules and edge cases:**
  - 1. The report uses the item report path with an accessibility reason (MKT-2101), so there is one process.
  - 2. The report can name the block or screen and the assistive technology used, in optional free text of up to 500 characters.
  - 3. The report goes to the publisher and to the marketplace team, because an accessibility problem is a conformance question.
  - 4. The reporter is told the outcome through the existing report status, and never sees the publisher's explanation.
  - 5. An upheld accessibility report updates the item's conformance record to the lower level that was actually met, with the reason.
  - 6. Installs continue while an accessibility report is open, since the item still works for some users.
  - 7. A test asserts an upheld accessibility report cannot leave the conformance record unchanged.
- **Data:** report records with reason and outcome.
- **API and events:** none.
- **UI:** an accessibility reason in the report form.
- **Repo placement:** marketplace reports, conformance records.
- **Dependencies:** MKT-3200, MKT-2101.
- **Acceptance:**
  - [ ] One report route.
  - [ ] Optional free text naming screen and technology.
  - [ ] Upheld report lowers the conformance record.
  - [ ] Installs continue.
- **Test plan:** integration (report and uphold), unit (conformance update).
- **Sources:** our design.
- **Baseline:** `[ ]` no accessibility report route.
- **Arabic and RTL:** Form labels translated; free text follows its own direction.

### MKT-3203 Commitments that cost nothing to keep

- **Parent / sub-features:** child of MKT-3200, children MKT-3203.1 (no promises), MKT-3203.2 (timeframes), MKT-3203.3 (limits)
- **What it does:** Keeps the statement to commitments the team can actually keep, with no response time promised that the team cannot measure.
- **Rules and edge cases:**
  - 1. The statement commits to: reviewing every accessibility report, recording the outcome, and updating the conformance record when a report is upheld.
  - 2. It promises no fix deadline for a publisher's item, because the marketplace does not control the publisher's work.
  - 3. It promises no response time in hours; the review target for an accessibility report is stated in working days (MKT-3105).
  - 4. It commits to reviewing the statement page itself once every 12 months, and the date on the page shows when.
  - 5. It never commits to a conformance level for the whole marketplace.
  - 6. A commitment that cannot be measured is not written, and the wording test rejects phrases like strive, aim to and work towards.
  - 7. A test asserts every commitment line maps to a measurable rule.
- **Data:** commitment lines with their rules.
- **API and events:** none.
- **UI:** the commitments section of the statement page.
- **Repo placement:** statement page, strings.
- **Dependencies:** MKT-3200, MKT-3105.
- **Acceptance:**
  - [ ] Three commitments named.
  - [ ] No fix deadline for publisher items.
  - [ ] 12 month self review with a date.
  - [ ] Aspirational wording rejected.
- **Test plan:** copy review against the wording list, unit (commitment mapping test).
- **Sources:** our design.
- **Baseline:** `[ ]` no commitments.
- **Arabic and RTL:** Commitments are written per language with the same measurable scope.

### MKT-3204 Accessibility of the marketplace itself

- **Parent / sub-features:** child of MKT-3200, children MKT-3204.1 (surfaces), MKT-3204.2 (checks), MKT-3204.3 (limits)
- **What it does:** Applies the same bar to the marketplace's own screens, since a marketplace that fails its own statement undermines every claim on it.
- **Rules and edge cases:**
  - 1. The surfaces covered are: browse, search results, item details, the install dialog, the report form and the publisher console.
  - 2. Each surface is checked for keyboard reachability, focus visibility, contrast, alt text and text scaling to 200 percent.
  - 3. The checks run on every release, not once, and a regression blocks the release rather than being logged.
  - 4. Results are recorded with the date and the build, so a claim on the statement page can be traced to a run.
  - 5. A surface that fails is listed on the statement page as a known problem until it is fixed, in plain words.
  - 6. The statement page never claims a surface passes while it is on the known problems list.
  - 7. A test asserts each listed surface has a check in the release pipeline.
- **Data:** per surface check results per build.
- **API and events:** none.
- **UI:** a known problems list on the statement page.
- **Repo placement:** release checks, statement page.
- **Dependencies:** MKT-3200, MKT-1300.
- **Acceptance:**
  - [ ] Six surfaces covered.
  - [ ] Five checks per surface.
  - [ ] Regression blocks release.
  - [ ] Known problems listed rather than hidden.
- **Test plan:** a11y pass per surface, release pipeline test.
- **Sources:** our design.
- **Baseline:** `[ ]` no self checks.
- **Arabic and RTL:** Every surface is checked in RTL as well as LTR, and the results say which direction was run.

### MKT-3205 When the statement is wrong

- **Parent / sub-features:** child of MKT-3200, children MKT-3205.1 (correction), MKT-3205.2 (record), MKT-3205.3 (limits)
- **What it does:** Says what happens when a claim on the statement page turns out to be false, so a wrong claim is corrected rather than quietly edited.
- **Rules and edge cases:**
  - 1. A claim found false is removed or corrected within the next release, and the correction is listed in a changes section on the page.
  - 2. The changes section names the old claim, the new wording and the date, and keeps the last 12 months.
  - 3. A correction never deletes the record of the previous claim.
  - 4. If a false claim affected a review decision, the affected items are re checked and the outcome is recorded per item.
  - 5. The statement page shows a single line at the top when a correction is pending, until it ships.
  - 6. The team does not wait for a release cycle to remove a claim that is unsafe; it removes it immediately and records the removal.
  - 7. A test asserts the changes section exists and is not empty when a claim changed in the last release.
- **Data:** claim change records.
- **API and events:** none.
- **UI:** a changes section on the statement page.
- **Repo placement:** statement page, release notes.
- **Dependencies:** MKT-3200, MKT-3204.
- **Acceptance:**
  - [ ] Corrections listed with old and new wording.
  - [ ] 12 month history kept.
  - [ ] Affected reviews re checked.
  - [ ] Immediate removal for an unsafe claim.
- **Test plan:** review (change process), unit (changes section test).
- **Sources:** our design.
- **Baseline:** `[ ]` no correction record.
- **Arabic and RTL:** The changes section is translated; old wording is quoted in its original language.

### MKT-3206 What the statement never says

- **Parent / sub-features:** child of MKT-3200, children MKT-3206.1 (prohibited), MKT-3206.2 (wording), MKT-3206.3 (review)
- **What it does:** Names the claims the statement page may never make, so the page cannot drift into certification language.
- **Rules and edge cases:**
  - 1. The page never says the marketplace is certified, compliant with a named standard, audited or legally conformant.
  - 2. It never says an item is accessible, only that it declared a level and that review checked it.
  - 3. It never says the marketplace is accessible for everyone or usable by all users.
  - 4. It never implies a conformance level is a legal requirement or a guarantee.
  - 5. Prohibited words are checked by the same list used for listings (MKT-2602), extended with the words in rules 1 to 3.
  - 6. The list of prohibited claims appears in the internal review guidance, not on the public page.
  - 7. A test asserts the statement page text contains none of the prohibited words.
- **Data:** prohibited claim list.
- **API and events:** none.
- **UI:** none on the public page.
- **Repo placement:** wording checks, strings.
- **Dependencies:** MKT-3200, MKT-2602.
- **Acceptance:**
  - [ ] Four prohibited claim kinds.
  - [ ] No accessible for everyone claim.
  - [ ] Extended word list in one place.
  - [ ] Page text test enforces it.
- **Test plan:** unit (page text test), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no prohibited list.
- **Arabic and RTL:** The Arabic prohibited list includes Arabic equivalents, reviewed by a translator.
