# 09.14 Collaboration errors and recovery

Repo facts checked at commit 37105ab against `packages/core/src/collaborative/` (no transport error surface), `apps/web/src/server/handlers/collaborative/` and COL-018 (collaboration error states) and COL-005 (operation transport). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

An error in a shared page is read by several people at once, so the wording and the recovery path matter more than in a solo screen: one member's retry must not look like the page is broken to everyone. These entries fix the closed error set, what each one says, and what the app does next.

### COL-170 The closed error set

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-170.1 to COL-170.3
- **What it does:** Lists every failure a collaboration surface can report, so a message can be mapped to a cause and a cause to a next action.
- **Rules and edge cases:**
  1. The set is: `offline`, `reconnecting`, `permission-denied`, `page-closed`, `rate-limited`, `payload-too-large`, `version-gap`, `conflict-detected`, `session-expired`, `unknown-error`.
  2. Each has one sentence in the learner's language, one next action and one log code; no surface invents a new message.
  3. `unknown-error` is the only catch-all and its message never contains a stack trace, an HTTP status or an internal name.
  4. `permission-denied` names what was refused (edit, comment, share) and offers to request access when the workspace allows it.
  5. `page-closed` is terminal for that page and offers the workspace list; it is never shown for a page that still exists.
  6. `session-expired` offers re-authentication in place and preserves the unsent draft.
  7. `rate-limited` states when to retry in plain time ("in a minute") and never blames the learner.
  8. `conflict-detected` is not an error state in the UI; it routes to the conflict view, and the error entry exists only for logs.
  9. A test asserts one message and one action per code, and that no code has an empty action.
  10. A new failure mode without a code is a bug, and the fallback path is `unknown-error` with a log entry naming the source module.
- **Data:** no new table. Error codes live in one module with the message keys.
- **API and events:** shared error module in `packages/core/src/` marked `new`; UI map in `apps/web/src/`.
- **UI:** inline error rows with one sentence and one action.
- **Repo placement:** `packages/core/src/` (error module), `apps/web/src/` (messages).
- **Dependencies:** COL-018, COL-005, COL-038.
- **Acceptance:**
  - [ ] Every code has one message and one action in a table test.
  - [ ] No message contains a status code or internal identifier.
  - [ ] `conflict-detected` never renders as an error.
- **Test plan:** unit test over the code table; a text scan test for forbidden tokens.
- **Sources:** none external.
- **Baseline:** [ ] No shared error surface exists.
- **Arabic and RTL:** Messages are written in Arabic for `ar` rather than translated word for word; each message is one sentence so it does not wrap into a two-line block that reads badly at narrow widths.

### COL-171 One member's failure is not everyone's message

- **Parent / sub-features:** parent COL-170, children COL-171.1 to COL-171.3
- **What it does:** States that a failure is shown to the person it happened to and not broadcast, so a shared screen does not fill with other people's retries.
- **Rules and edge cases:**
  1. Transport failures are local to the device that had them; they never appear in the page for other members.
  2. A page-level notice exists only for failures that affect everyone, and the set is exactly two: the page was closed by an owner, and the workspace was deleted.
  3. A member whose connection dropped shows as `offline` in presence (COL-083) rather than an error for others.
  4. A member's failed operation is retried locally and, if it never succeeds, is reported to that member only, with their unsent edit preserved.
  5. The activity log never records a member's transport failure, because it is not a change to the workspace.
  6. A member who cannot reach the server sees their own banner and can keep editing locally (HIS-034); others see them as offline.
  7. A notice that affects everyone is written by the server as a page state change, not pushed as a message, so a late joiner sees the same state.
  8. Rate limiting is per member and per device, and the message appears only to the member who hit it.
  9. A page-closed notice cannot be dismissed by a member; it is a state, and the page opens read-only with the reason.
  10. A test with two clients asserts that a forced failure on one produces no notice on the other.
- **Data:** page state fields for `closed_at`, `close_reason`, `workspace_deleted_at`.
- **API and events:** page state read; no broadcast message channel for errors.
- **UI:** local banner for the affected member; read-only state for everyone on a closed page.
- **Repo placement:** error surface in `apps/web/src/`, page state in the page read path.
- **Dependencies:** COL-170, COL-080, HIS-034, COL-083.
- **Acceptance:**
  - [ ] A forced failure on one client produces no notice on the other, proven by a two-client test.
  - [ ] A closed page opens read-only with the reason for every member.
  - [ ] A rate-limited member sees the message alone.
  - [ ] No transport failure reaches the activity log.
- **Test plan:** two-client integration tests; a log assertion.
- **Sources:** none external.
- **Baseline:** [ ] No shared error handling exists.
- **Arabic and RTL:** Banners are single localized sentences at the top of the content column, not floating overlays, so they do not cover text in either direction.

### COL-172 Recovering an unsent edit

- **Parent / sub-features:** parent COL-170, children COL-172.1 to COL-172.3
- **What it does:** States what happens to text a member typed when a send fails, since losing typed words is the failure people remember.
- **Rules and edge cases:**
  1. An unsent edit is kept in the editor with a pending marker until it is acknowledged or the member discards it.
  2. A reload with unsent edits restores them from a local draft keyed by page and block, and the editor says the text was restored.
  3. A restored draft is not applied to the page until the member confirms, because the page may have changed while they were away.
  4. Confirming a restored draft applies it as a normal edit; discarding removes the draft with one confirmation.
  5. A draft older than 7 days (proposal) is offered once and then deleted if ignored.
  6. Drafts are local and never synced, so a member cannot see their own draft on another device.
  7. A draft never contains a comment draft and a block edit under the same key, so a restore cannot mix them.
  8. If the block the draft belonged to was deleted, the draft is offered as a new block at the end of the page rather than silently dropped.
  9. A failed send keeps the pending marker and offers retry; three failures show the banner and keep the draft.
  10. Nothing about a draft is written to history until it is applied.
- **Data:** local `drafts` (page_id, block_id, kind, text, updated_at).
- **API and events:** editor draft path; local events `draft.saved`, `draft.restored`.
- **UI:** restored-draft notice with apply and discard; pending marker on the block.
- **Repo placement:** editor in `apps/web/src/`, local table in `packages/db/src/schema.ts`.
- **Dependencies:** COL-170, COL-171, HIS-034, HIS-010.
- **Acceptance:**
  - [ ] A reload restores unsent text and does not apply it automatically.
  - [ ] A draft for a deleted block is offered as a new block.
  - [ ] Discarding asks once and removes the draft.
  - [ ] Drafts never sync, asserted on payload content.
- **Test plan:** editor tests with a simulated reload; a deleted-block draft test; a payload assertion.
- **Sources:** none external. The 7 day draft window is a proposal.
- **Baseline:** [ ] No draft persistence exists.
- **Arabic and RTL:** The restored-draft notice is one localized sentence; restored text keeps its own paragraph direction.

### COL-173 A page that changes while you are away

- **Parent / sub-features:** parent COL-170, children COL-173.1 to COL-173.3
- **What it does:** States what a member is told when they return to a page that changed a lot, so a large remote change is not mistaken for their own loss.
- **Rules and edge cases:**
  1. On return, if more than 20 blocks changed (proposal), the page shows a summary line: blocks changed, members who changed them, and the time range.
  2. The summary is one line with an expand, not a modal, so returning to a page is not interrupted.
  3. A block the member was editing that changed remotely shows a marker on that block and a compare action.
  4. The compare shows the member's last known text and the current text, with the same two choices as a conflict (COL-123 keeps theirs, take theirs).
  5. A remote deletion of a block the member had selected shows a line where the block was, not a silent jump.
  6. The summary never counts the member's own changes made on another device as remote, because they are theirs; the same member's device is labelled as their own device.
  7. A page that changed while the member was away and that they cannot edit shows the summary without compare actions.
  8. The summary is shown once per return and does not repeat on every navigation.
  9. A page with no changes shows nothing at all, not a "no changes" line.
  10. The summary's counts match the history entries the member can see, so the two views agree.
- **Data:** per-member `last_seen_at` per page; change counts derived from history.
- **API and events:** page read includes the since-summary; no new route.
- **UI:** one summary line with expand; per-block markers with compare.
- **Repo placement:** page read path, editor view.
- **Dependencies:** COL-170, HIS-140, HIS-143, COL-123.
- **Acceptance:**
  - [ ] A return after 25 changed blocks shows the summary.
  - [ ] The member's own changes from another device are labelled as their own.
  - [ ] Counts match visible history entries in a test.
  - [ ] A no-change return shows nothing.
- **Test plan:** integration tests with two devices and a forced change set; a count agreement test.
- **Sources:** none external. The 20 block threshold is a proposal.
- **Baseline:** [ ] No return summary exists.
- **Arabic and RTL:** The summary line uses locale digits and localized time ranges; the expand control sits at the inline-end.

### COL-174 Session expiry in a shared page

- **Parent / sub-features:** parent COL-170, children COL-174.1 to COL-174.3
- **What it does:** States what happens when a member's sign-in expires while they are editing with others, since this is the failure most likely to look like a crash.
- **Rules and edge cases:**
  1. An expired session keeps the page readable in a frozen state and shows one line asking to sign in again, with the reason.
  2. Unsent edits are kept as drafts (COL-172) and are not lost by the expiry.
  3. Signing in again returns the member to the same page and same scroll position, and re-applies their pending edits only after they confirm.
  4. Other members see the expired member as offline, not as an error.
  5. A session that expires while a member is only reading does not interrupt them until they act; the sign-in line appears on the first action.
  6. Signing in with a different account is possible and the draft is not carried over, because it belonged to the previous account; the notice says so.
  7. A member whose account lost access to the page during expiry lands on the permission message, not on the page.
  8. The expiry is recorded locally for diagnostics and never in the activity log.
  9. A page left frozen for more than an hour (proposal) closes to the workspace list with a re-open action.
  10. A test asserts the draft survives an expiry and a re-sign-in.
- **Data:** no new table; drafts per COL-172.
- **API and events:** auth middleware; local diagnostics entry.
- **UI:** frozen state with a sign-in line; scroll position restored.
- **Repo placement:** auth path in `apps/web/src/`, editor state.
- **Dependencies:** COL-170, COL-172, COL-035.
- **Acceptance:**
  - [ ] A draft survives expiry and re-sign-in.
  - [ ] Other members see offline, not an error.
  - [ ] A different-account sign-in does not carry the draft.
  - [ ] An hour-long freeze closes to the workspace list.
- **Test plan:** tests with a forced token expiry; a two-account sign-in test.
- **Sources:** none external. The one hour window is a proposal.
- **Baseline:** [ ] No shared-page auth handling exists.
- **Arabic and RTL:** The sign-in line is one localized sentence with the action beside it at the inline-end.

### COL-175 Reporting a problem from a shared page

- **Parent / sub-features:** parent COL-170, children COL-175.1 to COL-175.3
- **What it does:** States what a member can send when something goes wrong, and what is left out, because a report from a shared page can carry other people's content.
- **Rules and edge cases:**
  1. A report includes the error code, the page id, the app version, the schema version, the platform and the time.
  2. It does not include page content, comment text, member names, other members' handles or attachment names by default.
  3. A member may add a description, and it is their own words, clearly authored by them.
  4. A member may opt to attach a screenshot, and the screenshot is their choice, with a note that it may show others' content.
  5. A report never includes the local database file or an export.
  6. Reports are sent to the app's own support channel and never posted into the workspace.
  7. A workspace owner cannot require members to file reports, and cannot see another member's reports.
  8. A report from a guest includes the guest link id, never the token.
  9. The report form states what is included before sending, as a list.
  10. A test asserts that a report body contains no page text for a fixture page with a marker string.
- **Data:** no new table. Report payload built at send time.
- **API and events:** `POST /api/reports`; event `report.sent`.
- **UI:** report dialog with the included-fields list and an optional screenshot.
- **Repo placement:** report route in `apps/web/src/server/handlers/`, dialog in `apps/web/src/`.
- **Dependencies:** COL-170, COL-032, area 25 privacy rules.
- **Acceptance:**
  - [ ] A report body contains no page text, proven by a marker-string test.
  - [ ] The included list is shown before sending.
  - [ ] A guest report contains the link id and no token.
  - [ ] No report is visible to a workspace owner.
- **Test plan:** route tests with a marker-string fixture; a token-absence assertion.
- **Sources:** none external.
- **Baseline:** [ ] No in-app report path exists.
- **Arabic and RTL:** The included list is plain label and value rows; the description field follows the text direction of what the member types.
