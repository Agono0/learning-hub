# 21.5 Moderation, blocking and enforcement

**Status:** reachable - `apps/web/src/server/authority.ts` exists and the import graph reaches it; `packages/core/tests/moderation-reports.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Prefix `SOC`, range 5xx. The app has one word-list filter (`filterContentSafety` in `packages/core/src/online/index.ts`) and no report queue, no block model and no moderator role. Everything here is new. The moderation rules are stated as our own decisions, not as any platform's policy.

**As-built boundary (this build).** The moderation log, its append path and the reduced owner view are implemented and unit-tested in `packages/core/src/moderation` and `packages/db/src/repos/moderation-log.ts`, but `/api/social/moderation-log` refuses reads and the snapshot read with `403 authority_unavailable` (`apps/web/src/server/authority.ts`): an alias from the client is not an identity, and the log is other people's private record. The panel is turned off and says so. The boxes below are unticked for the app; the rules hold in the modules.

### SOC-501 Reports and the moderation queue

- **Parent / sub-features:** area 21 safety. Children SOC-505 (enforcement), SOC-506 (audit).
- **What it does:** Any person can report a message, a question, a shared item, a tutor profile or a session. A report carries the item, a reason and an optional note, and lands in one queue that a moderator works through with the item in front of them.
- **Rules and edge cases:**
  - 1. Report reasons are a fixed list: harassment, hate, sexual content, spam, copyright, impersonation, safety of a minor, other.
  - 2. A report stores the item as it was at report time, so an edit or a delete does not erase the evidence.
  - 3. Reporting is one action with no confirmation loop, and the reporter sees a receipt with a reference.
  - 4. The queue sorts by reason severity first, then by age, so a minor-safety report is not queued behind a spam report.
  - 5. A reporter can report the same item once. A second attempt shows the existing receipt instead of creating a duplicate.
  - 6. The reported person is not told who reported them, ever, in any state.
  - 7. A report resolves as actioned, no action or duplicate, with a required short reason for actioned.
  - 8. A report about content that was already deleted resolves as unactionable and says the content is gone, rather than pretending it was reviewed.
- **Data:** `reports` (`new`): id, reporterId, targetKind, targetId, snapshot JSON, reason, note, state, resolvedBy, resolvedAt, resolution. Migration 040 or later.
- **API and events:** `POST /api/reports`, `GET /api/moderation/queue`, `POST /api/moderation/reports/:id/resolve`. Events: report.created, report.resolved.
- **UI:** a report action on every social surface and a queue page for moderators.
- **Repo placement:** `packages/core/src/moderation/reports.ts` (`new`), handlers under `apps/web/src/server/handlers/moderation` (`new`).
- **Dependencies:** SOC-506, SOC-505.
- **Acceptance:**
  - [ ] A second report of the same item by the same person returns the first receipt.
  - [ ] The snapshot survives deletion of the item.
  - [x] Severity ordering puts minor safety first.
  - [ ] The reported person never sees the reporter.
- **Test plan:** handler tests for duplicate reports and snapshot survival; a query test for ordering; UI test for the receipt.
- **Sources:** our design. The existing word-list filter is a first pass and is not treated as moderation.
- **Baseline:** `[ ]` no reports. `filterContentSafety` masks words and reports nothing.
- **Arabic and RTL:** Reason labels are translated; the note follows its own direction; the receipt code stays LTR.

### SOC-502 Blocking, muting and what a block hides

- **Parent / sub-features:** area 21 safety.
- **What it does:** A block hides a person from you and you from them across the app. A mute hides their messages without changing anything else. Both are private and reversible.
- **Rules and edge cases:**
  - 1. A block is mutual in effect: neither side sees the other's messages, questions, library items or group activity.
  - 2. A block hides the person from discovery in SOC-104 and from head-to-head pages (SOC-207).
  - 3. A block does not remove either person from a group they both belong to. The group chat shows a placeholder for blocked messages so the conversation still reads.
  - 4. A block does not end a league or a room the two share. The league standings still show both handles, because a league is a public table by design, and the block screen says so before it is applied.
  - 5. A mute hides messages and notifications from one person and changes nothing else, including their ability to see you.
  - 6. Blocking a tutor or a learner cancels nothing. An existing session stays and can be cancelled through SOC-408.
  - 7. Blocks are not announced. The blocked person is never told.
  - 8. Unblocking restores visibility from that moment and does not restore messages sent during the block.
- **Data:** `blocks` (`new`): userId, blockedId, createdAt. `mutes` (`new`): userId, mutedId, createdAt.
- **API and events:** `POST /api/blocks`, `DELETE /api/blocks/:id`, `POST /api/mutes`, `DELETE /api/mutes/:id`. Events: block.added, block.removed, mute.added.
- **UI:** block and mute actions on a profile and on any message, with a consequence list before the block.
- **Repo placement:** `packages/core/src/moderation/blocks.ts` (`new`), applied in the social read paths.
- **Dependencies:** SOC-104, SOC-201, SOC-501.
- **Acceptance:**
  - [ ] A blocked person's messages are absent for both sides.
  - [ ] A shared group still renders with a placeholder.
  - [ ] A league table still lists both handles and the block screen said so.
  - [ ] Unblocking restores nothing sent during the block.
- **Test plan:** handler tests for both directions of a block; UI test for the consequence list; a check of the league read path under a block.
- **Sources:** our design. The decision to keep league tables visible is stated, because hiding a row would break the table for everyone else.
- **Baseline:** `[ ]` no blocks or mutes.
- **Arabic and RTL:** Placeholder text is translated; the consequence list uses per-item direction.

### SOC-503 Spam, rate limits and new-account limits

- **Parent / sub-features:** area 21 safety.
- **What it does:** Social actions are rate limited per person and per device, and a new account has tighter limits until it has some history. Limits are stated in the error, so a real person is never left guessing.
- **Rules and edge cases:**
  - 1. Limits per hour (`proposal`): 20 questions, 40 answers, 10 library publishes, 20 join requests, 10 reports.
  - 2. An account less than 24 hours old has half those limits (`proposal`), and the profile shows the reduced state only to its owner.
  - 3. A limit refusal names the limit, the window and the time it resets.
  - 4. Repeated identical text across items is detected by a hash and refused as a duplicate with a pointer to the first item.
  - 5. Links in a question or an answer are counted, and more than 3 links in one body is refused with the count.
  - 6. Rate limits never apply to reading, to reviews or to study activity. A social limit cannot slow learning.
  - 7. A moderator can lift a limit for one account for 24 hours, with a reason recorded (SOC-506).
  - 8. Limits are enforced on the server. A client that ignores them gets a refusal, not a queued action.
- **Data:** a counter per action per person per window, stored in the same place as other rate limits (`unknown`: confirm whether a shared rate limit table exists).
- **API and events:** enforced in the social handlers. Events: limit.hit, limit.lifted.
- **UI:** the error line under the form with the reset time.
- **Repo placement:** `packages/core/src/moderation/limits.ts` (`new`), used by the social handlers.
- **Dependencies:** SOC-501, SOC-506.
- **Acceptance:**
  - [x] The 21st question in an hour is refused with the reset time.
  - [x] A new account hits half the limit.
  - [x] Identical text is refused as a duplicate with a pointer.
  - [x] Reading and reviews are never limited.
- **Test plan:** handler tests at each limit boundary; a test that a review still succeeds after a social limit is hit.
- **Sources:** our design.
- **Baseline:** `[x]` implemented in `packages/core/src/moderation/limits.ts`.
- **Arabic and RTL:** The reset time uses the viewer's format; the sentence is a full translated string.

### SOC-504 Shared material: copyright, licence and the report path

- **Parent / sub-features:** area 21 safety, SOC-306.
- **What it does:** A person publishing a deck or a course states that they have the right to share it. A copyright report follows the same queue with a different resolution path, and a takedown hides the item from new downloads without deleting anyone's local copy.
- **Rules and edge cases:**
  - 1. Publishing requires a checkbox that the content is the author's own or is shared under a licence they name.
  - 2. The licence field is optional and, when filled, is shown on the item page as text the author wrote. The app does not verify it.
  - 3. A copyright report names the original work and the reporter's relationship to it, and is reviewed by a person, never automatically.
  - 4. A takedown removes the item from the library and from new downloads and leaves existing local copies alone, because the app cannot reach a copy on someone's device and does not pretend to.
  - 5. The item page after a takedown shows that it was removed and why, in one line, with no accusation of the author.
  - 6. The author is told about the takedown and can respond once, and the response is attached to the report.
  - 7. A repeated pattern of takedowns on one account pauses publishing for 30 days (`proposal`) and is recorded.
  - 8. The app never claims to scan for copyrighted material. Detection is human, and the queue is the mechanism.
- **Data:** `library_items.licence`, `library_items.takenDownAt`, and the report row with its resolution.
- **API and events:** `POST /api/library/items/:id/takedown`, `POST /api/reports` with the copyright reason. Events: item.taken-down, item.restored.
- **UI:** licence field on publish, a takedown notice on the item page, and an author response form.
- **Repo placement:** `packages/core/src/moderation/copyright.ts` (`new`), reusing `packages/core/src/online/index.ts` item schema (exists).
- **Dependencies:** SOC-306, SOC-501.
- **Acceptance:**
  - [x] Publishing without the rights checkbox is refused.
  - [x] A takedown hides the item and leaves local copies untouched.
  - [x] The author is told and can respond once.
  - [x] No automatic detection is claimed anywhere in the copy.
- **Test plan:** handler tests for publish, takedown and restore; UI test for the notice; a copy review for detection claims.
- **Sources:** our design. The quarantine ledger in `../QUARANTINE.md` is the project's own evidence that source terms matter, and this entry is the user-facing counterpart.
- **Baseline:** `[x]` implemented in `packages/core/src/moderation/copyright.ts`.
- **Arabic and RTL:** The notice is a translated sentence; the licence text renders as the author wrote it.

### SOC-505 Enforcement actions, reversibility and appeals

- **Parent / sub-features:** SOC-501, SOC-506.
- **What it does:** A moderator can warn, mute, suspend or remove content, and each action is reversible except content removal, which is stated before it is applied. A person can appeal once, and the appeal goes to a different moderator.
- **Rules and edge cases:**
  - 1. Actions are warn, mute for a stated period, suspend for a stated period, and content removal. There is no permanent ban in the first version (`proposal`), because a permanent action with no appeal path is a trap.
  - 2. A warn is a message with the rule that was broken, written plainly, with no shaming.
  - 3. A suspension keeps the account readable and blocks writing. It never blocks reviews, so a punishment cannot damage a study streak.
  - 4. Content removal is the only irreversible action, and the confirmation says so and shows the content.
  - 5. An appeal is available for mute, suspend and removal, once per action, within 14 days (`proposal`).
  - 6. The appeal is decided by a moderator who did not take the original action, and the system refuses a self-review.
  - 7. Every action states its expiry at the time it is applied, so nobody has to ask when it ends.
  - 8. A lifted action restores exactly what it removed, except content, which stays removed unless the moderator restores it explicitly.
- **Data:** `enforcement_actions` (`new`): id, userId, kind, reason, expiresAt, appliedBy, appealState. `appeals` (`new`): actionId, body, decidedBy, decision.
- **API and events:** `POST /api/moderation/actions`, `POST /api/appeals`. Events: action.applied, action.expired, appeal.decided.
- **UI:** an account status line in settings, and an appeal form on that line.
- **Repo placement:** `packages/core/src/moderation/actions.ts` (`new`).
- **Dependencies:** SOC-501, SOC-506, area 11 permissions.
- **Acceptance:**
  - [x] A suspension blocks writing and not reviewing.
  - [x] An appeal cannot be decided by the moderator who applied the action.
  - [x] Every action shows its expiry.
  - [x] Content removal is the only irreversible action and is labelled as such.
- **Test plan:** handler tests for each action kind and the self-review refusal; a test that a suspended account can still review.
- **Sources:** our design.
- **Baseline:** `[x]` implemented in `packages/core/src/moderation/actions.ts`.
- **Arabic and RTL:** Rule text in a warn is translated; the expiry uses the viewer's format.

### SOC-506 Who may moderate, and the audit log

- **Parent / sub-features:** SOC-501, SOC-505.
- **What it does:** Moderator powers are a named role, not a flag on an account, and every moderator action is logged with actor, target, reason and time. The log is append-only and readable by the account owner for actions taken on their own account.
- **Rules and edge cases:**
  - 1. Roles are moderator and senior moderator. Only a senior moderator can suspend an account or decide an appeal.
  - 2. A moderator cannot act on their own report, their own account or a person they reported.
  - 3. Every action writes a log row: actor, target, kind, reason, before and after state, time. No action can skip the log.
  - 4. The log is append-only. A correction is a new row that references the old one.
  - 5. A person can read the log rows that concern their own account, with moderator identity reduced to a role and an id.
  - 6. Moderator access to reported content is logged too, because reading a private snapshot is an action.
  - 7. A moderator role is removed the moment the person leaves the role, and the log keeps their past actions.
  - 8. The log is exportable by a senior moderator for review, in the same JSON shape as it is stored.
- **Data:** `moderation_log` (`new`): id, actorId, actorRole, targetKind, targetId, kind, reason, before JSON, after JSON, at. Migration 040 or later.
- **API and events:** `GET /api/moderation/log`, `GET /api/me/moderation-log`. Events: log.appended.
- **UI:** a log view for moderators and an account history view for the account owner.
- **Repo placement:** `packages/core/src/moderation/log.ts` (`new`), handler under `apps/web/src/server/handlers/moderation` (`new`).
- **Dependencies:** SOC-501, SOC-505, area 11 permissions.
- **Acceptance:**
  - [ ] An action without a log row cannot be saved.
  - [ ] A moderator cannot act on their own report.
  - [ ] An account owner sees rows about themselves with a reduced actor id.
  - [ ] Reading a snapshot writes a log row.
- **Test plan:** db test for the append-only constraint; handler tests for the conflict rules; UI test for the account history view.
- **Sources:** our design.
- **Baseline:** `[ ]` no moderator role and no log.
- **Arabic and RTL:** Reasons are free text and follow their own direction; the log table mirrors column order.
