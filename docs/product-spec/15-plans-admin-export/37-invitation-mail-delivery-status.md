# 15.37 Invitation mail delivery status

**Status:** reachable - `packages/core/src/admin/invite-mail.ts` exists and the import graph reaches it; `packages/core/tests/admin-invite-mail.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `76314cea` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the awkward minute after inviting someone: did the mail land, and what to do when it did not. Invitations are `14-invitations-and-joining.md` (INV-001); resending is INV-002's family; the member list is ADX-001.

Read in the tree before writing:

- No invitation or mail table exists in `packages/db/src/schema.ts`, so every row here is `[ ]` new with a migration placeholder.
- INV-001 owns creating and sending the invitation; this file owns the delivery states of that mail and the owner's actions on them, and it never re-owns the invitation itself.
- Mail sending is the platform's own path; this file states what the product shows from it, not how the path works inside.

### MLG-001 Every invitation shows where its mail is, in stated states

- **Parent / sub-features:** root of 15.37. Children MLG-002 (the failures), MLG-003 (what the owner does).
- **What it does:** Each invitation in the list carries its mail's delivery state, sent, delivered, bounced or complained, with the time of the last change, so "I invited them" has a checkable ending.
- **Rules and edge cases:**
  - 1. The states are a stated closed set: sending, sent, delivered, bounced, complained, and the list row shows the current one with the time it last changed, never a bare "invited".
  - 2. The states come from the mail path's own events, so the row says what the mail system knows, never what the UI hopes.
  - 3. A delivered state means the receiving server accepted it, and the row's own note says delivery is not reading, because the honest state stops one step before the inbox's inner life.
  - 4. The state is per invitation and per send: a resend (INV-002's family) starts a fresh state line, and the row shows the latest send's state with the send count.
  - 5. An accepted invitation keeps its mail history for the record, marked as accepted, per the invitation list's own rules.
  - 6. A test invites and asserts the states advance from sending with times.
  - 7. A test resends and asserts the fresh state line and the count.
  - 8. A test accepts and asserts the history is kept and marked.
- **Data:** `invitations.mail_state, invitations.mail_state_at, invitations.send_count` (`new` columns), migration number placeholder.
- **API and events:** part of the invitation routes. Events `invitation.mail_state.changed`.
- **UI:** the state column on the invitation list.
- **Repo placement:** core `packages/core/src/admin/invite-mail.ts` (`new`), tests (`new`).
- **Dependencies:** INV-001, ADX-001.
- **Acceptance:**
  - [ ] A closed state set with times on the row.
  - [ ] States come from the mail path's events.
  - [ ] Delivered is stated as not-read.
  - [ ] Resends reset the line with a count.
  - [ ] Accepted invites keep their history.
- **Test plan:** a state-advance test; a resend test; an accepted test.
- **Sources:** our design.
- **Baseline:** `[ ]` no mail state exists.
- **Arabic and RTL:** The states are translated; times use the locale's format.

### MLG-002 A bounce or complaint is a stated problem with a stated next step, not a red mystery

- **Parent / sub-features:** MLG-001. Children MLG-002.1 (the bounce), MLG-002.2 (the complaint).
- **What it does:** A bounced or complained invitation names what happened in the row, states the likely causes, and offers the one or two actions that could fix it.
- **Rules and edge cases:**
  - 1. A bounced row names the bounce kind where the mail path knows it, address rejected or mailbox full or server refused, in plain words, with the time, because "bounced" alone sends people to guess.
  - 2. The row offers the stated actions: fix the address and invite again, or resend to the same address where the kind is transient, and the row says which kind it was so the choice is informed.
  - 3. A complained row, the recipient marked the mail as junk, says so plainly and offers no resend, because re-sending to a complaint is how a sender reputation dies; the row offers to revoke the invite instead.
  - 4. A complained or repeatedly bounced address is marked on the workspace's invitation screens, so the next invite to it shows the history before sending, never after.
  - 5. These states change nothing about the invitation's own life: an unaccepted invite still expires on its own rule (INV-001), and the mail state never extends or shortens it.
  - 6. A test bounces with each kind and asserts the plain-words cause and the offered actions per kind.
  - 7. A test complains and asserts no resend is offered and revoke is.
  - 8. A test invites a marked address and asserts the history shows before sending.
- **Data:** the mail-state columns and the address mark (MLG-001).
- **API and events:** part of the invitation routes. No new events.
- **UI:** the failure row with its actions.
- **Repo placement:** core `packages/core/src/admin/invite-mail.ts` (`new`), tests (`new`).
- **Dependencies:** MLG-001, INV-001.
- **Acceptance:**
  - [ ] Bounces name their kind in plain words.
  - [ ] Actions match the kind and say why.
  - [ ] Complaints offer no resend, stated.
  - [ ] Marked addresses warn before the next send.
  - [ ] Mail state never changes invite expiry.
- **Test plan:** a per-kind test; a complaint test; a marked-address test.
- **Sources:** our design.
- **Baseline:** `[ ]` no failure handling exists.
- **Arabic and RTL:** The causes and actions are translated.

### MLG-003 The owner can act from the row, and every action is on the record

- **Parent / sub-features:** MLG-001. Children MLG-003.1 (the actions), MLG-003.2 (the record).
- **What it does:** Resend, fix-and-reinvite and revoke are one action each from the row; every send and every action is recorded, so a "did you invite them" question has a document.
- **Rules and edge cases:**
  - 1. The row's actions are stated: resend, fix the address and invite again, and revoke, each available exactly when the state makes it sensible, per MLG-002's rules.
  - 2. Resend is rate-limited per invitation with a stated bound, and the row shows when another resend is possible, because a hammered resend button is an abuse vector wearing a help costume.
  - 3. Every send attempt and every action writes the invitation's history with actor and time, and the audit view (PRM-040) shows the invitation's full mail story.
  - 4. Where the same address keeps failing across workspaces the owner runs, the row notes the pattern in one line, because three dead invites to one address is a typo, not a mystery.
  - 5. A test resends and asserts the rate limit, the next-allowed time and the history entries.
  - 6. A test revokes and asserts the history and the audit view's story.
  - 7. A test fails the same address twice and asserts the pattern line.
- **Data:** the invitation history (MLG-001).
- **API and events:** part of the invitation routes. Events `invitation.resent`, `invitation.reinvited`, `invitation.revoked` per the invitation file's own vocabulary.
- **UI:** the row actions and the history.
- **Repo placement:** core `packages/core/src/admin/invite-mail.ts` (`new`), tests (`new`).
- **Dependencies:** MLG-001, MLG-002, INV-002, PRM-040.
- **Acceptance:**
  - [ ] Actions appear exactly when sensible.
  - [ ] Resend is rate-limited with the next-allowed time shown.
  - [ ] Every attempt and action is on the record.
  - [ ] Repeat failures across the owner's workspaces are noted.
- **Test plan:** a resend-limit test; a revoke test; a pattern test.
- **Sources:** our design.
- **Baseline:** `[ ]` no action history exists.
- **Arabic and RTL:** The actions and history are translated.
