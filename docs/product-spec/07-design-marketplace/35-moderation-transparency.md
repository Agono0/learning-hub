# 07.35 Design marketplace: moderation transparency

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/plugin.ts` and `apps/web/src/lib/plugins.ts`. Everything below is our design unless a Sources line says otherwise. Payouts and revenue are out of scope for this marketplace (MKT-3301 rule 4), so what a publisher can see about moderation is the transparency surface.

### MKT-3400 A page that states how review works

- **Parent / sub-features:** child of MKT-200, children MKT-3400.1 (contents), MKT-3400.2 (placement), MKT-3400.3 (limits)
- **What it does:** Publishes the review process as a readable page, so a publisher learns the steps before submitting rather than after a refusal.
- **Rules and edge cases:**
  - 1. The page lists the steps in order: automated checks, a human read against the published rules, a decision, and the notice (MKT-3100).
  - 2. It names every automated check and what each one looks at, in one line each.
  - 3. It names every published rule by its number and title, with no rule kept private.
  - 4. It states the median time from submission to decision over the last 90 days, with the count it is based on.
  - 5. It states that no rule is applied to a publisher that is not on the page, and a decision citing an unlisted rule is void (MKT-3104).
  - 6. The page is linked from the submission form and from every refusal notice.
  - 7. A test asserts every rule number used in a refusal exists on the page.
- **Data:** rule list, timing figures.
- **API and events:** none.
- **UI:** a review process page.
- **Repo placement:** marketplace pages, moderation.
- **Dependencies:** MKT-200, MKT-3100.
- **Acceptance:**
  - [ ] Steps in order.
  - [ ] Every automated check named.
  - [ ] Every rule listed by number and title.
  - [ ] Median time with its count.
- **Test plan:** unit (rule number cross check), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no process page.
- **Arabic and RTL:** The page is written per language; rule numbers stay ASCII digits.

### MKT-3401 Showing what a refusal was based on

- **Parent / sub-features:** child of MKT-3400, children MKT-3401.1 (evidence), MKT-3401.2 (redaction), MKT-3401.3 (limits)
- **What it does:** Gives a refused publisher the specific finding behind the refusal, not only the rule number.
- **Rules and edge cases:**
  - 1. A refusal names the rule, the field or file the finding is about, and what the reviewer saw.
  - 2. Where the finding came from an automated check, the check's own output is quoted verbatim.
  - 3. A finding about another publisher's item never names that publisher or shows their files.
  - 4. A finding that would expose a security check's exact thresholds is summarised, and the summary says it is a summary.
  - 5. The publisher can download the findings for their own item as text.
  - 6. Findings are kept with the item for as long as the item exists, and are not deleted when a refusal is overturned.
  - 7. A test asserts no refusal notice contains another publisher's identifier.
- **Data:** findings per decision.
- **API and events:** none.
- **UI:** a findings list on the refusal notice.
- **Repo placement:** moderation, publisher console.
- **Dependencies:** MKT-3104, MKT-3400.
- **Acceptance:**
  - [ ] Rule, field and observation named.
  - [ ] Automated output quoted verbatim.
  - [ ] No other publisher identified.
  - [ ] Findings downloadable as text.
- **Test plan:** unit (redaction test), integration (refusal notice contents).
- **Sources:** our design.
- **Baseline:** `[ ]` refusals carry a rule number only.
- **Arabic and RTL:** Findings text is translated where it is our copy; quoted output keeps its own language and direction.

### MKT-3402 Counts the marketplace publishes

- **Parent / sub-features:** child of MKT-3400, children MKT-3402.1 (counts), MKT-3402.2 (cadence), MKT-3402.3 (limits)
- **What it does:** Publishes a small set of moderation counts so the process can be judged from outside.
- **Rules and edge cases:**
  - 1. The counts are: submissions received, approved, refused, appeals filed and appeals upheld, for the last 90 days.
  - 2. Counts are published monthly, on the first working day, and each states the period it covers.
  - 3. A count of zero is published as zero, never omitted.
  - 4. No count is broken down by publisher, country or language, because a small group could be identified from it.
  - 5. The counts page states the numbers are moderation counts and not install or usage figures.
  - 6. A number that would describe fewer than five items is shown as "fewer than five" instead of the exact figure.
  - 7. A test asserts every published count has a period and a stated unit.
- **Data:** monthly counts.
- **API and events:** none.
- **UI:** a counts page.
- **Repo placement:** marketplace pages, moderation.
- **Dependencies:** MKT-3400.
- **Acceptance:**
  - [ ] Five counts per period.
  - [ ] Monthly, period stated.
  - [ ] No breakdowns by publisher or place.
  - [ ] Small numbers collapsed.
- **Test plan:** unit (small number rule), review of a sample month.
- **Sources:** our design.
- **Baseline:** `[ ]` no published counts.
- **Arabic and RTL:** Counts use locale digits and separators; the table mirrors.

### MKT-3403 Who reviewed an item

- **Parent / sub-features:** child of MKT-3400, children MKT-3403.1 (identity), MKT-3403.2 (record), MKT-3403.3 (limits)
- **What it does:** Records which reviewer made a decision, for accountability, while keeping that person out of the publisher's view.
- **Rules and edge cases:**
  - 1. Every decision records a reviewer identifier that is stable and internal.
  - 2. The publisher sees the reviewer as a role, not a name, and never sees an email address or a personal account.
  - 3. An appeal is decided by a different reviewer identifier from the original decision (MKT-3303).
  - 4. Reviewer identifiers are visible to the moderation team only, and the record is kept for two years.
  - 5. A reviewer's own items are never reviewed by that reviewer, and the assignment step refuses the pairing.
  - 6. The publisher can ask which role decided, and the answer names the role and the date.
  - 7. A test asserts a reviewer cannot be assigned their own item.
- **Data:** reviewer identifier per decision.
- **API and events:** none.
- **UI:** a role and date line on the decision notice.
- **Repo placement:** moderation.
- **Dependencies:** MKT-3303, MKT-3400.
- **Acceptance:**
  - [ ] Reviewer identifier recorded per decision.
  - [ ] Role shown, never a name.
  - [ ] Appeal by a different reviewer.
  - [ ] Self review refused.
- **Test plan:** unit (assignment refusal), integration (appeal assignment).
- **Sources:** our design.
- **Baseline:** `[ ]` no reviewer record.
- **Arabic and RTL:** Role names are translated; dates use locale formats.

### MKT-3404 A publisher's own history

- **Parent / sub-features:** child of MKT-3400, children MKT-3404.1 (history), MKT-3404.2 (retention), MKT-3404.3 (limits)
- **What it does:** Lets a publisher see every decision on their own items in one place, so a pattern is visible to them before it becomes a block.
- **Rules and edge cases:**
  - 1. The history lists every decision with its date, rule, step and outcome, newest first.
  - 2. Each row links to the findings (MKT-3401) and to any appeal.
  - 3. The history is visible only to the account that owns the items.
  - 4. It states plainly when a publishing block is close: two upheld breaches in 12 months (MKT-3302 rule 5).
  - 5. History rows are kept for as long as the account exists, and are not editable by anyone.
  - 6. A removed item keeps its history rows, marked as removed, so the record is not rewritten.
  - 7. A test asserts a publisher cannot read another account's history.
- **Data:** per publisher decision history.
- **API and events:** none.
- **UI:** a history screen in the publisher console.
- **Repo placement:** publisher console, moderation.
- **Dependencies:** MKT-3302, MKT-3401.
- **Acceptance:**
  - [ ] Every decision listed with date, rule, step, outcome.
  - [ ] Links to findings and appeals.
  - [ ] Block proximity stated.
  - [ ] No cross account read.
- **Test plan:** integration (own history only), unit (access check).
- **Sources:** our design.
- **Baseline:** `[ ]` no publisher history screen.
- **Arabic and RTL:** The history table is mirrored; rule titles translated.

### MKT-3405 Reporting a listing and what happens next

- **Parent / sub-features:** child of MKT-3400, children MKT-3405.1 (report), MKT-3405.2 (response), MKT-3405.3 (limits)
- **What it does:** Gives a user one route to report a listing and tells them what will happen, without promising an outcome.
- **Rules and edge cases:**
  - 1. A report form on every listing asks for one reason from a fixed list: not working, misleading, offensive, unsafe, or other with a short text.
  - 2. The form states what happens next: the report is read, the listing is checked against the published rules, and a decision is recorded.
  - 3. The reporter is not told the outcome, because the outcome belongs to the publisher (MKT-3402 rule 4 keeps counts aggregate).
  - 4. A report never identifies the reporter to the publisher.
  - 5. A listing with three or more open reports in 24 hours is paused pending review, and the pause is automatic and stated on the item.
  - 6. A report about a safety issue pauses the listing immediately and goes to the front of the queue.
  - 7. A test asserts a reporter's account is not stored with the report in any field the publisher can read.
- **Data:** reports per listing.
- **API and events:** report events.
- **UI:** a report form and a stated next step.
- **Repo placement:** marketplace pages, moderation.
- **Dependencies:** MKT-3400.
- **Acceptance:**
  - [ ] Five fixed reasons.
  - [ ] Next step stated, outcome not promised.
  - [ ] Reporter never identified to the publisher.
  - [ ] Three reports in 24 hours pauses automatically.
- **Test plan:** integration (report and pause), unit (reporter field check).
- **Sources:** our design.
- **Baseline:** `[ ]` no report form.
- **Arabic and RTL:** Reasons are translated; free text follows its own direction.

### MKT-3406 What transparency does not include

- **Parent / sub-features:** child of MKT-3400, children MKT-3406.1 (no ranking), MKT-3406.2 (no thresholds), MKT-3406.3 (limits)
- **What it does:** States the three things kept out of public view and why, so the limits are deliberate rather than unexplained gaps.
- **Rules and edge cases:**
  - 1. Search ranking internals are not published, and no page describes them beyond the published signals in MKT-2201.
  - 2. Security check thresholds are summarised rather than published, because publishing them invites evasion.
  - 3. Individual moderation cases are never published, only aggregate counts (MKT-3402).
  - 4. Each exclusion is stated on the transparency page with its reason in one line.
  - 5. No copy claims the process is fully open, transparent or audited.
  - 6. The exclusions are listed together, so a reader is not left to infer them.
  - 7. A test asserts the transparency page has no claim of full disclosure.
- **Data:** exclusion lines.
- **API and events:** none.
- **UI:** an exclusions section on the transparency page.
- **Repo placement:** marketplace pages, strings.
- **Dependencies:** MKT-3400.
- **Acceptance:**
  - [ ] Three exclusions with reasons.
  - [ ] No full disclosure claim.
  - [ ] Exclusions listed together.
  - [ ] Each exclusion names its reason in one line.
- **Test plan:** copy review, unit (wording test).
- **Sources:** our design.
- **Baseline:** `[ ]` no exclusions statement.
- **Arabic and RTL:** The section is translated with the same scope.
