# 15.90 A renewal reminder

Header: repo read at branch head `ddb9e9af` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the mail that says the plan renews soon: when it goes, what it says, and when it must not go. The plan lifecycle is PLN-001's sketch family's; pausing is PSB-001's family; the mail discipline is MLG-001's family.

Read in the tree before writing:

- PSB-001 pauses renewal; nothing tells the owner a renewal is coming. A reminder is the difference between a subscription and a trap, and it is cheap to do honestly.

### RNR-001 One renewal reminder goes out a stated number of days before each renewal, with the date, the amount and the way out

- **Parent / sub-features:** root of 15.90. Children RNR-002 (who gets it), RNR-003 (when it must not go).
- **What it does:** A stated number of days before the plan renews, the billing contact gets one mail naming the plan, the renewal date, the amount and the links to change or cancel.
- **Rules and edge cases:**
  - 1. One mail per renewal, at a stated lead time (days), because a drip campaign of renewal reminders is marketing automation aimed at our own customer.
  - 2. The mail states the exact amount and currency as it will be charged, derived from the current plan and any standing discount (the discount family's), because "your plan renews soon" without the number is a reminder that reminds nothing.
  - 3. The way out is one link to the plan screen, where changing and canceling live, per the no-dark-pattern discipline, because a reminder whose cancel path is a scavenger hunt is a retention scheme with a greeting.
  - 4. Yearly plans get a longer stated lead time than monthly ones, because a yearly charge is twelve times the surprise.
  - 5. A test schedules renewals at both cadences and asserts the single mail, its lead time and its contents.
- **Data:** the reminder state derives from the plan record; the send is recorded on the mail log (`new` table, migration placeholder 070).
- **API and events:** a scheduler hook. Event `billing.renewal_reminded`.
- **UI:** the mail itself; the plan screen it links to.
- **Repo placement:** the billing service (`new`), tests (`new`).
- **Dependencies:** PLN-001, MLG-001, PSB-001.
- **Acceptance:**
  - [ ] One mail, stated lead time.
  - [ ] Exact amount and date.
  - [ ] One-link way out.
- **Test plan:** a cadence test.
- **Sources:** our design.
- **Baseline:** `[ ]` no renewal reminder exists.
- **Arabic and RTL:** The mail is translated with the figure rules of BIL-003.

### RNR-002 The reminder goes to the billing contact, and a workspace with no billing contact falls back to the owner

- **Parent / sub-features:** RNR-001. Children RNR-002.1 (the recipient rule), RNR-002.2 (the copy rule).
- **What it does:** The billing contact (BCT-003's family) receives the reminder; when none is set, the workspace owner does; extra recipients follow the copy family's rules (CPY-001's family).
- **Rules and edge cases:**
  - 1. One recipient of record per workspace, per the billing-contact rules, because a renewal reminder sprayed across the member list is a finance fact leaking into a group chat.
  - 2. The fallback to the owner is automatic and stated in the billing settings, because a workspace with no billing contact is common and the mail must still land somewhere accountable.
  - 3. The mail's language follows the billing mail language (MLL-001's family), because the reminder is billing mail.
  - 4. A test runs all three recipient shapes and asserts the right mailbox each time.
- **Data:** no new storage.
- **API and events:** the mail send path.
- **UI:** the recipient line in billing settings.
- **Repo placement:** the billing service (`new`), tests (`new`).
- **Dependencies:** RNR-001, BCT-003, CPY-001, MLL-001.
- **Acceptance:**
  - [ ] Billing contact of record.
  - [ ] Owner fallback, stated.
  - [ ] Mail language rules apply.
- **Test plan:** a recipient-shapes test.
- **Sources:** our design.
- **Baseline:** `[ ]` no recipient rule exists (no reminder exists).
- **Arabic and RTL:** The settings line is translated.

### RNR-003 No reminder goes for a paused, canceled, expiring-grace or free plan, and a plan changed after the reminder gets a corrected one only if the amount changed

- **Parent / sub-features:** RNR-001. Children RNR-003.1 (the suppression rule), RNR-003.2 (the correction rule).
- **What it does:** The reminder suppresses itself whenever renewal is not actually coming; if the amount changes after a reminder went out, one corrected mail goes, otherwise silence.
- **Rules and edge cases:**
  - 1. Paused (PSB-001), canceled (CNL-001's family), past-due and free plans send nothing, because a renewal reminder for a plan that will not renew is a lie with a date on it.
  - 2. The suppression derives from the plan state at send time, not at schedule time, because a cancel that lands the day before the reminder must win.
  - 3. A corrected mail goes only when the charged amount changes (discount applied, seat count changed), and it says what changed, because re-reminding for cosmetic plan edits is crying wolf at the mailbox.
  - 4. The send-time check and the correction rule are stated on the plan screen near the renewal date, because the owner deserves to know what mail to expect without reading the spec.
  - 5. A test cancels after scheduling and asserts suppression; a test changes the amount and asserts the one corrected mail.
- **Data:** the mail log rows.
- **API and events:** the scheduler hook.
- **UI:** the plan screen's renewal line.
- **Repo placement:** the billing service (`new`), tests (`new`).
- **Dependencies:** RNR-001, PSB-001, CNL-001.
- **Acceptance:**
  - [ ] Suppressed when nothing renews, checked at send time.
  - [ ] Corrected only on amount change.
  - [ ] Rules stated on the plan screen.
- **Test plan:** a suppression test; a correction test.
- **Sources:** our design.
- **Baseline:** `[ ]` no suppression or correction rules exist.
- **Arabic and RTL:** The plan screen line is translated.
