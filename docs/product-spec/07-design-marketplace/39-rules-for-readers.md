# 07.39 Design marketplace: the rules page for readers

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/plugin.ts` and `apps/web/src/lib/plugins.ts`. Everything below is our design unless a Sources line says otherwise. The publisher facing rules are MKT-3100s; this is the same rules read from a user's side.

### MKT-3800 The rules a user can read

- **Parent / sub-features:** child of MKT-200, children MKT-3800.1 (page), MKT-3800.2 (scope), MKT-3800.3 (limits)
- **What it does:** Publishes the same rule numbers a publisher sees, in language written for someone deciding whether to install something.
- **Rules and edge cases:**
  - 1. The page lists every rule by number and title, matching the publisher facing list one to one (MKT-3400 rule 3).
  - 2. Each rule has one plain sentence saying what it means for a user, above the publisher facing wording.
  - 3. The page states what a user can do about a rule break: report the item (MKT-3405) or read the help page (MKT-3501).
  - 4. The page never names a publisher or an item as an example of a rule break.
  - 5. A rule that changes is updated here in the same change as the publisher facing list.
  - 6. The page is readable with no account.
  - 7. A test asserts the two rule lists have identical numbers and titles.
- **Data:** rule list with user facing sentences.
- **API and events:** none.
- **UI:** a public rules page.
- **Repo placement:** marketplace pages, strings.
- **Dependencies:** MKT-200, MKT-3400.
- **Acceptance:**
  - [ ] One to one with the publisher list.
  - [ ] One user facing sentence per rule.
  - [ ] Report and help routes stated.
  - [ ] No publisher or item named.
- **Test plan:** unit (list parity test), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no reader rules page.
- **Arabic and RTL:** Written per language; rule numbers stay ASCII.

### MKT-3801 What a user can expect from an item

- **Parent / sub-features:** child of MKT-3800, children MKT-3801.1 (expectations), MKT-3801.2 (limits), MKT-3801.3 (report)
- **What it does:** Sets out the four things every listed item promises, so a user knows when something is wrong rather than merely not to their taste.
- **Rules and edge cases:**
  - 1. The four are: it does what its description says, it declares what it reads, it installs and loads, and its author answers support reports (MKT-3500).
  - 2. The page states that an item may change with an update, and that a user can keep a version where the product allows it (AMB-3801 is the pack equivalent).
  - 3. It states that withdrawal is possible and what happens to installed copies (MKT-3502).
  - 4. It states plainly that no item is guaranteed to stay available.
  - 5. Each of the four is written as something a user can check, not as a quality claim.
  - 6. The page does not promise that an item is useful, well made or suitable.
  - 7. A test asserts the page contains no quality adjectives from the prohibited list.
- **Data:** expectation lines.
- **API and events:** none.
- **UI:** a section on the rules page.
- **Repo placement:** marketplace pages, strings.
- **Dependencies:** MKT-3800.
- **Acceptance:**
  - [ ] Four checkable expectations.
  - [ ] Update and withdrawal behaviour stated.
  - [ ] No availability guarantee.
  - [ ] No quality adjectives.
- **Test plan:** copy review, unit (adjective test).
- **Sources:** our design.
- **Baseline:** `[ ]` no expectations section.
- **Arabic and RTL:** Translated with the same scope.

### MKT-3802 Items the marketplace will not list

- **Parent / sub-features:** child of MKT-3800, children MKT-3802.1 (exclusions), MKT-3802.2 (reason), MKT-3802.3 (limits)
- **What it does:** Tells a user what kind of thing will never appear, which is as useful as knowing what will.
- **Rules and edge cases:**
  - 1. The page lists six exclusions: anything that reads more than its declared kinds, anything that shows ads, anything that sends the user's data off the device, anything that pretends to be another item, anything with a hidden paid element, and anything unsafe.
  - 2. Each exclusion names the rule that refuses it, so the list is traceable.
  - 3. The page states that an item refused for an exclusion is never listed and that no exception process exists.
  - 4. It states that a listing cannot be bought, promoted or placed higher (MKT-3605).
  - 5. The six are written for a reader, without legal hedging and without examples naming real items.
  - 6. A change to the exclusion list is published with a date.
  - 7. A test asserts every exclusion maps to a rule number.
- **Data:** exclusion lines with rule numbers.
- **API and events:** none.
- **UI:** an exclusions section on the rules page.
- **Repo placement:** marketplace pages, strings.
- **Dependencies:** MKT-3800.
- **Acceptance:**
  - [ ] Six exclusions.
  - [ ] Each mapped to a rule.
  - [ ] No exception process, stated.
  - [ ] No paid placement, stated.
- **Test plan:** unit (mapping test), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no exclusions list for readers.
- **Arabic and RTL:** Translated; the list mirrors.

### MKT-3803 When a rule change reaches readers

- **Parent / sub-features:** child of MKT-3800, children MKT-3803.1 (notice), MKT-3803.2 (effect), MKT-3803.3 (limits)
- **What it does:** Handles a rule change so an item that was fine yesterday is not removed without a stated path.
- **Rules and edge cases:**
  - 1. A new rule takes effect for new submissions immediately and for existing items after 30 days.
  - 2. The rules page shows a change date per rule, so a reader can see what is new.
  - 3. An existing item that breaks a new rule gets a correction request, not immediate removal (MKT-3302).
  - 4. No item is removed for a rule that did not exist when it was approved, except a safety rule.
  - 5. The change notice is stated on the rules page in one line, without a modal or a banner campaign.
  - 6. Users are not notified of rule changes, since a rule change is not an event in their use of the app.
  - 7. A test asserts a rule with a future date does not refuse a submission today.
- **Data:** rule dates.
- **API and events:** none.
- **UI:** a change date per rule.
- **Repo placement:** marketplace pages, moderation.
- **Dependencies:** MKT-3800, MKT-3302.
- **Acceptance:**
  - [ ] 30 day effect for existing items.
  - [ ] Date shown per rule.
  - [ ] Correction request, not removal.
  - [ ] No user notification for rule changes.
- **Test plan:** unit (future rule date), integration (existing item path).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule change handling.
- **Arabic and RTL:** Dates use locale formats.

### MKT-3804 Reporting a rule break as a reader

- **Parent / sub-features:** child of MKT-3800, children MKT-3804.1 (route), MKT-3804.2 (what is asked), MKT-3804.3 (limits)
- **What it does:** Connects a rule a reader has just read to the report form, with the rule already named.
- **Rules and edge cases:**
  - 1. Each rule on the page has one action that opens the report form with that rule preselected.
  - 2. The form asks only what the user saw, and never asks them to prove it.
  - 3. The form accepts one screenshot (MKT-3503 rule 4) and nothing else.
  - 4. The user is told the report is read and that they will not hear the outcome (MKT-3405 rule 3).
  - 5. A report from the rules page is treated the same as one from the item page, with no priority change.
  - 6. The form can be submitted without an account.
  - 7. A test asserts the preselected rule is carried into the report record.
- **Data:** reports with a rule reference.
- **API and events:** report events.
- **UI:** a report action per rule.
- **Repo placement:** marketplace pages, support.
- **Dependencies:** MKT-3800, MKT-3503.
- **Acceptance:**
  - [ ] One action per rule.
  - [ ] Rule carried into the record.
  - [ ] Only what the user saw is asked.
  - [ ] No account needed.
- **Test plan:** integration (report from the rules page), unit (rule field).
- **Sources:** our design.
- **Baseline:** `[ ]` no per rule report route.
- **Arabic and RTL:** Form translated; free text follows its own direction.

### MKT-3805 What the rules page is not

- **Parent / sub-features:** child of MKT-3800, children MKT-3805.1 (no guarantee), MKT-3805.2 (wording), MKT-3805.3 (limits)
- **What it does:** Keeps the rules page from reading like a warranty or a promise of quality.
- **Rules and edge cases:**
  - 1. No copy says a listed item is safe, checked, verified or approved for use.
  - 2. No copy says the marketplace reviews everything an item does at runtime.
  - 3. The page states that a listing means the item met the rules at review time, and nothing more.
  - 4. No copy offers a warranty, a guarantee or compensation.
  - 5. No copy calls the rules a policy, terms or an agreement, since the agreement is separate (MKT-3300).
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no string on the page says an item is verified or approved.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line at the top of the rules page.
- **Repo placement:** strings.
- **Dependencies:** MKT-3800.
- **Acceptance:**
  - [ ] No safe or verified claim.
  - [ ] Review time only, stated.
  - [ ] No warranty wording.
  - [ ] Not called a policy or agreement.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Translated with the same limits.
