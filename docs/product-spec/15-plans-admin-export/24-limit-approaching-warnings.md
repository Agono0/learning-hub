# 15.24 Limit-approaching warnings

**Status:** reachable - `packages/core/src/usage/warnings.ts` exists and the import graph reaches it; `packages/core/tests/usage-warnings.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `1dcc051d` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns telling a workspace it is coming up on a plan limit before it hits the wall: the thresholds, the in-app warnings, and the one email each limit sends per cycle. The limits themselves and what happens at the wall are `01-plan-limits-and-entitlements.md` (PLN-120, ENT-001 to ENT-006); usage metering is `02-usage-metering.md` (USE-001); upgrade prompts are `03-upgrade-and-downgrade-flows.md`.

Read in the tree before writing:

- `packages/db/src/limits.ts` defines `MAX_ROW_LIMIT = 10_000` and `rowLimit(...)`; the warnings here reference that constant rather than restating numbers.
- `01-plan-limits-and-entitlements.md` ENT-004 owns the at-the-wall refusal with its stated reason; this file owns the run-up only, and never duplicates the refusal copy.
- `02-usage-metering.md` USE-001 owns the usage counts; a warning reads the same counts, never its own estimate.

### LMT-001 A warning fires at stated thresholds, read from the same counts the limit uses

- **Parent / sub-features:** root of 15.24. Children LMT-002 (the in-app warning), LMT-003 (the email).
- **What it does:** When a metered usage crosses a stated share of its plan limit, the workspace gets a warning, and the number in the warning is the same count USE-001 reports.
- **Rules and edge cases:**
  - 1. The thresholds are stated per limit as shares of the limit, and each threshold fires at most once per billing cycle per workspace, so rising usage cannot spam.
  - 2. The warning reads the same usage count USE-001 produces for the same instant, so the number the owner sees in a warning is the number the limit will enforce; a discrepancy between the two is a bug, not a rounding choice.
  - 3. A limit that is unlimited for the plan never warns, and a usage that crosses two thresholds at once fires only the higher one.
  - 4. Usage that drops back below a threshold, for example after a cleanup, resets that threshold for the cycle, so approaching the limit again warns again.
  - 5. The warning names the limit, the current count, the limit and the share in one sentence, and links to the usage screen (USE-001) and the plan screen.
  - 6. The thresholds fire from the metering path, not a separate poller, so a warning can never lag the count by more than one write.
  - 7. A test crosses a threshold and asserts exactly one warning fires with the USE-001 count.
  - 8. A test crosses two thresholds at once and asserts only the higher fires.
  - 9. A test drops below and re-crosses and asserts the threshold fires again.
- **Data:** `limit_warnings(workspace_id, limit_key, threshold, cycle, fired_at)` (`new`), migration number placeholder.
- **API and events:** evaluation inside metering. Events `limit.warning.fired`.
- **UI:** none directly; LMT-002 and LMT-003 render it.
- **Repo placement:** core `packages/core/src/usage/warnings.ts` (`new`), tests (`new`).
- **Dependencies:** USE-001, ENT-001, ENT-004, PLN-120.
- **Acceptance:**
  - [ ] Thresholds are stated shares, once each per cycle.
  - [ ] The warned number is the USE-001 count.
  - [ ] Unlimited limits never warn; a double crossing fires the higher only.
  - [ ] Dropping below resets the threshold for the cycle.
  - [ ] Firing happens on the metering path.
- **Test plan:** a single-fire test; a double-crossing test; a reset test; an unlimited test.
- **Sources:** `packages/db/src/limits.ts` read for `MAX_ROW_LIMIT` and `rowLimit`.
- **Baseline:** `[ ]` no warning row exists.
- **Arabic and RTL:** The warning sentence is translated with numerals in the locale's style.

### LMT-002 The in-app warning is a banner the owner can act on, not a modal that blocks

- **Parent / sub-features:** LMT-001. Children LMT-002.1 (the banner), LMT-002.2 (dismissal).
- **What it does:** A fired threshold shows a dismissible banner naming the limit and the share, with one action to manage usage and one to see plans, and it never blocks the workspace from working.
- **Rules and edge cases:**
  - 1. The banner names the limit, the count, the limit and the share, and offers exactly two actions: manage the usage (the usage screen) and see the plans; it never forces a choice before the owner can keep working.
  - 2. The banner shows to members who can act, per the workspace's roles; a read-only member sees nothing, because a warning they cannot act on is noise.
  - 3. Dismissing the banner dismisses that threshold for that member for the cycle; a higher threshold firing later shows a new banner, because a bigger number is new information.
  - 4. At the wall itself the banner is replaced by the at-limit state ENT-004 owns, so the two never stack.
  - 5. The banner states the consequence of reaching the limit in the same plain terms ENT-004 uses, so the owner learns the wall before hitting it.
  - 6. A test fires a threshold and asserts the banner shows the limit, the share and both actions.
  - 7. A test dismisses and asserts the same threshold stays hidden while a higher one shows.
  - 8. A test hits the wall and asserts the ENT-004 state replaces the banner.
- **Data:** dismissal state per member per threshold per cycle (`new`).
- **API and events:** `POST /api/workspaces/:id/warnings/:id/dismiss` (`new`). No new events.
- **UI:** the banner.
- **Repo placement:** core `packages/core/src/usage/warnings.ts` (`new`), web component (`new`), tests (`new`).
- **Dependencies:** LMT-001, ENT-004, USE-001, AUE-001.
- **Acceptance:**
  - [ ] The banner names the limit and share with two actions and never blocks.
  - [ ] Only members who can act see it.
  - [ ] Dismissal is per threshold, and a higher threshold still shows.
  - [ ] The wall state replaces the banner.
- **Test plan:** a banner-content test; a role test; a dismissal test; a wall test.
- **Sources:** our design.
- **Baseline:** `[ ]` no banner exists.
- **Arabic and RTL:** The banner is translated and mirrors; numbers keep the locale's style.

### LMT-003 One email per limit per cycle, to the billing contact, with the way out in it

- **Parent / sub-features:** LMT-001. Children LMT-003.1 (the one email), LMT-003.2 (the content).
- **What it does:** The highest threshold a limit crosses in a cycle sends one email to the workspace's billing contact, naming the limit, the count, the date the cycle resets, and the two ways out.
- **Rules and edge cases:**
  - 1. Exactly one email per limit per cycle, sent when the highest stated threshold fires; lower thresholds are in-app only, because email about every step is the kind of mail people filter and then miss the one that matters.
  - 2. The email goes to the billing contact, the same recipient BIL-001's invoices go to, never to every member.
  - 3. The email names the limit, the current count, the limit, the cycle reset date, and both ways out: reduce the usage or change the plan, each with a link that lands on the right screen signed in.
  - 4. The email states what happens at the wall in the same plain terms ENT-004 uses, and it never overstates: if hitting the limit only stops new writes, the email says stops new writes, not deletes anything.
  - 5. No email is sent for a limit the workspace already left, for example after a plan change, and no second email is sent if the usage hovers at the threshold.
  - 6. A test fires the highest threshold and asserts exactly one email goes to the billing contact.
  - 7. A test changes plan after the warning and asserts no wall email follows for the old limit.
  - 8. A test hovers at the threshold and asserts one email total.
- **Data:** the warning row's email state (LMT-001).
- **API and events:** send inside the warning path. Events `limit.warning.emailed`.
- **UI:** the email template.
- **Repo placement:** core `packages/core/src/usage/warnings.ts` (`new`), email template (`new`), tests (`new`).
- **Dependencies:** LMT-001, BIL-001, ENT-004.
- **Acceptance:**
  - [ ] One email per limit per cycle, at the highest threshold only.
  - [ ] The recipient is the billing contact.
  - [ ] The email names limit, count, reset date and both ways out with links.
  - [ ] The wall consequence matches ENT-004's terms exactly.
  - [ ] No email for a limit already left, and no duplicates.
- **Test plan:** a single-send test; a recipient test; a plan-change test; a hover test.
- **Sources:** our design.
- **Baseline:** `[ ]` no warning email exists.
- **Arabic and RTL:** The email is translated with the recipient's locale; numbers and dates use its formats.
