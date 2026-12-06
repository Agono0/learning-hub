# 27.97 An item two people must open

**Baseline recheck, 2026-12-05, main 02520e002e:** 10 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

One item is sensitive enough that one person alone should not open it. These entries say how a two person unlock works.

### ENC-960 An item key is split between two holders

- **Parent / sub-features:** children ENC-961 (split), ENC-965 (open), ENC-969 (limits)
- **What it does:** An item's key is split into two parts, each wrapped for one holder, and the value opens only when both parts are present.
- **Rules and edge cases:**
  - 1. The item's key is split with a stated threshold of two of two, and neither part alone yields any part of the key.
  - 2. Each part is wrapped for one holder's public key, per the envelope rule (ENC-675).
  - 3. A test asserts that one part alone cannot open the item.
  - 4. The holders are two people named on the item, and the product refuses the same person twice.
  - 5. The split is done on one device at creation, and the parts are written to the two holders' rows.
  - 6. The item shows that it needs two holders and names them, since a holder must know they are one.
  - 7. The limits say that a lost part is a lost item, and a third part is not a thing the product offers.
- **Data:** the two wrapped parts.
- **API and events:** the dual control set event.
- **UI:** The holder list.
- **Repo placement:** `packages/core/src/vault/dual-control.ts` (new).
- **Dependencies:** ENC-675, ENC-560, ENC-961.
- **Acceptance:**
  - [ ] The split is two of two.
  - [ ] Each part has one holder.
  - [ ] The one part test exists.
  - [ ] The same person is refused twice.
  - [ ] The split happens on one device.
  - [ ] The holders are named.
  - [ ] The lost part limit is stated.
- **Test plan:** a split test, a one part test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/dual-control.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing: no secret sharing exists anywhere. `private-vault/key-ring.ts:37` wraps the whole data key for one owner, so there is no split to make.
- **Arabic and RTL:** The holder list is Arabic.

### ENC-961 How the two parts meet

- **Parent / sub-features:** parent ENC-960
- **What it does:** The two holders open the item together, and each part is released by its own holder in a session that names both.
- **Rules and edge cases:**
  - 1. The first holder opens a session, and the session shows a stated code that the second holder enters.
  - 2. The second holder's part is released only inside that session, and the parts meet on one device and not on the server.
  - 3. A test asserts that the parts never meet on the server.
  - 4. The session lasts five minutes, which is our number, and it ends on either holder's action.
  - 5. The code is six digits and is shown to the first holder, so the two people must be in contact.
  - 6. A failed code is refused after three tries and the session ends.
  - 7. The limits say that two holders who are the same person in two accounts defeat the design, and the product cannot tell.
- **Data:** the session record.
- **API and events:** the dual control opened event.
- **UI:** The session screen and the code.
- **Repo placement:** `packages/core/src/vault/dual-control.ts` (new).
- **Dependencies:** ENC-960, ENC-560, ENC-675.
- **Acceptance:**
  - [ ] A session and a code exist.
  - [ ] Parts meet on one device.
  - [ ] The server test exists.
  - [ ] Five minutes is stated.
  - [ ] The code is six digits.
  - [ ] Three failures end the session.
  - [ ] The two accounts limit is stated.
- **Test plan:** a session test, a code test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/dual-control.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; no combining step exists.
- **Arabic and RTL:** The session screen is Arabic.

### ENC-962 A holder who is unavailable

- **Parent / sub-features:** parent ENC-960
- **What it does:** An unavailable holder means the item waits, and the product offers no override, with the workspace's recovery path stated instead.
- **Rules and edge cases:**
  - 1. The item shows a stated line when a holder is unavailable, and no override action exists.
  - 2. The stated alternative is the workspace recovery path, which needs its own custodians (ENC-791).
  - 3. A test asserts that no override action exists on a dual control item.
  - 4. The holder can be replaced by the item's owner and the other holder, and the replacement resplits the key so the old parts are useless.
  - 5. A replacement needs both remaining parties, since one party changing the holders would defeat the design.
  - 6. The replacement is recorded with the time and both names.
  - 7. The limits say that an unavailable holder is a real loss until a replacement, and the product does not shortcut it.
- **Data:** the replacement record.
- **API and events:** the holder replaced event.
- **UI:** The line and the replacement action.
- **Repo placement:** `packages/core/src/vault/dual-control.ts` (new).
- **Dependencies:** ENC-960, ENC-791, ENC-961.
- **Acceptance:**
  - [ ] No override exists.
  - [ ] The recovery path is named.
  - [ ] The absent action test exists.
  - [ ] A replacement resplits the key.
  - [ ] Both parties are needed.
  - [ ] The replacement is recorded.
  - [ ] The loss limit is stated.
- **Test plan:** an absent action test, a replacement test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/dual-control.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; `packages/core/src/access/effective-role.ts` resolves a role and holds no holder state.
- **Arabic and RTL:** The line is Arabic.

### ENC-963 A dual control item that a holder leaves

- **Parent / sub-features:** parent ENC-960; children PRM-993
- **What it does:** A holder's removal from the workspace ends their part, and the item waits for a replacement rather than opening with one part.
- **Rules and edge cases:**
  - 1. The workspace removal deletes the holder's wrapped part, per the membership rule (PRM-993).
  - 2. The item becomes unopenable until a replacement, which needs the remaining party and the owner (ENC-962).
  - 3. A test asserts that a removal leaves the item unopenable.
  - 4. The item shows one line naming the removal and the time.
  - 5. The other holder is told once, since they are the person who can act.
  - 6. The remaining part is not usable alone, per the split rule (ENC-960).
  - 7. The limits say that a departure can lock an item, and the replacement path is the answer.
- **Data:** none new.
- **API and events:** none.
- **UI:** The line.
- **Repo placement:** `packages/core/src/vault/dual-control.ts` (new).
- **Dependencies:** ENC-960, PRM-993, ENC-962.
- **Acceptance:**
  - [ ] The part is deleted.
  - [ ] The item is unopenable.
  - [ ] The removal test exists.
  - [ ] One line names the removal.
  - [ ] The other holder is told.
  - [ ] The remaining part is useless alone.
  - [ ] The departure limit is stated.
- **Test plan:** a removal test, a line test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/dual-control.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; there is no holder record to remove.
- **Arabic and RTL:** The line is Arabic.

### ENC-964 A dual control item that is copied

- **Parent / sub-features:** parent ENC-960
- **What it does:** Copying a dual control item's value is refused, and the product says that a two person open is pointless if one person can paste the value.
- **Rules and edge cases:**
  - 1. The copy action is refused on a dual control item, and the refusal names the reason.
  - 2. Reading the value on screen is allowed, since a person who opened it with a second holder is trusted to read it.
  - 3. A test asserts that the copy action is refused.
  - 4. The item's reveal is per person and ends on the session's end, per the session rule (ENC-961).
  - 5. The product does not offer an export of a dual control item.
  - 6. The refusal is shown once per open and not on every attempt (ENC-896).
  - 7. The limits say that a person can still photograph the screen or retype the value, and the design assumes two trusted holders.
- **Data:** none new.
- **API and events:** none.
- **UI:** The refusal.
- **Repo placement:** `packages/core/src/vault/dual-control.ts` (new).
- **Dependencies:** ENC-960, ENC-961, ENC-896.
- **Acceptance:**
  - [ ] Copy is refused.
  - [ ] Reading is allowed.
  - [ ] The refusal test exists.
  - [ ] The reveal ends with the session.
  - [ ] No export exists.
  - [ ] The refusal does not nag.
  - [ ] The trusted holders limit is stated.
- **Test plan:** a refusal test, a reveal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/dual-control.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; `private-vault/clipboard.ts:37` copies a revealed value and knows nothing of holders.
- **Arabic and RTL:** The refusal is Arabic.

### ENC-965 A dual control item in a folder

- **Parent / sub-features:** parent ENC-960; children PRM-050
- **What it does:** A dual control item can sit in a shared folder, and the folder's readers see its name and cannot open it without the two holders.
- **Rules and edge cases:**
  - 1. The item's name follows the folder rule and its value needs both parts (PRM-050).
  - 2. A folder reader sees the item and the holder names, so they know why they cannot open it.
  - 3. A test asserts that a folder reader cannot open the value.
  - 4. The item's holders can be people who cannot read the folder, since the holders are named on the item and not the folder.
  - 5. A holder who cannot read the folder can still release their part, since the part is in their own vault.
  - 6. Moving the item between folders does not change its holders (PRM-980).
  - 7. The limits say that a dual control item is narrower than its folder, and the item shows both audiences side by side.
- **Data:** none new.
- **API and events:** none.
- **UI:** The two audiences on the item.
- **Repo placement:** `packages/core/src/vault/dual-control.ts` (new).
- **Dependencies:** ENC-960, PRM-050, PRM-980.
- **Acceptance:**
  - [ ] The name follows the folder.
  - [ ] The holders are visible.
  - [ ] The folder reader test exists.
  - [ ] Holders need no folder access.
  - [ ] A part can be released without folder access.
  - [ ] A move changes no holders.
  - [ ] The narrower limit is stated.
- **Test plan:** a folder test, a holder test, a move test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/dual-control.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; `packages/core/src/vault/paths.ts` holds folder paths and no grant.
- **Arabic and RTL:** The audiences are Arabic.

### ENC-966 A dual control item whose holders are both offline

- **Parent / sub-features:** parent ENC-960
- **What it does:** Both holders must be reachable at the same time for an open, and the product says so before the item is created.
- **Rules and edge cases:**
  - 1. The creation screen says that both holders must be online at once to open the item.
  - 2. The session needs both parts in the five minute window, per the session rule (ENC-961).
  - 3. A test asserts that the creation screen carries the requirement.
  - 4. A holder on a slow link can join late within the window, and the session restarts if it expires.
  - 5. The product does not queue a part for later, since a stored part is a part that sits on a server.
  - 6. The item's help repeats the requirement, so a holder who is about to travel knows.
  - 7. The limits say that a two person open needs two people present, and the design accepts the inconvenience.
- **Data:** none new.
- **API and events:** none.
- **UI:** The creation screen line.
- **Repo placement:** `packages/core/src/vault/dual-control.ts` (new).
- **Dependencies:** ENC-960, ENC-961, ENC-960.
- **Acceptance:**
  - [ ] The requirement is on the creation screen.
  - [ ] The window is five minutes.
  - [ ] The requirement test exists.
  - [ ] A late join within the window works.
  - [ ] No part is queued.
  - [ ] The help repeats it.
  - [ ] The present limit is stated.
- **Test plan:** a creation test, a late join test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/dual-control.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; `vault/sync.ts:34` batches writes and has no holder handshake.
- **Arabic and RTL:** The line is Arabic.

### ENC-967 A dual control item that is deleted

- **Parent / sub-features:** parent ENC-960; children ENC-920
- **What it does:** Deleting a dual control item needs both holders' agreement, since a delete is a change only they can make.
- **Rules and edge cases:**
  - 1. The delete needs the manage grant and both holders' confirmation, and the item's owner counts only if they are a holder.
  - 2. The delete writes the tombstones, per the delete rule (ENC-920).
  - 3. A test asserts that one holder alone cannot delete the item.
  - 4. The trash keeps the item for thirty days, and a restore needs both holders again (ENC-922).
  - 5. The confirmation names both holders and the time each confirmed.
  - 6. A holder who refuses ends the delete with a stated line.
  - 7. The limits say that a delete is a two person action like an open, and one holder cannot clean up alone.
- **Data:** the two confirmations.
- **API and events:** the dual control deleted event.
- **UI:** The confirmation.
- **Repo placement:** `packages/core/src/vault/dual-control.ts` (new).
- **Dependencies:** ENC-960, ENC-920, ENC-922.
- **Acceptance:**
  - [ ] Both confirmations are needed.
  - [ ] The tombstones are written.
  - [ ] The one holder test exists.
  - [ ] A restore needs both again.
  - [ ] Both names and times are shown.
  - [ ] A refusal ends the delete.
  - [ ] The two person limit is stated.
- **Test plan:** a delete test, a refusal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/dual-control.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; no item delete exists, and `shred.ts:13` is vault level.
- **Arabic and RTL:** The confirmation is Arabic.

### ENC-968 A dual control item in an archived workspace

- **Parent / sub-features:** parent ENC-960; children PRM-850
- **What it does:** An archived workspace keeps a dual control item readable through the two person open, since reading is not a workspace write.
- **Rules and edge cases:**
  - 1. The open works while archived, since it writes no workspace content.
  - 2. The session record is written on the item and not in the workspace, so the archive does not block it.
  - 3. A test asserts that a dual control open works while archived.
  - 4. A holder replacement is refused while archived, since it is a write (ENC-962).
  - 5. A delete is refused while archived, per the archive rule (ENC-928).
  - 6. The item's help says that a replacement waits for an unarchive.
  - 7. The limits say that an archived item can still be opened by two people, and the archive is not a seal on reading.
- **Data:** none new.
- **API and events:** none.
- **UI:** The archived state.
- **Repo placement:** `packages/core/src/vault/dual-control.ts` (new).
- **Dependencies:** ENC-960, PRM-850, ENC-928.
- **Acceptance:**
  - [ ] The open works while archived.
  - [ ] The session record is on the item.
  - [ ] The open test exists.
  - [ ] A replacement is refused.
  - [ ] A delete is refused.
  - [ ] The help says the wait.
  - [ ] The reading limit is stated.
- **Test plan:** an archive test, a replacement test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/dual-control.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; no archived state reaches an item.
- **Arabic and RTL:** The state is Arabic.

### ENC-969 What a two person open cannot promise

- **Parent / sub-features:** parent ENC-960
- **What it does:** The limits are stated, because two people sounds like a stronger guarantee than it is.
- **Rules and edge cases:**
  - 1. It cannot stop one person who controls two accounts from holding both parts.
  - 2. It cannot stop a holder from photographing or retyping a value they opened.
  - 3. It cannot recover an item whose part is lost without a replacement, which needs both parties.
  - 4. It cannot queue a part for a holder who is offline.
  - 5. It cannot open in an archived workspace's replacement or delete paths.
  - 6. It cannot tell that two holders are the same person or that one is under pressure.
  - 7. Nothing here weakens a permission check, and a conflict between a convenient open and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the dual control help.
- **Repo placement:** `packages/core/src/vault/dual-control.ts` (new).
- **Dependencies:** ENC-960, ENC-961, ENC-962.
- **Acceptance:**
  - [ ] The two accounts limit is stated.
  - [ ] The copy limit is stated.
  - [ ] The lost part limit is stated.
  - [ ] The offline limit is stated.
  - [ ] The archive limit is stated.
  - [ ] The same person limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/dual-control.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no limits copy for a two person open.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
