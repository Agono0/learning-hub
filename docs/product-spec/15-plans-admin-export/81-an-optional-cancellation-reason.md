# 15.81 An optional cancellation reason

Header: repo read at branch head `45bf663f` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the small question at the exit door: why are you leaving, if you feel like saying. Cancellation is 61's file (CNL-001's family).

Read in the tree before writing:

- CNL-001 makes cancellation one clean act with its consequences named; a reason question must never become friction, a gate, or a guilt trip on that path.

### XSV-001 The cancellation confirm offers one optional reason question, skippable without a second thought

- **Parent / sub-features:** root of 15.81. Children XSV-002 (what the answers become), XSV-003 (what the question never does).
- **What it does:** The cancel confirm carries one optional question - a short stated list of reasons plus an "other, prefer not to say" - and the cancel works identically whether or not it is answered.
- **Rules and edge cases:**
  - 1. The question is one control with a handful of stated choices and a free-text "other", never a required field, a multi-step survey or a "tell us more" gate, because the exit door must open with the same effort whether or not the user talks.
  - 2. The confirm's primary action stays the cancellation itself, with the question visually secondary, because the button the user came for is cancel, not "continue to survey."
  - 3. The stated choices are honest and few (price, missing feature, switching tool, project ended, other), reviewed like copy, because a reason list that omits the true reasons collects lies, and one that runs long collects abandonment.
  - 4. The answer is stored attached to the cancellation event, never to the person's profile, because it is feedback about the product at a moment, not a trait of the human.
  - 5. A test cancels with and without an answer and asserts both complete identically.
  - 6. A test asserts the stored answer attaches to the event.
- **Data:** `cancellations(reason_choice, reason_text)` on the cancellation record (`new` columns, migration placeholder).
- **API and events:** the cancellation write path (CNL-001's family). The cancel event carries the optional reason.
- **UI:** the question on the confirm.
- **Repo placement:** the cancellation flow beside 61's file (`new`), tests (`new`).
- **Dependencies:** CNL-001, CNL-002.
- **Acceptance:**
  - [ ] Optional in fact, not in theory.
  - [ ] Cancellation stays primary.
  - [ ] Answer on the event, not the person.
- **Test plan:** a both-ways test; a storage test.
- **Sources:** our design.
- **Baseline:** `[ ]` no reason question exists.
- **Arabic and RTL:** The choices are translated; the free text keeps the user's script.

### XSV-002 Answers aggregate into a stated report for the team, never per-person dashboards

- **Parent / sub-features:** XSV-001. Children XSV-002.1 (the aggregate), XSV-002.2 (the limits).
- **What it does:** The team sees cancellation reasons as counts over stated periods with the free texts readable per response, in the admin view; there is no per-user churn profile built from them.
- **Rules and edge cases:**
  - 1. The report is counts by reason over a chosen period, because the question the data answers is "what makes people leave", and that is a distribution, not a list of names.
  - 2. Free texts are readable alongside the counts with the workspace's name, per SUP-001's discipline's stated exception for data the user volunteered for this purpose, because the words are the point and the context is one click of legitimate need.
  - 3. No per-person or per-workspace churn scoring is built from reasons, stated in the entry's rule, because an exit interview that follows the person around is surveillance with a polite face.
  - 4. The report's period and sample size are stated, because a count of two presented like a trend is a story, not data.
  - 5. A test asserts the aggregate shape and the stated sample size.
  - 6. A test asserts no per-workspace score view exists.
- **Data:** reads the cancellation records (XSV-001).
- **API and events:** the admin read path.
- **UI:** the reasons report in the admin view.
- **Repo placement:** the admin reporting beside 09's file (`new`), tests (`new`).
- **Dependencies:** XSV-001, SUP-001.
- **Acceptance:**
  - [ ] Counts over periods, sizes stated.
  - [ ] Volunteered texts readable, scoped.
  - [ ] No churn scoring.
- **Test plan:** an aggregate test; a no-score test.
- **Sources:** our design.
- **Baseline:** `[ ]` no reasons report exists.
- **Arabic and RTL:** The report is translated; free texts keep their script.

### XSV-003 The answer never changes the cancellation's terms, and no win-back offer appears on the confirm

- **Parent / sub-features:** XSV-001. Children XSV-003.1 (no conditional terms), XSV-003.2 (no save attempts).
- **What it does:** Whatever the user picks, the cancellation proceeds on the same terms; the confirm carries no counter-offer, discount pop-up or retention interstitial.
- **Rules and edge cases:**
  - 1. The reason never alters the period's end, the refund path or any term, per CNL-001's clean edges, because a cancel flow that bargains is a flow that punishes honesty with hassle.
  - 2. No retention offer appears in the cancel path, stated in the design rule, because the user who clicked cancel already made the decision the offer would relitigate, and RFD-001's and DSC-001's families own the honest channels for price conversations.
  - 3. A later win-back mail, if one ever exists, is its own stated mechanism with its own consent, never a side effect of this question, because answering "too expensive" is feedback, not a subscription to a discount drip (`proposal`).
  - 4. A test picks "price" and asserts identical terms and no offer UI.
- **Data:** no new storage.
- **API and events:** none new.
- **UI:** the absence of interstitials, verified.
- **Repo placement:** the cancellation flow beside 61's file, tests (`new`).
- **Dependencies:** XSV-001, CNL-001, DSC-001, RFD-001.
- **Acceptance:**
  - [ ] Terms never depend on the answer.
  - [ ] No offers in the cancel path.
  - [ ] Any win-back is separately consented.
- **Test plan:** a terms test.
- **Sources:** our design.
- **Baseline:** `[ ]` no such rules exist.
- **Arabic and RTL:** Nothing to translate; the rule is an absence.
