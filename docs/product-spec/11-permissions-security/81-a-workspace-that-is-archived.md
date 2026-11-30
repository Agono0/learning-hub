# 11.81 A workspace that is archived

Archiving is how a workspace stops without being deleted. These entries say what still works, who can reverse it, and what a reader sees.

### PRM-850 An archived workspace is read only

- **Parent / sub-features:** children PRM-851 (reads), PRM-856 (unarchive), PRM-859 (limits)
- **What it does:** Archiving refuses every write in the workspace and leaves reading, search, and export as they were.
- **Rules and edge cases:**
  - 1. The workspace row carries an archived state with the actor and the time.
  - 2. Every write request is refused with a stated error that names the archived state, and reads are allowed.
  - 3. A comment, an upload, a rename, a new share, and a new member are all writes and are refused.
  - 4. A test asserts that a comment on a readable item is refused after archiving.
  - 5. Scheduled jobs for the workspace, such as retention and rule runs, are paused and their state is kept.
  - 6. Notifications stop, and a person does not get a notice for a workspace they can only read.
  - 7. The limits say that an archived workspace still counts for storage and still bills its seats, and the billing page says so.
- **Data:** the archived state.
- **API and events:** the workspace archived event.
- **UI:** The read only banner on every page.
- **Repo placement:** `packages/core/src/permissions/archive.ts` (new).
- **Dependencies:** PRM-010, PRM-020, PRM-851.
- **Acceptance:**
  - [ ] The state carries actor and time.
  - [ ] Writes are refused with a stated error.
  - [ ] Five write kinds are named.
  - [ ] The comment refusal test exists.
  - [ ] Jobs are paused and kept.
  - [ ] Notifications stop.
  - [ ] The storage and billing limit is stated.
- **Test plan:** a write refusal test, a read test, a job pause test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has `PERMISSION_IDS` and no archived state.
- **Arabic and RTL:** The banner is Arabic.

### PRM-851 What still works in an archived workspace

- **Parent / sub-features:** parent PRM-850
- **What it does:** Reading, search, download, and export keep working, since an archive that cannot be read is not an archive.
- **Rules and edge cases:**
  - 1. Reading an item, listing folders, and searching names work as before.
  - 2. A download of an item works, and each download is recorded with the actor and the time.
  - 3. A workspace export works for an admin and produces the same structure as before archiving.
  - 4. A test asserts that a download works and is recorded.
  - 5. A public link that existed before archiving keeps working, since a revoke is a write and nobody can now make one.
  - 6. A person cannot create a new public link, which is a write.
  - 7. The limits say that a working public link in an archived workspace cannot be revoked by a member, and an unarchive or a deletion is the way to stop it.
- **Data:** the download records.
- **API and events:** none.
- **UI:** The download action on an archived item.
- **Repo placement:** `packages/core/src/permissions/archive.ts` (new).
- **Dependencies:** PRM-850, PRM-029, PRM-650.
- **Acceptance:**
  - [ ] Reading and search work.
  - [ ] Downloads work and are recorded.
  - [ ] An admin export works.
  - [ ] The download record test exists.
  - [ ] Old public links keep working.
  - [ ] New links are refused.
  - [ ] The link revoke limit is stated.
- **Test plan:** a read test, a download test, a link test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The action label is Arabic.

### PRM-852 An invite that arrives during an archive

- **Parent / sub-features:** parent PRM-850
- **What it does:** An invite sent before archiving is not accepted during it, and the invitee is told the workspace is archived.
- **Rules and edge cases:**
  - 1. The invite link shows the archived state and a plain message, and it does not create a membership.
  - 2. The invite stays valid until its own expiry, so an unarchive inside that window lets it be accepted.
  - 3. The person who sent the invite is not notified, since the archive is visible to them.
  - 4. A test asserts that an invite cannot be accepted while archived.
  - 5. An invite that expires during the archive expires as usual, and no notice is sent.
  - 6. The invite list is readable to admins and shows which invites are waiting.
  - 7. The limits say that an invitee may not learn that a workspace exists until it is unarchived, and the message says only that it is unavailable.
- **Data:** none new.
- **API and events:** none.
- **UI:** The archived message on the invite page.
- **Repo placement:** `packages/core/src/permissions/archive.ts` (new).
- **Dependencies:** PRM-850, PRM-040, PRM-823.
- **Acceptance:**
  - [ ] The invite page states the state.
  - [ ] No membership is created.
  - [ ] The invite survives until expiry.
  - [ ] The refusal test exists.
  - [ ] Expiry works as usual.
  - [ ] Admins see waiting invites.
  - [ ] The availability limit is stated.
- **Test plan:** an invite test, an unarchive test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The message is Arabic.

### PRM-853 A person who is removed while the workspace is archived

- **Parent / sub-features:** parent PRM-850
- **What it does:** Membership cannot be changed in an archived workspace, and a removal needs an unarchive first.
- **Rules and edge cases:**
  - 1. Adding, removing, and suspending a member are writes and are refused.
  - 2. The refusal names the archived state and offers nothing, since an unarchive is a deliberate act by an admin.
  - 3. A pending suspension set before the archive does not run, since its job is paused.
  - 4. A test asserts that a member cannot be removed while archived.
  - 5. A person who wants to leave an archived workspace can leave their account, which is outside the workspace and allowed.
  - 6. Leaving an account does not change the workspace's member list, which stays as it was.
  - 7. The limits say that an archived workspace can hold a member who has left the product, and the member list marks them.
- **Data:** the member state mark.
- **API and events:** none.
- **UI:** The refusal and the member mark.
- **Repo placement:** `packages/core/src/permissions/archive.ts` (new).
- **Dependencies:** PRM-850, PRM-781, PRM-020.
- **Acceptance:**
  - [ ] Membership writes are refused.
  - [ ] The refusal names the state.
  - [ ] Pending suspensions do not run.
  - [ ] The removal refusal test exists.
  - [ ] Leaving an account is allowed.
  - [ ] The member list is unchanged by leaving.
  - [ ] The left member mark is stated.
- **Test plan:** a removal test, a suspension test, a leave test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal is Arabic.

### PRM-854 A vault in an archived workspace

- **Parent / sub-features:** parent PRM-850; children PRM-510
- **What it does:** The vault keeps decrypting for readers in an archived workspace and refuses every vault write.
- **Rules and edge cases:**
  - 1. Reading an encrypted item works, since it is a read.
  - 2. Adding a new encrypted item, rotating a key, and changing the vault setting are refused.
  - 3. A key rotation that was pending before the archive does not run, since its job is paused.
  - 4. A test asserts that a key rotation cannot be started while archived.
  - 5. A person who loses their device during an archive can still read from another paired device, and cannot pair a new one (ENC-730).
  - 6. The unarchive runs any pending rotation before it allows writes, and the banner says the workspace is finishing a task.
  - 7. The limits say that a pending rotation in an archived workspace leaves old wrapped keys in place, and the help says so.
- **Data:** the pending rotation state.
- **API and events:** none.
- **UI:** The finishing task line on unarchive.
- **Repo placement:** `packages/core/src/permissions/archive.ts` (new).
- **Dependencies:** PRM-850, ENC-530, ENC-730.
- **Acceptance:**
  - [ ] Reading works.
  - [ ] Vault writes are refused.
  - [ ] A pending rotation does not run.
  - [ ] The rotation refusal test exists.
  - [ ] Pairing is refused.
  - [ ] Unarchive finishes the rotation first.
  - [ ] The old wrapped key limit is stated.
- **Test plan:** a read test, a rotation test, an unarchive test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-855 An archived workspace and its retention

- **Parent / sub-features:** parent PRM-850; children PRM-430
- **What it does:** Retention does not delete items in an archived workspace, and the archive itself does not reset a retention clock.
- **Rules and edge cases:**
  - 1. Retention jobs are paused with the workspace, so nothing expires while archived.
  - 2. The clock is kept as it was, so an item that was 10 days from expiry is still 10 days from it after an unarchive.
  - 3. The archive does not extend the retention period, since that would be a policy change by accident.
  - 4. A test asserts that an item near expiry keeps its remaining days across an archive.
  - 5. An admin who wants retention to run can unarchive, let it run, and archive again, which is three recorded acts.
  - 6. A hold in the workspace keeps working as a hold, and it already blocks retention.
  - 7. The limits say that an archived workspace can keep data longer than its own policy intended, and the archive screen says so before it applies.
- **Data:** the retention state per item.
- **API and events:** none.
- **UI:** The archive screen line about retention.
- **Repo placement:** `packages/core/src/permissions/archive.ts` (new).
- **Dependencies:** PRM-850, PRM-430, PRM-790.
- **Acceptance:**
  - [ ] Retention is paused.
  - [ ] The clock is kept.
  - [ ] The period is not extended.
  - [ ] The remaining days test exists.
  - [ ] Unarchive, run, archive is recorded as three acts.
  - [ ] Holds keep working.
  - [ ] The longer than policy limit is stated.
- **Test plan:** a retention test, a clock test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-856 Unarchiving

- **Parent / sub-features:** parent PRM-850
- **What it does:** An admin can unarchive, and the workspace returns to its previous state with a note about anything that changed meanwhile.
- **Rules and edge cases:**
  - 1. Unarchive is available to a workspace admin and is recorded with the actor and the time.
  - 2. The state returns to active, and the roles, shares, and settings are the ones from before the archive.
  - 3. Pending jobs resume, and the workspace's banner shows what is running for the first minutes.
  - 4. A test asserts that a write works after an unarchive.
  - 5. An invite that expired during the archive stays expired, and the invite list shows it.
  - 6. A member who left the product during the archive stays marked, and the admin can remove them now.
  - 7. The limits say that an unarchive cannot undo a deletion made by another workspace or by an account closure, and the banner does not claim otherwise.
- **Data:** the unarchive record.
- **API and events:** the workspace unarchived event.
- **UI:** The resume banner.
- **Repo placement:** `packages/core/src/permissions/archive.ts` (new).
- **Dependencies:** PRM-850, PRM-855, PRM-020.
- **Acceptance:**
  - [ ] Only an admin can unarchive.
  - [ ] Roles, shares and settings return.
  - [ ] Jobs resume with a banner.
  - [ ] The write test exists.
  - [ ] Expired invites stay expired.
  - [ ] Left members stay marked.
  - [ ] The no undo limit is stated.
- **Test plan:** an unarchive test, a resume test, an invite test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The banner is Arabic.

### PRM-857 An archived workspace with a public link

- **Parent / sub-features:** parent PRM-850; children PRM-851
- **What it does:** The archive screen lists public links that will keep serving, with a count, so an admin can revoke them before archiving.
- **Rules and edge cases:**
  - 1. The archive confirmation lists public links with a count and the item count they cover.
  - 2. The admin can revoke them in one action before archiving, and that revoke is recorded.
  - 3. The confirmation requires a typed count when more than 10 links are listed.
  - 4. A test asserts that the count in the confirmation matches the link list.
  - 5. A link created by a bot in the workspace is included, since a bot cannot revoke after the archive (PRM-750).
  - 6. The list caps its detail at 20 links with a total count.
  - 7. The limits say that a link that was copied elsewhere keeps working from the copy until the item is deleted.
- **Data:** none new.
- **API and events:** none.
- **UI:** The confirmation with the count.
- **Repo placement:** `packages/core/src/permissions/archive.ts` (new).
- **Dependencies:** PRM-850, PRM-851, PRM-747.
- **Acceptance:**
  - [ ] The count is shown before archiving.
  - [ ] A bulk revoke is offered.
  - [ ] Over 10 links requires a typed count.
  - [ ] The count accuracy test exists.
  - [ ] Bot links are included.
  - [ ] The list caps at 20.
  - [ ] The copied link limit is stated.
- **Test plan:** a count test, a revoke test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The confirmation is Arabic with Arabic digits.

### PRM-858 A workspace archived by mistake

- **Parent / sub-features:** parent PRM-850
- **What it does:** Archiving is reversible and does not delete, and the confirmation says both in one line each.
- **Rules and edge cases:**
  - 1. The confirmation says that nothing is deleted and that an admin can unarchive.
  - 2. The archive takes effect at once and not on a schedule, so there is no window to cancel.
  - 3. The actor is recorded, and the workspace audit shows the archive and the unarchive as two rows.
  - 4. A test asserts that an archive followed by an unarchive leaves the item count unchanged.
  - 5. A workspace that is archived and unarchived three times in a day shows a count on its audit row, which helps an admin notice a loop.
  - 6. The product does not require a reason, since an archive is reversible and a reason field invites a meaningless entry.
  - 7. The limits say that a mistake caught after days has still stopped every write for those days, and the audit shows the gap.
- **Data:** the archive and unarchive rows.
- **API and events:** none.
- **UI:** The confirmation with two lines.
- **Repo placement:** `packages/core/src/permissions/archive.ts` (new).
- **Dependencies:** PRM-850, PRM-856, PRM-420.
- **Acceptance:**
  - [ ] Both lines appear.
  - [ ] The archive is immediate.
  - [ ] Two audit rows are written.
  - [ ] The item count test exists.
  - [ ] Three cycles show a count.
  - [ ] No reason is required.
  - [ ] The gap limit is stated.
- **Test plan:** an archive test, an unarchive test, an audit test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The confirmation is Arabic.

### PRM-859 What an archived workspace cannot promise

- **Parent / sub-features:** parent PRM-850
- **What it does:** The limits are stated, because an archive sounds like the workspace is safely put away.
- **Rules and edge cases:**
  - 1. It cannot stop reading, and every member keeps their access.
  - 2. It cannot stop a public link that existed before it, and revoking needs an unarchive.
  - 3. It cannot stop billing, and the seats are still charged.
  - 4. It cannot keep retention from being extended in effect, since pausing retention keeps data past its own clock.
  - 5. It cannot hide the workspace from an invitee, and the invite page says the workspace is unavailable.
  - 6. It cannot protect a pending key rotation, which simply does not run.
  - 7. Nothing here weakens a permission check, and a conflict between a quieter archive and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the archive help.
- **Repo placement:** `packages/core/src/permissions/archive.ts` (new).
- **Dependencies:** PRM-850, PRM-855, PRM-857.
- **Acceptance:**
  - [ ] The reading limit is stated.
  - [ ] The public link limit is stated.
  - [ ] The billing limit is stated.
  - [ ] The retention effect limit is stated.
  - [ ] The invite limit is stated.
  - [ ] The rotation limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
