# 14.65 An email address field

Header: repo read at branch head `eb818542` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the email address answer type: validation, the confirmation option, and the rules around the most identifying field a form can carry. The field model is FFM-001's family; FRS-006 owns who a submission is from; the receipt mail is `28-a-receipt-email-for-the-respondent.md`; who the owner may see is FRS-009.

Read in the tree before writing:

- FFM-002's type list has no email type; FRS-006 rule 7 already speaks of "an email field" as the thing that lets the owner see the submitter's address, so this file gives that mention its definition.
- No paid services: no deliverability verification API. Syntax and domain-shape checks only, stated plainly.

### EMF-001 An email field validates syntax and domain shape, states what it checks, and never promises the mailbox exists

- **Parent / sub-features:** root of 14.65, in FFM-002's field-picker family. Children EMF-002 (the confirmation option), EMF-003 (what the address may be used for).
- **What it does:** The respondent enters an address; the field checks syntax and a plausible domain, stores the address lowercased, and rejects bad input in its own words.
- **Rules and edge cases:**
  - 1. Validation is a stated syntax rule plus a domain that has a dot and plausible characters, run on entry and at submit per FFM-003's twice-validated rule, with the field's own error words per FFM-002, because "invalid" on an email field is the most common form error on the internet and deserves better.
  - 2. The stored address is lowercased in full, with the typed form shown back in the confirmation, because case in the local part is theoretically meaningful and practically a trap, and one stored form keeps matching and export sane.
  - 3. No mailbox verification: no lookup, no probe, stated in the field's help, because the only honest verification is sending mail, and that is EMF-002's explicit, optional act.
  - 4. Plus-addressing and internationalized domains are accepted and stored as typed, because refusing "+" rejects real Gmail users and refusing non-ASCII domains rejects real Arabic-world addresses.
  - 5. The field never autofills from a guessed identity: an anonymous form stays anonymous until the respondent types (FRS-006's family), because a prefilled address is a leak of who we think is answering.
  - 6. A test validates a spread of good and bad addresses and asserts the stated errors.
  - 7. A test submits a plus address and an internationalized domain and asserts acceptance.
- **Data:** the response value stores the lowercased address string; no new table.
- **API and events:** the response submit path with the field's error codes.
- **UI:** the input with its help line and inline error.
- **Repo placement:** core `packages/core/src/forms/fields.ts` (`new`), tests (`new`).
- **Dependencies:** FFM-002, FFM-003, FRS-006.
- **Acceptance:**
  - [ ] Stated syntax and domain checks only.
  - [ ] Lowercased storage, typed form echoed.
  - [ ] No verification claim.
  - [ ] No prefill from guessed identity.
- **Test plan:** a validation spread test; an internationalized test.
- **Sources:** our design.
- **Baseline:** `[ ]` no email type exists in FFM-002's list.
- **Arabic and RTL:** The address input stays left to right as addresses are, inside a mirrored layout, per the form's mixed-direction rule.

### EMF-002 The owner can require address confirmation, and the response states whether the address was confirmed

- **Parent / sub-features:** EMF-001. Children EMF-002.1 (the confirm flow), EMF-002.2 (the response's stated trust).
- **What it does:** With confirmation on, the submit flow sends a code or link to the typed address and completes the response only after it is confirmed; the response row carries the confirmed state.
- **Rules and edge cases:**
  - 1. Confirmation is an owner toggle, off by default, stated on the form when on, because the extra step costs respondents and must be the owner's stated choice, not a surprise gate.
  - 2. The code or link expires on a stated timer and the response is held in a stated pending state until then, per FRS-004's exactly-once discipline, because a half-submitted response that quietly expires is data nobody knows they lost.
  - 3. The response row and every export state confirmed or unconfirmed beside the address, per the response inbox's honesty rules, because the difference between "typed" and "proved" is the whole point of the toggle.
  - 4. The confirmation mail rides the ordinary workspace mail path with its stated states, never a side channel, because deliverability honesty is MLG-001's family's job and mail that lies about its state is worse than no mail.
  - 5. A test completes the confirm flow and asserts the response's confirmed state.
  - 6. A test lets the code expire and asserts the pending state and its expiry.
- **Data:** the response row's confirmed flag and the pending state (existing response status space, `new` values where needed).
- **API and events:** the submit path. Events `form.response.confirmation_sent`, `form.response.confirmed`.
- **UI:** the confirm step after submit and the inbox's confirmed marker.
- **Repo placement:** core `packages/core/src/forms/fields.ts` (`new`), the confirm flow beside FRS-004's path, tests (`new`).
- **Dependencies:** EMF-001, FRS-004, FRS-006, FFM-003.
- **Acceptance:**
  - [ ] Off by default, stated when on.
  - [ ] Pending state with a stated timer.
  - [ ] Confirmed status on row and export.
- **Test plan:** a confirm test; an expiry test.
- **Sources:** our design.
- **Baseline:** `[ ]` no confirmation flow exists.
- **Arabic and RTL:** The confirm step and its mail are translated and mirror.

### EMF-003 A collected address is used only for what the form stated, and every send path checks

- **Parent / sub-features:** EMF-001. Children EMF-003.1 (stated uses), EMF-003.2 (the checks).
- **What it does:** Receipt mail (28's file) and any automation using the address require the form to have stated that use at collection; the response export carries the stated uses beside the address.
- **Rules and edge cases:**
  - 1. The field carries the owner's stated purpose line, shown with the field, per the same purpose discipline as the phone field (PHN-003), because an address is a contact channel and collection is not consent.
  - 2. The receipt toggle sends one receipt about this response only, per 28's file, and marketing or follow-up sends are out of scope unless the purpose covers them, because a receipt that becomes a newsletter is how forms end up in spam folders forever.
  - 3. An automation that would mail a collected address refuses to activate without a covering purpose, per the automation engine's activation discipline (INT-001's family), because the check must live where the send is built.
  - 4. The export carries the purpose line beside the address, because the data's limit should travel with the data.
  - 5. A test activates a mailing automation against an address without a covering purpose and asserts the refusal.
  - 6. A test exports and asserts the purpose column.
- **Data:** the purpose text on the field definition (existing form schema).
- **API and events:** automation activation check; event `form.automation.purpose_blocked`.
- **UI:** the purpose input in field settings, shown on the form.
- **Repo placement:** core `packages/core/src/forms/fields.ts` (`new`), the automation check in `05-automation-engine.md`'s module, tests (`new`).
- **Dependencies:** EMF-001, PHN-003, FRS-001, INT-001.
- **Acceptance:**
  - [ ] Purpose required and shown.
  - [ ] Activation refuses an uncovered send.
  - [ ] Export carries the purpose.
- **Test plan:** a refusal test; an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` no purpose mechanism exists for email fields.
- **Arabic and RTL:** The purpose line is the owner's words, never machine-translated.
