# 21.21 Reporting a group or a room itself

**Status:** reachable - `packages/core/src/moderation/reports.ts` exists and the import graph reaches it; `packages/core/tests/moderation-reports.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on SOC-1308 (reporting something said in a room), SOC-1504 (a safeguarding report from inside a session), SOC-1507 (who may read a safeguarding record) and SOC-1801..1808 (roles). Grounded in `packages/core/src/online/index.ts` (`filterContentSafety` at line 136, the 500-character message limit, the room code alphabet) and in the group tables in `packages/db/src/schema.ts` (`guilds`, `guildMembers` with `role`, the moderation path behind SOC-1507). Reporting a message already exists in this lane; this file covers reporting a group, a room or a person's conduct across several messages, and it states what the app can and cannot do about it.

### SOC-2101 Reporting a group, a room or a pattern rather than one message

- **Parent / sub-features:** SOC-1308, area 21. Children SOC-2103 (the record), SOC-2104 (a leader reported).
- **What it does:** A person can report a group or a room itself, and can attach up to a stated number of messages as evidence, without having to file one report per message.
- **Rules and edge cases:**
  - 1. A report has a subject: a group, a room, or a person's conduct, and the subject is one of those three rather than free text.
  - 2. A report may attach up to a stated number of messages (`proposal`: 10) from the same group or room, each by its id, and no message content is copied into the report.
  - 3. The reporter picks a category from a fixed list, and the list is the same one the message report uses, per SOC-1308.
  - 4. A report about conduct outside a room, such as in a direct message, is filed under the person subject and states that the evidence is not in the app.
  - 5. A reporter may write up to 1000 characters of their own account of what happened, and that text is the only free text in the report.
  - 6. A report about a group the person is no longer in is still accepted, and the report says they have left.
  - 7. A person can have a stated number of open reports (`proposal`: 5), and a further report is refused with the open ones listed.
  - 8. A test files a report with three attached messages and asserts the report row holds three ids and no message bodies.
- **Data:** `reports` (`new`): reporter_id, subject_kind, subject_id, category, note, state, created_at.
- **API and events:** `POST /api/reports`. Events: `report.filed` (`new`).
- **UI:** the report sheet with the category list and the attachment picker.
- **Repo placement:** `packages/core/src/moderation/reports.ts` (`new`).
- **Dependencies:** SOC-1308, SOC-1507.
- **Acceptance:**
  - [x] The subject is one of the three kinds.
  - [x] Attachments are ids and no content is copied.
  - [x] The reporter's own note is the only free text.
  - [x] The open-report limit is enforced and listed.
- **Test plan:** the three-attachment test; an open-limit test; a left-the-group test.
- **Sources:** `packages/core/src/online/index.ts:136` (`filterContentSafety`), SOC-1308.
- **Baseline:** `[~]` the subject report model, the ids-only attachments, the receipt, routing and the read record exist; the report sheet's attachment picker is a text field of ids.
- **Arabic and RTL:** The sheet mirrors; the note field reads right to left when the reporter writes in Arabic.

### SOC-2102 What the reporter is told, and what they are told they will not get

- **Parent / sub-features:** SOC-2101. Children SOC-2106 (the other side).
- **What it does:** A reporter gets a receipt and a stated expectation, and is not promised an outcome the app cannot deliver.
- **Rules and edge cases:**
  - 1. Filing returns a receipt with the report id and the time, and the reporter can quote it, per LMS-092's pattern.
  - 2. The receipt states that the reporter will not be told what action was taken about another person.
  - 3. The reporter is told that their own report is not visible to the reported person, and that the reported person is not told who filed it.
  - 4. A reporter is told if a report needs more information, in one message, and the report stays open until they answer or a stated period passes.
  - 5. The reporter is never asked to confront the person, and no message suggests it.
  - 6. A reporter who is also a member of the group is not removed from it by filing, and their membership is unchanged.
  - 7. The receipt and any follow-up carry no content from the reported messages.
  - 8. A test files a report and asserts the receipt text states the no-outcome rule and contains no reported content.
- **Data:** none beyond SOC-2101.
- **API and events:** the report path. Events: `report.receipt.sent` (`new`).
- **UI:** the receipt and the follow-up message.
- **Repo placement:** `packages/core/src/moderation/reports.ts` (`new`).
- **Dependencies:** SOC-2101.
- **Acceptance:**
  - [x] A receipt with an id and time is returned.
  - [x] The no-outcome rule is stated.
  - [x] Anonymity to the reported person is stated.
  - [x] No reported content appears in the receipt.
- **Test plan:** the receipt-text test; an anonymity-statement test; a needs-more-info test.
- **Sources:** SOC-1507 (who may read a record), LMS-092 (the receipt pattern).
- **Baseline:** `[x]` implemented in `packages/core/src/moderation/reports.ts`.
- **Arabic and RTL:** The receipt is written in both languages and the id stays Latin inside the sentence.

### SOC-2103 The report record, and who may read it

- **Parent / sub-features:** SOC-2101, SOC-1507.
- **What it does:** A report is read by the people who handle it and by nobody in the group, and the record says who read it.
- **Rules and edge cases:**
  - 1. A report is readable by the moderation path defined in SOC-1507 and by no group role, including a leader, per SOC-1806.
  - 2. Each read is recorded with who and when, and the read list is visible to the moderation path only.
  - 3. The report holds the category, the reporter's note, the attached message ids and the state, and no copy of message text.
  - 4. A group leader who is the subject of a report cannot read it and cannot remove it, per SOC-2104.
  - 5. The record is kept for a stated period (`proposal`: 365 days) and then deleted, per REL-604, and a safeguarding report follows SOC-1507's longer rule instead.
  - 6. A report's state is one of a fixed set: open, needs information, closed with action, closed without action.
  - 7. A closed report keeps its closing reason code, and the code set is fixed so a count can be published later without reading notes.
  - 8. A test reads a report as a group leader and asserts a refusal, and a test asserts a read is recorded.
- **Data:** `reports` (from SOC-2101) plus `report_reads` (`new`).
- **API and events:** `GET /api/reports/:id`. Events: `report.read` (`new`).
- **UI:** the moderation view.
- **Repo placement:** `packages/core/src/moderation/reports.ts` (`new`).
- **Dependencies:** SOC-2101, SOC-1507, SOC-1806.
- **Acceptance:**
  - [x] No group role can read a report.
  - [x] Reads are recorded.
  - [x] The record holds no message text.
  - [x] States and closing reasons are fixed sets.
- **Test plan:** the leader-refusal test; a read-recording test; a state-set test.
- **Sources:** SOC-1507, REL-604.
- **Baseline:** `[x]` implemented in `packages/core/src/moderation/reports.ts`.
- **Arabic and RTL:** The moderation view is English; a reporter's Arabic note displays right to left inside it.

### SOC-2104 A report about the person who runs the group

- **Parent / sub-features:** SOC-2103, SOC-1802.
- **What it does:** A report about a leader goes somewhere the leader cannot reach, and the group is not told.
- **Rules and edge cases:**
  - 1. A report whose subject is a leader or an officer is routed to the moderation path directly, with no group-level step.
  - 2. The leader is not told a report exists, and no group setting reveals it.
  - 3. The leader cannot delete the group to erase a report, and a report survives the group's closure, per SOC-1805.
  - 4. A group with an open report against its leader can still be used, and no banner marks it.
  - 5. The reporter is told their report went outside the group, in one line, so they know it was not ignored by a peer.
  - 6. A moderation action against a leader is recorded in the group's record, per SOC-1807, without the reporter's identity.
  - 7. A leader who is removed by a moderation action has their groups transferred or closed under SOC-1805's rule, and the report is not the mechanism for that transfer.
  - 8. A test files a report against a leader and asserts no group-visible row, a routing to moderation, and the reporter's one-line notice.
- **Data:** none beyond SOC-2101.
- **API and events:** the report path with a routing rule. Events: `report.routed.external` (`new`).
- **UI:** the reporter's one-line notice.
- **Repo placement:** `packages/core/src/moderation/reports.ts` (`new`).
- **Dependencies:** SOC-2103, SOC-1802, SOC-1805.
- **Acceptance:**
  - [x] A leader report skips the group entirely.
  - [x] The leader is not told.
  - [ ] The report survives the group's closure.
  - [x] The reporter is told it went outside.
- **Test plan:** the leader-report routing test; a group-closure test; a notice test.
- **Sources:** SOC-1802, SOC-1805, SOC-1507.
- **Baseline:** `[ ]` no routing rule.
- **Arabic and RTL:** The notice is one sentence in both languages.

### SOC-2105 Several reports about the same group, and what a pattern does not do

- **Parent / sub-features:** SOC-2104. Children SOC-2106.
- **What it does:** Repeated reports about one group or person are counted and surfaced, and the count never suspends anyone automatically.
- **Rules and edge cases:**
  - 1. Reports are counted by subject and by category, and the count is visible in the moderation view with the period it covers.
  - 2. No count triggers an automatic suspension, removal or group closure, and no threshold exists in code.
  - 3. A count of reports is not evidence, and the view states that in one line beside the number.
  - 4. Reports from the same reporter about the same subject within a stated period (`proposal`: 30 days) are grouped and counted once in the pattern view, while each remains a separate record.
  - 5. A report filed and withdrawn by its reporter is excluded from the count and keeps its record with a withdrawn state.
  - 6. A count is never shown to a group or to the reported person.
  - 7. The pattern view is readable by the same people as the report itself, per SOC-2103.
  - 8. A test files five reports about one group and asserts a count of five and that no group state changed.
- **Data:** none beyond SOC-2101; the count is a query.
- **API and events:** `GET /api/reports/patterns`. Events: none.
- **UI:** the pattern line in the moderation view.
- **Repo placement:** `packages/core/src/moderation/reports.ts` (`new`).
- **Dependencies:** SOC-2104, SOC-2103.
- **Acceptance:**
  - [ ] Counts are shown with their period.
  - [ ] No threshold suspends anything.
  - [ ] The count is labelled as not evidence.
  - [ ] A withdrawn report is excluded from the count.
- **Test plan:** the five-report test; a withdrawn-report test; a no-auto-action test.
- **Sources:** SOC-1507, our design.
- **Baseline:** `[ ]` no pattern view.
- **Arabic and RTL:** The count uses the user's numerals and the label is one sentence.

### SOC-2106 The person a report is about

- **Parent / sub-features:** SOC-2105, SOC-2102.
- **What it does:** A person who is the subject of a report learns only what changes for them, and can answer through a stated path.
- **Rules and edge cases:**
  - 1. The subject is not told a report exists while it is open, and is not told who filed it at any point.
  - 2. If a moderation action follows, the subject is told the action, its period and the reason code, and nothing about the reporter.
  - 3. The subject can answer once through the support path in REL-1507, and the answer is attached to the report record as their statement.
  - 4. A statement is kept with the report and expires with it, per SOC-2103.
  - 5. A subject who is a leader is handled under SOC-2104 and receives the same action notice.
  - 6. No public marker appears on a group or a profile while a report is open.
  - 7. A moderation action against a person is visible to them in their own record, and to nobody else in the group.
  - 8. A test takes a moderation action and asserts the subject sees the action, period and reason code and no reporter identity.
- **Data:** `reports.subject_statement` (`new` column).
- **API and events:** `POST /api/reports/:id/statement`. Events: `report.statement.added` (`new`).
- **UI:** the action notice to the subject.
- **Repo placement:** `packages/core/src/moderation/reports.ts` (`new`).
- **Dependencies:** SOC-2105, REL-1507.
- **Acceptance:**
  - [ ] No notice while a report is open.
  - [ ] An action notice names the action, period and reason code.
  - [ ] The subject can answer once through support.
  - [ ] No public marker exists.
- **Test plan:** the action-notice test; a statement-once test; a no-public-marker test.
- **Sources:** SOC-1507, REL-1507.
- **Baseline:** `[ ]` no subject path.
- **Arabic and RTL:** The notice is written in both languages and states the period as a duration.

### SOC-2107 What the filter catches before any report exists

- **Parent / sub-features:** SOC-2101, SOC-1305.
- **What it does:** The safety filter blocks a message at the door in stated cases, and the file is honest that a filter is a rule set and not a judgement.
- **Rules and edge cases:**
  - 1. `filterContentSafety` runs on a message before it is accepted into a room, and a blocked message is refused with a plain reason rather than posted and removed.
  - 2. The filter is a fixed rule set and calls no model, so its behaviour is the same offline and online.
  - 3. The filter's categories are named in the product's terms, and a person can see which category their message hit.
  - 4. A blocked message is not stored, and the sender can edit and send again.
  - 5. The filter does not read a private note, a card or a journal entry, and it runs only on content being shared into a shared space.
  - 6. A report can be filed about something the filter allowed, which is the ordinary case, and the file says so.
  - 7. The filter's rule list is not published, because publishing it invites evasion, and the categories are published instead.
  - 8. A test sends a message in each blocked category and asserts a refusal with the category named, and a test asserts the message is not stored.
- **Data:** none.
- **API and events:** the room message path. Events: `message.blocked` (`new`).
- **UI:** the refusal notice with the category.
- **Repo placement:** `packages/core/src/online/index.ts:136` (exists).
- **Dependencies:** SOC-2101, SOC-1305.
- **Acceptance:**
  - [ ] A blocked message is refused, not posted then removed.
  - [ ] No model is called.
  - [ ] The category is named to the sender.
  - [ ] Nothing blocked is stored.
- **Test plan:** the per-category refusal test; a not-stored test; a re-edit-and-send test.
- **Sources:** `packages/core/src/online/index.ts:136` (`filterContentSafety`).
- **Baseline:** `[x]` the filter exists; the category naming does not.
- **Arabic and RTL:** The refusal notice is written in both languages and names the category in the sender's language.

### SOC-2108 What reporting cannot do

- **Parent / sub-features:** SOC-2107.
- **What it does:** The file states the limits of a reporting system in this product, so nobody waits for a response the app does not promise.
- **Rules and edge cases:**
  - 1. There is no 24-hour staffing promise, and the receipt states a review expectation rather than a response time.
  - 2. The app does not investigate, interview or compel anyone, and it holds no power beyond its own surfaces.
  - 3. It cannot remove a person from another platform, and it cannot recover evidence from outside the app.
  - 4. It cannot act on a report about conduct it cannot see, and the receipt says the report is a record rather than a case with evidence.
  - 5. It does not tell the reporter the outcome about another person, per SOC-2102.
  - 6. It does not publish report statistics that could identify a small group, and any published count has a minimum size below which it is not shown.
  - 7. A safeguarding concern follows SOC-1501..1508 rather than this file, and the report sheet routes it there in one line.
  - 8. A test asserts the receipt contains no response-time promise, and a test asserts a published count below the minimum size is suppressed.
- **Data:** none.
- **API and events:** none.
- **UI:** the receipt and the published counts.
- **Repo placement:** `packages/core/src/moderation/reports.ts` (`new`).
- **Dependencies:** SOC-2107.
- **Acceptance:**
  - [ ] No response time is promised.
  - [ ] The limits are stated in the receipt.
  - [ ] Small-group counts are suppressed.
  - [ ] Safeguarding routes elsewhere in one line.
- **Test plan:** the receipt-wording test; a small-count suppression test; a routing test.
- **Sources:** SOC-1501..1508, our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The statement is written in both languages and reads as plain sentences.
