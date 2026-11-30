# 09.30 When a member's role changes mid-session

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (membership rows with a role; no session table), COL-031 (roles and permission matrix), COL-035 (removing a member and rotating keys), COL-174 (session expiry in a shared page), COL-212 (who owns a comment), HIS-152 (membership entries). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A role change is written to a membership row. Nothing states what happens to a page the member already has open, to a comment composer they are typing in, or to a live session they are in. These entries make the change take effect at a stated moment and tell the member plainly.

### COL-330 The moment a role change takes effect

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-330.1 to COL-330.3
- **What it does:** Fixes the rule that permissions are checked on every write and on every read of protected content, so a change applies at the next action rather than at the next sign-in.
- **Rules and edge cases:**
  1. A write is authorized against the member's role at the time of the write, not at the time the page was opened.
  2. A read of protected content re-checks the role on each request, and a denied read returns the denied state rather than stale content.
  3. A role change takes effect within one request; there is no cache longer than the request.
  4. A member's own pending edits are kept locally when a write is denied, so a demotion never destroys typed text (HIS-172).
  5. A role change never moves content or changes authorship.
  6. An owner's own demotion requires another owner to perform it, because an owner cannot demote the last owner (COL-031).
  7. A test asserts a write after a demotion is denied and that the local draft survives.
- **Data:** none beyond the membership row.
- **API and events:** role check in the authorization path; event `member.role_changed`.
- **UI:** the page shows the denied state on the next action, with the draft preserved.
- **Repo placement:** `packages/core/src/roles/check.ts` (new); authorization in `apps/web/src/server/handlers/`.
- **Dependencies:** COL-031, COL-035, HIS-172, COL-174.
- **Acceptance:**
  - [ ] A write is checked against the current role.
  - [ ] A denied write keeps the local draft.
  - [ ] No cache outlives the request.
  - [ ] The last owner cannot be demoted.
- **Test plan:** authorization tests across a change; a draft-survival test; a last-owner test.
- **Sources:** none external.
- **Baseline:** [~] Roles exist on membership rows; there is no stated check point and no draft preservation on denial.
- **Arabic and RTL:** The denied state copy is Arabic-ready; nothing else is direction-specific.

### COL-331 What a demoted member keeps open

- **Parent / sub-features:** parent COL-330, children COL-331.1 to COL-331.2
- **What it does:** States what stays on screen when a member loses a permission: what they can still read and what stops working.
- **Rules and edge cases:**
  1. Reading continues for content the new role can read; the page does not close on its own.
  2. Editing stops on the next save, with one message naming the missing permission.
  3. An open comment composer keeps its text and offers to copy it.
  4. Owner-only controls disappear on the next render, without a page reload.
  5. A member who loses the delete permission can no longer move anything to trash, and the action is absent.
  6. A live session continues with the narrower role, and a session that required the lost permission ends with a stated reason (COL-174).
  7. A test asserts reading continues, saving is refused and the controls are gone.
- **Data:** none.
- **API and events:** role check on each action; no new event.
- **UI:** controls removed, composer kept, one message on the failed save.
- **Repo placement:** `packages/core/src/roles/effects.ts` (new); components in `apps/web/src/components/`.
- **Dependencies:** COL-330, COL-031, COL-174.
- **Acceptance:**
  - [ ] Reading continues for permitted content.
  - [ ] Saving is refused with the permission named.
  - [ ] Composer text is kept and copyable.
  - [ ] Owner controls disappear without reload.
- **Test plan:** unit tests per permission; a composer test; a session-end test.
- **Sources:** none external.
- **Baseline:** [ ] No stated behaviour exists for an open page after a demotion.
- **Arabic and RTL:** The permission-named message is Arabic-ready; composer text keeps its own direction.

### COL-332 What a promoted member gains

- **Parent / sub-features:** parent COL-330, children COL-332.1 to COL-332.2
- **What it does:** Makes new controls appear without a reload and states which actions become available at once.
- **Rules and edge cases:**
  1. New controls appear on the next render, triggered by the role change event.
  2. A promotion to editor enables editing on the next save attempt even before the UI updates.
  3. A promotion does not grant access to private member layers (COL-211).
  4. A promotion to owner shows the settings and moderation entries, and no owner-only content.
  5. A promoted member is not added to any assignment or review automatically.
  6. A promotion that arrives while the member is offline applies on the next sync, with one line saying so.
  7. A test asserts a save succeeds after promotion before the UI re-renders.
- **Data:** none.
- **API and events:** role change event drives the render; no new event.
- **UI:** controls appear; a line states the new role once.
- **Repo placement:** `packages/core/src/roles/effects.ts`; components in `apps/web/src/components/`.
- **Dependencies:** COL-330, COL-211, COL-031.
- **Acceptance:**
  - [ ] A save succeeds immediately after promotion.
  - [ ] Private layers stay private.
  - [ ] No automatic assignment is created.
  - [ ] An offline promotion applies on sync with one line.
- **Test plan:** unit tests over the save path; a private-layer test; an offline test.
- **Sources:** none external.
- **Baseline:** [ ] No stated behaviour exists for an open page after a promotion.
- **Arabic and RTL:** The new-role line is one Arabic-ready sentence.

### COL-333 A role change during a live session

- **Parent / sub-features:** parent COL-330, children COL-333.1 to COL-333.2
- **What it does:** States what happens in a study room or a co-editing session when a participant's role changes, without dropping them silently.
- **Rules and edge cases:**
  1. A participant whose role narrows stays in the session if the new role may join.
  2. A participant whose role no longer allows joining is removed with a stated reason and their presence entry is removed.
  3. The session host is told once, without naming who changed the role.
  4. A role change never transfers room ownership automatically; the owner transfers it first (COL-183).
  5. A participant removed mid-session keeps their queued edits locally (HIS-172).
  6. A role change during a session is recorded in the activity log with actor and time.
  7. A test asserts the removal reason and that room ownership does not move.
- **Data:** none.
- **API and events:** role change event consumed by the room; event `session.participant_removed`.
- **UI:** one line in the room stating the removal; no modal.
- **Repo placement:** `packages/core/src/roles/session.ts` (new); `apps/worker/src/study-room.ts`.
- **Dependencies:** COL-330, COL-080, COL-183, HIS-172.
- **Acceptance:**
  - [ ] A narrowed role that may join stays.
  - [ ] A role that may not join is removed with a reason.
  - [ ] Room ownership does not move.
  - [ ] Queued edits survive removal.
- **Test plan:** unit tests per role pair; a host-notice test; a queued-edit test.
- **Sources:** none external.
- **Baseline:** [ ] No stated behaviour exists for a role change inside a live session.
- **Arabic and RTL:** The removal line is Arabic-ready; names keep their own direction.

### COL-334 Telling a member their role changed

- **Parent / sub-features:** parent COL-330, children COL-334.1 to COL-334.2
- **What it does:** Sends one plain message naming the old role, the new role and who changed it, and nothing more.
- **Rules and edge cases:**
  1. The member is told once per change, in the app, with both roles named.
  2. The message names the actor, because a role change is not anonymous.
  3. A member who is offline sees the message on the next sync, dated with the change time.
  4. The message states what changed in capability in one line, not as a permission table.
  5. A promotion sends the same message, not only a demotion.
  6. A role change is not sent as a push when the member has muted the workspace, and still appears in the app (COL-099).
  7. A test asserts one message per change with both roles named.
- **Data:** notification of class role; no new table.
- **API and events:** written by the role change path; event `member.role_changed`.
- **UI:** an in-app message with the two roles and the actor.
- **Repo placement:** `packages/core/src/roles/notify.ts` (new); notification routing in the existing module.
- **Dependencies:** COL-330, COL-099, COL-090.
- **Acceptance:**
  - [ ] One message per change.
  - [ ] Both roles are named.
  - [ ] The actor is named.
  - [ ] A muted member gets no push but sees the message.
- **Test plan:** notification-count tests; a mute test; an offline message test.
- **Sources:** none external.
- **Baseline:** [ ] No message is sent when a role changes.
- **Arabic and RTL:** Role names are Arabic-ready; the actor's name keeps its own direction.

### COL-335 A role change and the page being read

- **Parent / sub-features:** parent COL-330, children COL-335.1 to COL-335.2
- **What it does:** Prevents a role change from leaving a member on a page they may no longer read, and prevents a sudden blank screen.
- **Rules and edge cases:**
  1. A member whose role no longer permits the page sees one line explaining it and a link to the workspace home.
  2. The page's content is removed from the view and from the local cache for that member.
  3. A member whose role still permits reading stays where they are, with no interruption.
  4. A role change never redirects a member away from a page they may still read.
  5. The explanatory line does not reveal content, counts or names from the page.
  6. A cached copy held by the service worker is invalidated for that member on the next request (COL-291 order applies).
  7. A test asserts the line, the cache invalidation and the absence of content in both.
- **Data:** none.
- **API and events:** read authorization; no new event.
- **UI:** a single explanatory line with a home link.
- **Repo placement:** `packages/core/src/roles/effects.ts`; `apps/web/public/sw.js` cache invalidation.
- **Dependencies:** COL-330, COL-291, COL-205.
- **Acceptance:**
  - [ ] A lost page shows one line and a home link.
  - [ ] No content appears in the line.
  - [ ] The cached copy is invalidated.
  - [ ] A permitted page is not interrupted.
- **Test plan:** unit tests per role; a cache test; a component test for the line.
- **Sources:** none external.
- **Baseline:** [ ] No stated behaviour exists for the page being read at the moment of a change.
- **Arabic and RTL:** The line is one Arabic-ready sentence; the home link label is translatable.
