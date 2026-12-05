# 15.36 Approving a plan change

**Status:** reachable - `packages/core/src/billing/plan-requests.ts` exists and the import graph reaches it; `packages/core/tests/plan-requests.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `76314cea` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the two-key case: a member who needs a bigger plan asks, and the owner who pays decides, with the money facts stated before anyone commits. Plans and limits are `02-entitlements-and-plan-limits.md` (ENT-001); the upgrade flow is `03-upgrade-and-downgrade-flows.md`; billing is `07-billing-hygiene-and-support.md` (BIL-001, BIL-002); the billing contact is `16-billing-contact-and-tax-details.md`.

Read in the tree before writing:

- No plan-change-request table exists in `packages/db/src/schema.ts`, so every row here is `[ ]` new with a migration placeholder.
- `03-upgrade-and-downgrade-flows.md` owns the change itself; this file owns the ask-and-approve in front of it, and the change that follows is that file's own flow, unchanged.
- BIL-002 owns proration; the approval screen quotes it, and this file never recomputes money.

### PLC-001 A member asks with the reason and the limit that bit, and the ask names the money

- **Parent / sub-features:** root of 15.36. Children PLC-002 (the owner's decision), PLC-003 (the record).
- **What it does:** Where a plan limit blocks a member, the blocked surface offers to ask the owner for a change; the ask carries the limit that fired and the member's reason, and it states the price difference the change would make.
- **Rules and edge cases:**
  - 1. The at-the-wall state (ENT-004's family) offers "ask the owner" beside its other paths, for members who cannot change the plan themselves, with the roles that can ask and can approve stated.
  - 2. The ask names the limit that fired, the member's one-line reason, and the plan that would lift it, with the price difference from BIL-002's own numbers, so the owner reads a decision, not a vague wish.
  - 3. The ask goes to the owners, and to the billing contact where one is set (BIL-001), and it is a task in the owner's list, not only an email, for the same reason obligations live in lists.
  - 4. A member has at most one open ask per limit; asking again updates the reason, and the member sees their own open ask with its state.
  - 5. The ask never promises: its text to the member says the owner decides, and the owner's view says the price is the current one and can change before they act, per BIL-002.
  - 6. A test hits the wall as a member and asserts the ask with limit, reason, plan and price difference.
  - 7. A test asserts the task reaches owners and the billing contact.
  - 8. A test asks twice and asserts one open ask with the updated reason.
- **Data:** `plan_change_requests(id, workspace_id, member_id, limit_key, reason, plan_to, state, created_at)` (`new`), migration number placeholder.
- **API and events:** `POST /api/workspaces/:id/plan-requests` (`new`). Events `plan_request.created`.
- **UI:** the ask action on the wall state and the member's open-ask row.
- **Repo placement:** core `packages/core/src/billing/plan-requests.ts` (`new`), tests (`new`).
- **Dependencies:** ENT-001, ENT-004, BIL-001, BIL-002.
- **Acceptance:**
  - [ ] The wall offers the ask to the stated roles.
  - [ ] The ask carries limit, reason, plan and price difference.
  - [ ] Owners and the billing contact get a task, not just mail.
  - [ ] One open ask per member per limit.
  - [ ] No promises in either direction's text.
- **Test plan:** an ask-content test; a routing test; a dedupe test.
- **Sources:** our design.
- **Baseline:** `[ ]` no ask exists.
- **Arabic and RTL:** The ask and its texts are translated; prices use the workspace's currency (BIL-003).

### PLC-002 The owner decides with the money facts on screen, and the change is the ordinary flow

- **Parent / sub-features:** PLC-001. Children PLC-002.1 (the decision), PLC-002.2 (the decline).
- **What it does:** The owner approves or declines from the task; approving runs the ordinary upgrade flow with its own confirmations, and declining tells the member with the owner's stated note.
- **Rules and edge cases:**
  - 1. The task shows the ask's facts plus the current money state: the plan's price, the proration for changing now per BIL-002, and the next invoice date, so approval is given with the numbers it spends.
  - 2. Approving hands off to the ordinary change flow with its own confirm, per the rule that one approval never silently becomes a different action; the handoff pre-fills the requested plan, nothing more.
  - 3. Declining asks for a one-line note, sent to the member with the decline, because "no" without a reason reads as "ignored".
  - 4. An ask expires after a stated number of days with both sides told, because a hanging ask reads as a pending yes.
  - 5. An ask for a limit that stops biting, for example after a cleanup, closes itself with the reason stated to both sides, because approving a fix for a problem that left is money for nothing.
  - 6. A test approves and asserts the handoff with the pre-filled plan and the ordinary confirm.
  - 7. A test declines and asserts the member gets the note.
  - 8. A test lets an ask expire and asserts both sides are told.
  - 9. A test clears the limit and asserts the ask closes with the reason.
- **Data:** the request rows (PLC-001).
- **API and events:** `POST /api/workspaces/:id/plan-requests/:id/approve`, `POST .../decline` (`new`). Events `plan_request.approved`, `plan_request.declined`, `plan_request.expired`, `plan_request.moot`.
- **UI:** the decision screen.
- **Repo placement:** core `packages/core/src/billing/plan-requests.ts` (`new`), tests (`new`).
- **Dependencies:** PLC-001, BIL-002, BIL-001.
- **Acceptance:**
  - [ ] The decision screen shows price, proration and invoice date.
  - [ ] Approval hands off to the ordinary flow with its own confirm.
  - [ ] Declines carry a note to the member.
  - [ ] Asks expire with both sides told.
  - [ ] Moot asks close with the reason.
- **Test plan:** a handoff test; a decline test; an expiry test; a moot test.
- **Sources:** our design.
- **Baseline:** `[ ]` no decision flow exists.
- **Arabic and RTL:** The screen and mails are translated.

### PLC-003 Asks and decisions are on the record, and the record answers "who approved this"

- **Parent / sub-features:** PLC-001. Children PLC-003.1 (the audit), PLC-003.2 (the report).
- **What it does:** Every ask and every decision writes an audit row, and the workspace can list its plan-change history with who asked, who decided and what it cost.
- **Rules and edge cases:**
  - 1. Each state change writes an audit row (PRM-040): asked, approved with the plan and price at decision time, declined with the note, expired, moot.
  - 2. The approval row records the price facts as shown at decision time, so a later question about a charge reads what the owner read, not what the price later became.
  - 3. The workspace's plan history lists asks and decisions with member, owner, plan and dates, so "who approved this plan" is a lookup, not an excavation.
  - 4. The member's own ask history is visible to them, including declined notes, so the asking side of the record is not one-sided.
  - 5. The list is a record, not a metric: it appears in no analytics and no digest (RPT-002), because who asked for what is nobody's chart.
  - 6. A test runs the lifecycle and asserts an audit row per state with the price facts frozen at decision.
  - 7. A test reads the history and asserts both sides' views.
  - 8. A test asserts the list appears in no analytic surface.
- **Data:** the request rows and their audit rows (PLC-001).
- **API and events:** part of the request routes. No new events.
- **UI:** the plan history.
- **Repo placement:** core `packages/core/src/billing/plan-requests.ts` (`new`), tests (`new`).
- **Dependencies:** PLC-001, PLC-002, PRM-040, RPT-002.
- **Acceptance:**
  - [ ] An audit row per state change.
  - [ ] Decision-time price facts are frozen in the row.
  - [ ] The history answers who asked and who decided.
  - [ ] The member sees their own side.
  - [ ] No analytic or digest carries it.
- **Test plan:** an audit test; a frozen-facts test; a both-sides test; a no-analytics test.
- **Sources:** our design.
- **Baseline:** `[ ]` no plan history exists.
- **Arabic and RTL:** The history is translated; dates and prices use the locale's formats.
