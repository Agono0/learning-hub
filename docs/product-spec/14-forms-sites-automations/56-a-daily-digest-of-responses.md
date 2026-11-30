# 14.56 A daily digest of responses

Header: repo read at branch head `1476745b` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the once-a-day mail: "your form got N responses yesterday." Telling the owner a response arrived is FRS-003 in `03-form-publishing-and-responses.md` (the per-response mail); the automation engine's template digests are `14-automation-actions-and-templates.md` (AUE's family, owner-built); the mail discipline is MLG-001's family.

Read in the tree before writing:

- FRS-003 owns the per-response notification; this file is the quiet alternative: one mail a day, and the two are a stated either-or per form.
- AUE's weekly-digest template is something the owner builds; this file is a built-in switch on the form, and the two are distinguished on the screen so nobody builds what already exists.
- The digest contains counts and the inbox link, never response content, per FRS-009's audience rules: mail is a less safe surface than the inbox.

### DDG-001 A form can send its owner one daily mail with the day's response count and the inbox link, instead of per-response mails

- **Parent / sub-features:** root of 14.56. Children DDG-002 (what the mail carries), DDG-003 (the timing and the silence rules).
- **What it does:** The owner switches the form's notifications from per-response mails to a daily digest: one mail at a stated hour in the workspace's timezone, with the day's counts and the inbox link.
- **Rules and edge cases:**
  - 1. The choice is per form and stated: per-response mails (FRS-003), the daily digest, or silence, because notification taste is the owner's and the default stays FRS-003's.
  - 2. The digest hour is stated in the workspace's timezone and shown on the settings screen, per the timezone discipline every scheduled thing in this repo follows, because "every morning" without a zone is a different promise in every chair.
  - 3. The digest contains counts only: how many responses arrived, how many are unread, and the inbox link, never response content, because mail leaks and the inbox authenticates (FRS-009's rule that the submitter's words live behind sign-in).
  - 4. A day with no responses sends no mail, stated in the setting's description, because a daily "nothing happened" mail is a subscription to noise, and silence is the honest signal here.
  - 5. Switching modes takes effect from the next boundary: pending per-response mails already queued still send, and the first digest covers from the switch, stated on the screen, because a notification mode that rewrites the past confuses the inbox it was meant to calm.
  - 6. A test switches to digest and asserts one mail at the stated hour with counts and no content.
  - 7. A test with a responseless day asserts no mail.
  - 8. A test switches modes mid-day and asserts the stated boundary behavior.
- **Data:** `forms.notify_mode, forms.digest_hour` (`new` columns), migration number placeholder.
- **API and events:** the form-settings write path and a scheduled job. Events `form.digest_sent`.
- **UI:** the notification mode choice on the form's settings with the hour.
- **Repo placement:** core `packages/core/src/forms/digest.ts` (`new`), mail templates (`new`), tests (`new`).
- **Dependencies:** FRS-003, FRS-009, MLG-001.
- **Acceptance:**
  - [ ] Per-form mode choice, three ways.
  - [ ] A stated hour in the workspace's timezone.
  - [ ] Counts only, never content.
  - [ ] Silent days send nothing.
- **Test plan:** a digest test; a silent-day test; a switch test.
- **Sources:** our design.
- **Baseline:** `[ ]` no daily digest exists; FRS-003 is per-response and AUE's digests are owner-built.
- **Arabic and RTL:** The mail and the setting are translated.

### DDG-002 The mail's counts are honest: arrivals, unread, and what the numbers cannot say

- **Parent / sub-features:** DDG-001. Children DDG-002.1 (the counts), DDG-002.2 (the honesty note).
- **What it does:** The digest states the day's arrivals and the current unread count, with one line naming what the numbers do not cover, following FAN-002's honesty discipline.
- **Rules and edge cases:**
  - 1. The counts are: responses that arrived in the covered day, and the unread total at send time, each labeled, because "5 new, 12 unread" is actionable and "17 responses" is arithmetic the owner must redo.
  - 2. The covered day is stated in the mail with its dates and timezone, because a digest that does not name its window gets compared against the wrong day and found lying when it was not.
  - 3. Withdrawn responses (RSP-001's family) count as arrived and are named as withdrawn in their own small count, because a count that hides withdrawals makes the inbox and the mail disagree.
  - 4. The mail names what it cannot say: it counts responses, not people, per FAN-001's rule, and repeat submissions by one person are counted as responses, stated once in the mail's footer.
  - 5. A test asserts the two counts, the window and the withdrawn line.
  - 6. A test asserts the footer note.
- **Data:** none beyond DDG-001.
- **API and events:** the digest job. No new events.
- **UI:** the mail's body.
- **Repo placement:** core `packages/core/src/forms/digest.ts` (`new`), tests (`new`).
- **Dependencies:** DDG-001, FAN-001, FAN-002, RSP-001.
- **Acceptance:**
  - [ ] Arrivals and unread, labeled.
  - [ ] The window is named.
  - [ ] Withdrawals are their own count.
  - [ ] The not-people note is in the footer.
- **Test plan:** a counts test; a footer test.
- **Sources:** our design.
- **Baseline:** `[ ]` no digest content exists.
- **Arabic and RTL:** The mail is translated; numerals use the locale's digits.

### DDG-003 The digest is a convenience with an off switch in every mail, and a failing address stops it like any workspace mail

- **Parent / sub-features:** DDG-001. Children DDG-003.1 (the off switch), DDG-003.2 (the bounce rule).
- **What it does:** Every digest carries a one-action off switch for that form's digest; a bouncing address follows the same mail-state discipline as every workspace mail.
- **Rules and edge cases:**
  - 1. Each digest mail carries a one-action link that switches the form back to silence, requiring the owner's sign-in, stated, because an off switch that needs no sign-in is an off switch anyone with the mail can press, and one that needs a support ticket is not an off switch.
  - 2. A bouncing digest address follows MLG-001's family rules: the bounce is recorded, the digest stops after the stated bounce threshold, and the settings screen shows the stopped state with the reason, because a digest into a dead mailbox is work done for nobody, counted as done.
  - 3. Stopping the digest never touches the responses or the inbox, stated on the off screen, because a notification preference is not a data decision, and the two must never share a button.
  - 4. A form with the digest on shows the mode and the hour on its settings screen at all times, per the announce-before-enforce pattern, because a daily mail whose origin is a mystery is spam with good credentials.
  - 5. A test uses the off link and asserts the mode flips with sign-in required.
  - 6. A test bounces the address past the threshold and asserts the stopped state with its reason.
- **Data:** the mail state columns follow MLG-001's family pattern (`new` columns on the form row), migration number placeholder.
- **API and events:** the off link is a signed action route (`new`). Events `form.digest_stopped`.
- **UI:** the settings screen's mode display and the stopped state.
- **Repo placement:** core `packages/core/src/forms/digest.ts` (`new`), tests (`new`).
- **Dependencies:** DDG-001, MLG-001, TWN-001.
- **Acceptance:**
  - [ ] One-action off, sign-in required.
  - [ ] Bounces stop the digest with a shown reason.
  - [ ] Stopping never touches data.
  - [ ] The mode is visible at all times.
- **Test plan:** an off-link test; a bounce test.
- **Sources:** our design.
- **Baseline:** `[ ]` no digest management exists.
- **Arabic and RTL:** The off screen is translated.
