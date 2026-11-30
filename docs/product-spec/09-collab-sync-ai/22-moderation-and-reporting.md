# 09.22 Moderation and reporting in shared spaces

Repo facts checked at commit 37105ab against `packages/core/src/online/index.ts` (`filterContentSafety(text)` returning `{ clean, isClean }`, word list `spam, scam, phishing, hack, exploit, malware, warez`), COL-026 (comment edit, delete and moderation), COL-031 (roles and permission matrix), COL-085 (room chat limits and content filter), COL-087 (moderation inside a room), COL-175 (reporting a problem from a shared page), HIS-029 (activity log). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

Today a word filter runs on public online content and a learner can report a bug. Nothing lets a member report a person's shared page, a comment or a room message, and no one decides what happens next. These entries give shared spaces one report path, one record of it, and a removal that can be undone.

### COL-250 Reporting shared content

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-250.1 to COL-250.3
- **What it does:** Adds a report action on a comment, a room message, a shared page and a channel, with a short reason list and an optional note.
- **Rules and edge cases:**
  1. A report is available on any comment, room message, page and channel the reporter can already see; it never reveals content they could not open.
  2. Reasons are a closed list: harassment, spam, personal information, sexual content, dangerous content, other.
  3. The reporter sees one confirmation sentence and no further detail about what happens to the report.
  4. A second report of the same item by the same person updates the first instead of adding a duplicate.
  5. A reporter cannot report their own content, and the action is absent rather than disabled.
  6. Reporting never removes the item for the reporter until a moderator acts, unless the reporter also blocks the author (COL-252).
  7. A report on a comment carries the comment text at report time, so a later edit cannot erase what was reported.
  8. A report from a guest still reaches the workspace owner, because the owner is the only moderator there (COL-031).
  9. A test asserts a duplicate report updates rather than inserts and that reporting your own item is not offered.
- **Data:** `content_reports` (id, workspace_id, target_kind, target_id, reporter, reason, note, text_at_report, state, at); migration: new migration, number assigned at implementation.
- **API and events:** `POST /api/collab/reports`; event `report.created` to the moderators of that scope.
- **UI:** report action in the comment menu, the message menu and the page menu; a sheet with the reason list and one optional note field.
- **Repo placement:** `packages/core/src/moderation/index.ts` (new); `packages/db/src/repos/reports.ts` (new); handler `apps/web/src/server/handlers/collab/reports/route.ts` (new); components in `apps/web/src/components/collab/`.
- **Dependencies:** COL-026, COL-031, COL-085, COL-175, HIS-029.
- **Acceptance:**
  - [ ] A report is offered only where the reporter can already see the content.
  - [ ] A duplicate report updates the first.
  - [ ] The comment text is captured at report time.
  - [ ] A guest's report reaches the owner.
- **Test plan:** unit tests over the create path; a handler test for the duplicate case; a UI test that the action is absent on your own content.
- **Sources:** none external.
- **Baseline:** [ ] No report action exists on shared content; only a bug report path is described in COL-175.
- **Arabic and RTL:** Reason labels are Arabic-ready; the note field takes Arabic text with its own direction and no forced alignment.

### COL-251 What a report records and who sees it

- **Parent / sub-features:** parent COL-250, children COL-251.1 to COL-251.2
- **What it does:** States the record of a report and limits its audience to the moderators of the scope, so a report never becomes public gossip.
- **Rules and edge cases:**
  1. A report record holds the target, the reporter, the reason, the note, the text at report time, the time and the state.
  2. States are a closed set: `open`, `reviewing`, `actioned`, `dismissed`, `withdrawn`.
  3. Only workspace owners and the platform's moderation role can read reports for a scope; members see none.
  4. The reported author sees that content was reported only when an action changes their content, never who reported it.
  5. A reporter can withdraw a report while it is `open`.
  6. The record keeps the reason and the note after an action, because the record explains why content was removed.
  7. Report counts per author are visible to moderators as a number, not as a list of reporters.
  8. A report older than the retention window for reports is deleted with its note, and the deletion is logged (HIS-073).
  9. A test asserts a member cannot read a report about their own content and that withdrawal is refused after `actioned`.
- **Data:** `content_reports` state column plus `resolved_by`, `resolved_at`, `action_taken`; retention key `reports` (HIS-200).
- **API and events:** `GET /api/collab/reports?scope=` for moderators; `POST /api/collab/reports/:id/withdraw`; event `report.resolved`.
- **UI:** moderator queue grouped by scope, with one row per report and a state filter.
- **Repo placement:** `packages/core/src/moderation/state.ts` (new); handler under `apps/web/src/server/handlers/collab/reports/`; page `apps/web/app/settings/moderation/page.tsx` (new).
- **Dependencies:** COL-250, COL-031, HIS-073, HIS-200.
- **Acceptance:**
  - [ ] A member cannot read a report about their own content.
  - [ ] Withdrawal is refused after an action.
  - [ ] The note is deleted with the report at expiry.
- **Test plan:** unit tests over the state machine; an authorization test per role; a retention test for the note.
- **Sources:** none external.
- **Baseline:** [ ] No report record and no moderator queue exist.
- **Arabic and RTL:** State labels are Arabic-ready; the queue keeps the target's text in its own direction inside an isolating span.

### COL-252 The word filter and where it applies

- **Parent / sub-features:** parent COL-250, children COL-252.1 to COL-252.2
- **What it does:** States which surfaces run the existing word filter and what a match does, so a false positive never silently eats a learner's sentence.
- **Rules and edge cases:**
  1. The filter runs today over public online content with the list `spam, scam, phishing, hack, exploit, malware, warez`, and returns a cleaned string with a clean flag.
  2. A match on a public channel name or description blocks the write with a message; the learner edits rather than losing the text.
  3. A match inside a private workspace comment or note never blocks the write; the item is flagged for moderators only if it is also reported (COL-250).
  4. The filter matches whole words case-insensitively and does not match inside a longer word, so "hacker" does not match "hack" as a separate token.
  5. Arabic and mixed-script text is checked with the same list plus an Arabic list, and a match reports the language of the rule that matched.
  6. A match never rewrites the stored text; it either refuses the write or leaves the text unchanged.
  7. The word list is data, not code, and a change to it is recorded with the actor and time (HIS-220 pattern).
  8. A test asserts a private comment containing a listed word is stored unchanged.
- **Data:** `filter_terms` (term, language, scope, added_by, added_at); no change to message tables.
- **API and events:** filter applied in the write path; event `filter.changed` on list change.
- **UI:** refusal message names the word position, not the word itself, so the learner can fix it without a hint sheet.
- **Repo placement:** `packages/core/src/online/index.ts` (`filterContentSafety`), `packages/core/src/moderation/filter.ts` (new), handler writes in `apps/web/src/server/handlers/`.
- **Dependencies:** COL-250, COL-085, COL-225.
- **Acceptance:**
  - [ ] A private comment with a listed word is stored unchanged.
  - [ ] A public channel name with a listed word is refused, not rewritten.
  - [ ] Whole-word matching holds for "hacker".
  - [ ] A list change is recorded with actor and time.
- **Test plan:** unit tests per surface and per matching rule; an Arabic list test; a test that stored text is never rewritten.
- **Sources:** none external.
- **Baseline:** [~] `filterContentSafety` exists with the seven-word list; it is applied to public online content only and has no Arabic list, no scopes and no change record.
- **Arabic and RTL:** Matching covers Arabic terms and Arabic script folding (alef forms, taa marbuta); the refusal message is Arabic-ready and keeps the position number in Western digits.

### COL-253 Removing content from a shared workspace

- **Parent / sub-features:** parent COL-250, children COL-253.1 to COL-253.3
- **What it does:** Gives an owner one removal action with a stated effect per target kind, so a removal is predictable and reversible.
- **Rules and edge cases:**
  1. Removing a comment hides it from members with a line saying it was removed by an owner; the text stays for moderators.
  2. Removing a room message deletes it for everyone present and for later readers, and the room shows no gap marker.
  3. Removing a page moves it to trash under the workspace, so it is restorable (HIS-001).
  4. Removing a member's attachment removes the reference and keeps the object until the trash window ends (HIS-004).
  5. An owner cannot remove their own ownership record; they transfer ownership first (COL-183).
  6. A removal asks for a reason from the closed list and stores it with the action.
  7. A removal notifies the author once, with the reason and the appeal path (COL-255), and never names the reporter.
  8. Two owners removing the same item at once produce one removal and one no-op, not two log entries.
  9. A test asserts each target kind has exactly one removal effect and that the author is notified once.
- **Data:** `moderation_actions` (id, report_id, target_kind, target_id, action, reason, actor, at); comment rows gain `removed_by`, `removed_at`.
- **API and events:** `POST /api/collab/moderation/actions`; events `content.removed`, `author.notified`.
- **UI:** moderator queue action bar with the reason list; removed comment renders as one line for members.
- **Repo placement:** `packages/core/src/moderation/actions.ts` (new); handler under `apps/web/src/server/handlers/collab/moderation/`; comment rendering in `apps/web/src/components/collab/`.
- **Dependencies:** COL-250, COL-251, COL-183, HIS-001, HIS-004.
- **Acceptance:**
  - [ ] Each target kind has one stated removal effect.
  - [ ] A removed comment keeps its text for moderators.
  - [ ] The author is notified once, without the reporter's identity.
  - [ ] Concurrent removals log once.
- **Test plan:** unit tests per target kind; a concurrency test for double removal; a UI test for the member-facing removed line.
- **Sources:** none external.
- **Baseline:** [ ] Only comment deletion by its author exists (COL-026); no owner removal action exists.
- **Arabic and RTL:** The removed-by-owner line and the notification are Arabic-ready; a removed comment's text keeps its own direction.

### COL-254 A removed item and its history

- **Parent / sub-features:** parent COL-253, children COL-254.1 to COL-254.2
- **What it does:** Keeps a removal visible in history and keeps the removed text out of member-facing history, so the record explains the gap without republishing what was removed.
- **Rules and edge cases:**
  1. The activity log records a removal with the target, the reason and the actor, and no copy of the removed text (HIS-029).
  2. A version history entry that contained a removed comment shows the comment count and states that a comment was removed, without the text.
  3. A restored version never brings back a removed comment; the comment stays removed.
  4. A moderator reading history sees the removed text with a marker, because the record is theirs to judge.
  5. A removal of a page does not remove the page's other history; the trash keeps it whole (HIS-081).
  6. A removed room message leaves no line in the room's later history.
  7. An export after a removal contains no removed comment text for a member, and contains it for an owner with a marker.
  8. A test asserts a restored version does not revive a removed comment.
- **Data:** removal markers on history rows; no new table.
- **API and events:** history read filters removed text per role; no new event.
- **UI:** history entry with a removed marker; owner export includes a separate removed section.
- **Repo placement:** history read in the version reader (HIS-020), plus export in `apps/web/src/server/handlers/`.
- **Dependencies:** COL-253, HIS-020, HIS-021, HIS-029, HIS-051.
- **Acceptance:**
  - [ ] A restored version does not revive a removed comment.
  - [ ] A member's export has no removed text.
  - [ ] An owner's export marks removed text.
- **Test plan:** unit tests over the history read per role; an export test for both roles; a restore test.
- **Sources:** none external.
- **Baseline:** [ ] No removal marker exists in history or export.
- **Arabic and RTL:** The removed marker is one translatable word; the export section heading is Arabic-ready.

### COL-255 Appeals and reversals

- **Parent / sub-features:** parent COL-253, children COL-255.1 to COL-255.2
- **What it does:** Gives the author one appeal per removal and gives an owner a reversal that puts the content back where it was.
- **Rules and edge cases:**
  1. An appeal is allowed once per removal, from the notification, within 14 days (proposal).
  2. An appeal carries an optional note and no requirement to argue; a single tap is a valid appeal.
  3. A reversal restores the item at its original position and timestamp, with a line saying it was restored after review.
  4. A reversal of a removed room message cannot restore it for people who were present, so the room shows a restored notice instead of the message.
  5. A reversal is recorded against the original action, so the log shows removal and reversal together.
  6. A second removal of the same item after a reversal needs a new report; the old report cannot be reused.
  7. An appeal that is not answered within the window is marked expired and the author is told once.
  8. A test asserts one appeal per removal and that a reversal restores position and timestamp.
- **Data:** `moderation_appeals` (id, action_id, author, note, state, at); states `open`, `granted`, `denied`, `expired`.
- **API and events:** `POST /api/collab/moderation/appeals`; events `appeal.created`, `appeal.resolved`.
- **UI:** appeal action in the author's notification; moderator queue shows appeals beside their action.
- **Repo placement:** `packages/core/src/moderation/appeals.ts` (new); handler under `apps/web/src/server/handlers/collab/moderation/`; notification component in `apps/web/src/components/`.
- **Dependencies:** COL-253, COL-254, COL-093, HIS-013.
- **Acceptance:**
  - [ ] One appeal per removal is enforced.
  - [ ] A reversal restores position and timestamp.
  - [ ] An unanswered appeal expires and is told once.
- **Test plan:** unit tests over the appeal state machine; a restore-position test; a notification test for the expired case.
- **Sources:** none external; the 14-day window is our proposal.
- **Baseline:** [ ] No appeal path and no reversal exist.
- **Arabic and RTL:** Appeal copy is Arabic-ready; the restored notice is one translatable sentence and the restored timestamp uses the learner's calendar setting.
