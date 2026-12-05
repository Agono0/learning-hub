# 15.76 A renewal reminder before the charge

**Status:** reachable - `packages/core/src/billing/renewal-reminder.ts` exists and the import graph reaches it; `packages/core/tests/renewal-reminder.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `4e72dc11` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the mail that arrives before the money leaves: the renewal reminder. Cancellation terms are 61's file (CNL-001's family); the billing contact is BCT-003's family; the mail discipline is MLG-001's family; the upcoming price after an offer ends is PCM-002's family.

Read in the tree before writing:

- CNL-002 keeps the period's end date visible everywhere; the reminder is the proactive form of the same honesty, and its content must match those screens to the digit (BIL-001).

### RNM-001 The billing contact gets one reminder a stated number of days before each renewal charge, naming the amount, the date and the way out

- **Parent / sub-features:** root of 15.76. Children RNM-002 (what the mail must get right), RNM-003 (quiet renewals and suppressed reminders).
- **What it does:** A stated number of days before the renewal charge, the billing contact receives one reminder with the exact upcoming amount, the charge date and a link to the subscription screen.
- **Rules and edge cases:**
  - 1. One reminder per renewal, never a drip, per IDO-002's once-plainly discipline, because renewal dread marketing is not our business model.
  - 2. The amount in the mail is the true upcoming charge including stated tax handling, matching the subscription screen to the digit, per BIL-001's same-numbers rule, because a reminder that lowballs the charge is worse than none.
  - 3. The mail names the cancellation path and its honest terms (cancel any time, effective at period end, CNL-001), because a reminder that hides the exit is a trap with a calendar.
  - 4. The send is scheduled from the provider's stated renewal date and reschedules if that date moves, because a reminder that arrives after the charge is a receipt with worse timing.
  - 5. The mail carries the workspace name and the plan name in words, because the billing contact of three workspaces must not have to log in to know which one renews.
  - 6. A test schedules a renewal and asserts one mail with amount, date, exit and names.
  - 7. A test moves the renewal date and asserts the reminder moves.
- **Data:** the scheduled reminder row (`new`, migration placeholder) keyed to the subscription and period.
- **API and events:** the scheduler seam. Event `billing.renewal_reminded`.
- **UI:** the mail itself; the subscription screen it links to.
- **Repo placement:** core `packages/core/src/billing/renewal-reminder.ts` (`new`), the mail path (MLG-001's family), tests (`new`).
- **Dependencies:** CNL-001, CNL-002, BCT-003, BIL-001.
- **Acceptance:**
  - [ ] One mail, exact amount, true date.
  - [ ] The exit is named with its terms.
  - [ ] The mail follows date moves.
- **Test plan:** a scheduling test; a date-move test.
- **Sources:** our design.
- **Baseline:** `[ ]` no renewal reminder exists.
- **Arabic and RTL:** The mail is translated, figures format per BIL-003, and the layout mirrors.

### RNM-002 The reminder reflects the real upcoming invoice: discounts ending, seat changes and plan changes are all priced in

- **Parent / sub-features:** RNM-001. Children RNM-002.1 (the priced-in cases), RNM-002.2 (the figures' source).
- **What it does:** The amount the reminder names is the amount the upcoming invoice will carry, computed from the same facts: seats now, discounts and their ends, the billing period.
- **Rules and edge cases:**
  - 1. An offer ending at this renewal (PCM-002's family) means the reminder shows the full price and says the offer ends, because that renewal is exactly the one the reminder exists for.
  - 2. A seat count that changed during the period is priced as the invoice will price it, per BIL-001's seat-line rule, because "reminder said 5 seats, invoice said 8" is a trust-killing pair of documents.
  - 3. A pending plan change effective at this renewal (41's and 36's families) is priced in and named, because the reminder that ignores a scheduled change reminds about a fiction.
  - 4. The figures come from the same computation path the invoice will use, not a parallel estimate, per BIL-001's discipline, because two computations of one number eventually disagree in public.
  - 5. A test ends an offer at renewal and asserts the full-price reminder with the end named.
  - 6. A test changes seats mid-period and asserts the reminder matches the invoice.
- **Data:** no new storage; the reminder reads the invoice preview path.
- **API and events:** the invoice preview seam (`new`).
- **UI:** the mail's figures.
- **Repo placement:** core `packages/core/src/billing/renewal-reminder.ts` (`new`), tests (`new`).
- **Dependencies:** RNM-001, BIL-001, PCM-002, ENT-004.
- **Acceptance:**
  - [ ] Offer ends priced in and named.
  - [ ] Seat changes priced in.
  - [ ] One computation path with the invoice.
- **Test plan:** an offer-end test; a seat-change test.
- **Sources:** our design.
- **Baseline:** `[ ]` no priced reminder exists.
- **Arabic and RTL:** The figures and their notes are translated per BIL-003.

### RNM-003 A cancelled, paused or trial workspace gets no renewal reminder, and the suppression is itself visible

- **Parent / sub-features:** RNM-001. Children RNM-003.1 (the suppressions), RNM-003.2 (the visibility).
- **What it does:** When no charge is coming - cancelled renewal (61's file), paused subscription (62's file), or a trial (ENT-005's family) - no reminder sends, and the subscription screen says none is scheduled.
- **Rules and edge cases:**
  - 1. A cancelled renewal sends no reminder, because the only mail a cancelled renewal needs is none, and a "your renewal is coming" mail for a cancelled plan is a scare tactic by accident.
  - 2. A paused subscription (PSB-001's family) sends no reminder during the pause; the resume notice owns that conversation, because two mails about one date is one mail too many.
  - 3. A trial's end has its own stated mail discipline (ENT-005's family) and no renewal reminder rides along, because a trial is not a subscription and treating it as one is the dark pattern this industry is rightly hated for.
  - 4. The subscription screen shows whether a reminder is scheduled and when, because "will you warn me before charging" deserves a visible answer, not faith.
  - 5. A test cancels, pauses and trials, and asserts no reminder in each case with the screen's stated line.
- **Data:** the reminder row's state (RNM-001).
- **API and events:** covered by RNM-001's event with its suppressed states.
- **UI:** the reminder line on the subscription screen.
- **Repo placement:** core `packages/core/src/billing/renewal-reminder.ts` (`new`), tests (`new`).
- **Dependencies:** RNM-001, CNL-001, PSB-001, ENT-005.
- **Acceptance:**
  - [ ] No reminder without a coming charge.
  - [ ] The suppression is visible on screen.
- **Test plan:** a suppression test.
- **Sources:** our design.
- **Baseline:** `[ ]` no suppression rules exist.
- **Arabic and RTL:** The screen line is translated.
