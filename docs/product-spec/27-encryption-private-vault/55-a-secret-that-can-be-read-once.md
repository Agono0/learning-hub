# 27.55 A secret that can be read once

**Baseline recheck, 2026-12-05, main 02520e002e:** 9 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/private-vault/one-time.ts` exists and the import graph reaches it; `packages/core/tests/one-time-rules.test.ts` imports it; not driven in a browser.

The vault can hold something meant for one reading, such as a password handed to a colleague. These entries say how a one time secret is stored, opened, and what happens when the reader opens it twice.

### ENC-540 What a one time secret is

- **Parent / sub-features:** children ENC-541 (creation), ENC-544 (expiry), ENC-549 (limits)
- **What it does:** A one time secret is an item with a read limit, and its storage is the same vault storage with one extra rule on reads.
- **Rules and edge cases:**
  - 1. The secret is encrypted with its own item key like any item (ENC-110), and the read limit is stored in the item header.
  - 2. The read limit is one read by default, and the creator can choose one, three, or unlimited reads within the expiry window.
  - 3. The secret is not indexed for search (ENC-250) and never appears in a snippet.
  - 4. It is not listed in a folder listing by title, and the listing shows a placeholder name until the creator names it.
  - 5. It can be shared only by link with an expiry, and never with a group (PRM-580).
  - 6. A read is counted on the service, not on the device, so a device cannot reset the count by staying offline.
  - 7. A test asserts that a search for the secret text returns nothing for every account, including the creator.
- **Data:** the read limit and the read count in the item header.
- **API and events:** none.
- **UI:** The secret item and its placeholder name.
- **Repo placement:** `packages/core/src/vault/one-time.ts` (new).
- **Dependencies:** ENC-110, ENC-250, ENC-541.
- **Acceptance:**
  - [ ] The secret has its own item key.
  - [ ] The read limit values are one, three, unlimited.
  - [ ] It is not searchable.
  - [ ] It is not listed by title.
  - [ ] Only a link with an expiry can share it.
  - [ ] Reads are counted on the service.
  - [ ] The search test exists.
- **Test plan:** a search test, a listing test, an offline count test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/one-time-secret.ts`, `packages/core/src/private-vault/one-time.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no one-time item exists on main: neither `packages/core/src/vault/one-time.ts` nor `packages/core/src/private-vault/one-time.ts` exists at 9e1c04be41. One is proposed on another head: branch `a8/spec-27-one-time` (PR #619, unmerged) adds `packages/core/src/private-vault/one-time.ts`, so an implementation head should extend that module rather than add a second one under `vault/`.
- **Arabic and RTL:** The placeholder name is Arabic and the secret content keeps its own script.

### ENC-541 Creating a secret and handing over the link

- **Parent / sub-features:** parent ENC-540
- **What it does:** The creator gets one link, sees it once, and the product says plainly that losing the link means creating a new secret.
- **Rules and edge cases:**
  - 1. The link carries a fragment that is never sent to the service, and the fragment holds the item key wrapped for the reader (ENC-190).
  - 2. The creator sees the link once, with a copy action, and the product states that the link cannot be shown again.
  - 3. The link is not stored in the creator's item history, the activity list, or the audit log.
  - 4. The creator can revoke the link, which deletes the wrapped key on the service and makes the fragment useless.
  - 5. The expiry is chosen at creation from one hour, one day, seven days, and the default is one day.
  - 6. The creator is told the read count and the expiry on the same screen, in two short lines.
  - 7. A test asserts that no server log line contains the fragment.
- **Data:** the expiry and the read limit.
- **API and events:** none.
- **UI:** The one time link screen and the revoke action.
- **Repo placement:** `packages/core/src/vault/one-time.ts` (new).
- **Dependencies:** ENC-540, ENC-190, ENC-549.
- **Acceptance:**
  - [ ] The key is in the fragment only.
  - [ ] The link is shown once with a copy action.
  - [ ] It is not stored anywhere in history.
  - [ ] Revocation deletes the wrapped key.
  - [ ] The four expiry choices and the default.
  - [ ] Two lines state count and expiry.
  - [ ] The log scan test exists.
- **Test plan:** a fragment log scan test, a revoke test, an expiry choice test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/server/handlers/one-time/[id]/route.ts`, `apps/web/src/server/handlers/one-time/route.ts`, `packages/core/src/private-vault/one-time-secret.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists on main: no link format and no one-time item.
- **Arabic and RTL:** The two lines are Arabic and the link itself stays in Latin characters.

### ENC-542 Opening a secret for the first time

- **Parent / sub-features:** parent ENC-540
- **What it does:** The reader opens the link, sees the secret once, and the product warns before the read that it is the last.
- **Rules and edge cases:**
  - 1. The page shows a button, not the secret, and the button says the read will be counted.
  - 2. Pressing the button increments the count on the service before the content is decrypted, so a crash after the increment still counts the read.
  - 3. The count increment and the wrapped key fetch happen in one request, so a reader cannot fetch the key without counting.
  - 4. The secret is shown with a copy action and a note that copying is the reader's choice and cannot be undone.
  - 5. A reader who closes the page without pressing the button does not consume a read.
  - 6. A test asserts that two parallel requests for the last read produce one success and one refusal.
  - 7. The page never renders the secret in a way that survives a reload, and a reload after the last read shows the used message.
- **Data:** the read count.
- **API and events:** the read event.
- **UI:** The read button and the used message.
- **Repo placement:** `packages/core/src/vault/one-time.ts` (new).
- **Dependencies:** ENC-540, ENC-541, ENC-544.
- **Acceptance:**
  - [ ] A button gates the read.
  - [ ] The count increments before decryption.
  - [ ] The fetch and the increment are one request.
  - [ ] Copy is allowed with the note.
  - [ ] Closing without pressing consumes nothing.
  - [ ] The parallel request test exists.
  - [ ] A reload after the last read shows used.
- **Test plan:** a parallel request test, a reload test, an abandon test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/server/handlers/one-time/[id]/open/route.ts`, `packages/core/src/private-vault/one-time-secret.ts`, `packages/core/src/private-vault/one-time.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists on main: no read-once path and no last-read warning.
- **Arabic and RTL:** The button and the used message are Arabic.

### ENC-543 When the reader has no account

- **Parent / sub-features:** parent ENC-540
- **What it does:** A link can be read without signing in, and the product does not pretend it knows who read it.
- **Rules and edge cases:**
  - 1. The reader needs no account, because a secret often goes to someone outside the workspace.
  - 2. The service records the read time and the count, and does not record a reader identity.
  - 3. The creator sees that the secret was read, with the time, and no name.
  - 4. A reader with an account is not identified either, so the behaviour is the same for everyone and the product cannot be used to test whether an address has an account.
  - 5. A signed in reader is shown the same page and the read is not linked to their account.
  - 6. A test asserts that no reader identity field is written on a read.
  - 7. The limits state that the creator learns that a read happened and not who did it.
- **Data:** the read time.
- **API and events:** none.
- **UI:** The read page and the creator's read status.
- **Repo placement:** `packages/core/src/vault/one-time.ts` (new).
- **Dependencies:** ENC-540, ENC-542, ENC-549.
- **Acceptance:**
  - [ ] No account is needed.
  - [ ] Time and count are recorded, no identity.
  - [ ] The creator sees the time only.
  - [ ] Signed in readers are treated the same.
  - [ ] The same page for everyone.
  - [ ] The no identity test exists.
  - [ ] The limit is stated.
- **Test plan:** a read record test, a signed in reader test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/server/handlers/one-time/[id]/open/route.ts`, `apps/web/src/server/handlers/one-time/[id]/route.ts`, `packages/core/src/private-vault/one-time-secret.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists on main: no anonymous read route for a secret.
- **Arabic and RTL:** The read page is Arabic.

### ENC-544 Expiry

- **Parent / sub-features:** parent ENC-540
- **What it does:** A secret expires on a stated time, and an expired secret is deleted rather than locked.
- **Rules and edge cases:**
  - 1. The expiry time is absolute and stored, and it is checked on every read.
  - 2. After expiry the wrapped key is deleted and the item is marked expired, and a read returns the expired message.
  - 3. The expired item keeps no content, so a later export cannot recover it.
  - 4. The deletion job runs within five minutes of expiry and the read check does not wait for it.
  - 5. The creator is told when the secret expired, once, and the notice carries the read count.
  - 6. Extending an expiry is not offered, because an extension would mean keeping a key the creator was told would go.
  - 7. A test asserts that an expired secret returns no content through any path, including an admin export.
- **Data:** the expiry time.
- **API and events:** the deletion job.
- **UI:** The expired message and the creator notice.
- **Repo placement:** `packages/core/src/vault/one-time.ts` (new).
- **Dependencies:** ENC-540, ENC-541, ENC-549.
- **Acceptance:**
  - [ ] The expiry is absolute and checked per read.
  - [ ] The wrapped key is deleted on expiry.
  - [ ] No content remains.
  - [ ] The job runs within five minutes.
  - [ ] One notice with the read count.
  - [ ] No extension is offered.
  - [ ] The admin export test exists.
- **Test plan:** an expiry test, a job timing test, an export test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/one-time-secret.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists on main: no expiry and no delete-on-expiry for a one-time item.
- **Arabic and RTL:** The expired message is one Arabic sentence.

### ENC-545 The creator's own view after a read

- **Parent / sub-features:** parent ENC-540
- **What it does:** The creator can see that the secret was read and can no longer read it themselves, which is the point of a one time secret.
- **Rules and edge cases:**
  - 1. The creator's item shows the read count, the last read time, and the expiry.
  - 2. The creator cannot open the secret after the read limit is reached, and the refusal is the same used message the reader sees.
  - 3. The creator can delete the item at any time, and deletion removes the wrapped key and the content.
  - 4. The creator can create a new secret with the same content only by typing it again, because the product does not keep a copy for reuse.
  - 5. A workspace admin cannot read the secret at any point, because the wrapped key is only in the link fragment.
  - 6. A test asserts that the creator is refused after the limit, using the same response as any reader.
  - 7. The limits state that a creator who needs the value again should keep it in a normal vault item instead.
- **Data:** the read count and last read time.
- **API and events:** none.
- **UI:** The creator's item view.
- **Repo placement:** `packages/core/src/vault/one-time.ts` (new).
- **Dependencies:** ENC-540, ENC-542, ENC-549.
- **Acceptance:**
  - [ ] Count, time and expiry are shown.
  - [ ] The creator is refused after the limit.
  - [ ] Delete works and removes everything.
  - [ ] No copy is kept for reuse.
  - [ ] An admin cannot read it.
  - [ ] The same response test exists.
  - [ ] The keep it elsewhere advice is stated.
- **Test plan:** a creator refusal test, an admin read test, a delete test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/one-time-secret.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists on main: no creator view of a read.
- **Arabic and RTL:** The creator view is Arabic with the time in Arabic digits.

### ENC-546 A secret created on one device and opened on another

- **Parent / sub-features:** parent ENC-540; children ENC-371
- **What it does:** The secret is created while the vault is unlocked and does not need the vault unlocked to be read, because the link carries the key.
- **Rules and edge cases:**
  - 1. Creation needs an unlocked vault, because the item must be encrypted under a key the device holds.
  - 2. Reading needs no vault unlock, since the reader may be outside the workspace entirely.
  - 3. The creator's device does not keep a copy of the fragment after the screen closes, and a lost link cannot be recovered from the device.
  - 4. An offline device cannot create a secret, because the count must be registered on the service before the link is handed out.
  - 5. A test asserts that the create path fails cleanly when the service is unreachable, with no link shown.
  - 6. A reader on a device with no vault support reads the secret in the browser, since the fragment and the wrapped key need no local store.
  - 7. The limits state that a secret cannot be created offline, which is the cost of counting reads on the service.
- **Data:** none new.
- **API and events:** none.
- **UI:** The offline refusal on create.
- **Repo placement:** `packages/core/src/vault/one-time.ts` (new).
- **Dependencies:** ENC-540, ENC-371, ENC-541.
- **Acceptance:**
  - [ ] Creation needs an unlocked vault.
  - [ ] Reading needs no unlock.
  - [ ] No fragment is kept on the device.
  - [ ] Offline creation is refused.
  - [ ] The offline create test exists.
  - [ ] A browser reader works without a vault.
  - [ ] The offline limit is stated.
- **Test plan:** an offline create test, a browser read test, a fragment retention test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/one-time-secret.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists on main: no link-carried key.
- **Arabic and RTL:** The offline refusal is one Arabic sentence.

### ENC-547 A secret in a workspace that is later archived or deleted

- **Parent / sub-features:** parent ENC-540; children PRM-510
- **What it does:** Archiving does not extend a secret's life, and deleting the workspace deletes secrets that have not been read.
- **Rules and edge cases:**
  - 1. An archived workspace keeps unread secrets until their expiry and no longer.
  - 2. A restore from archive brings back only secrets that had not expired.
  - 3. Deleting a workspace deletes every secret in it, read or unread, and the deletion is recorded with the count.
  - 4. The archive screen states that unread secrets will expire inside the archive, so a person does not archive expecting them to keep.
  - 5. The deletion record carries no secret title and no content, only the count.
  - 6. A test asserts that an archived secret expires on schedule.
  - 7. A held secret under a legal hold is not deleted by the workspace deletion, and the limits say what that means for a one time read.
- **Data:** the secret count on the deletion record.
- **API and events:** the archive and delete events.
- **UI:** The archive screen line.
- **Repo placement:** `packages/core/src/vault/one-time.ts` (new).
- **Dependencies:** ENC-544, PRM-510, PRM-190.
- **Acceptance:**
  - [ ] Archive does not extend life.
  - [ ] Restore keeps only unexpired secrets.
  - [ ] Deletion removes all secrets with a count.
  - [ ] The archive line is shown.
  - [ ] The record has no title or content.
  - [ ] The in archive expiry test exists.
  - [ ] The hold interaction is stated.
- **Test plan:** an archive expiry test, a restore test, a deletion record test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/one-time-secret.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists on main: no archive or delete path reaches a one-time item.
- **Arabic and RTL:** The archive line is one Arabic sentence.

### ENC-548 The audit row for a secret

- **Parent / sub-features:** parent ENC-540; children PRM-040
- **What it does:** The audit log records that a secret was created, read and expired, and never the secret or the link.
- **Rules and edge cases:**
  - 1. Creation records the actor, the expiry and the read limit.
  - 2. A read records the time and the resulting count, and no reader identity.
  - 3. Expiry and deletion record the count and the reason.
  - 4. No row records the fragment, the wrapped key, the secret text, or the placeholder name.
  - 5. A reviewer filtering by this class sees the events without the item title.
  - 6. The rows follow the account's audit retention, which may outlive the secret.
  - 7. A test asserts that no row contains the fragment or the secret text, using a canary.
- **Data:** the audit rows.
- **API and events:** the audit class.
- **UI:** The reviewer filter.
- **Repo placement:** `packages/core/src/permissions/audit-events.ts` (new).
- **Dependencies:** PRM-040, ENC-540, ENC-544.
- **Acceptance:**
  - [ ] Creation row has actor, expiry, limit.
  - [ ] Read row has time and count only.
  - [ ] Expiry and deletion rows have count and reason.
  - [ ] No fragment, key, text or name.
  - [ ] The filter works without titles.
  - [ ] Retention applies.
  - [ ] The canary test exists.
- **Test plan:** a canary test, a filter test, a retention test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/one-time-secret.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no such audit class exists: `packages/core/src/permissions/audit-events.ts` is absent and no `AuditEvent` type exists in apps/web/src, packages/core/src or packages/db/src; audit rows are literal action strings passed to `writeAudit`.
- **Arabic and RTL:** The filter label is Arabic and times use Arabic digits.

### ENC-549 What a one time secret cannot promise

- **Parent / sub-features:** parent ENC-540
- **What it does:** The limits are stated, because a one time link sounds stronger than it is.
- **Rules and edge cases:**
  - 1. It cannot stop a reader copying the secret, and a copy outlives the read limit.
  - 2. It cannot tell the creator who read it.
  - 3. It cannot stop a reader forwarding the link before the first read, and the first reader uses the read.
  - 4. It cannot be recovered if the link is lost, by the creator or by support.
  - 5. It cannot be created offline, because reads are counted on the service.
  - 6. It cannot protect against a reader whose device is compromised at the moment of reading.
  - 7. Nothing here weakens encryption, and a conflict between a convenient recovery and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the secret creation help.
- **Repo placement:** `packages/core/src/vault/one-time.ts` (new).
- **Dependencies:** ENC-540, ENC-543, ENC-545.
- **Acceptance:**
  - [ ] The copy limit is stated.
  - [ ] The no identity limit is stated.
  - [ ] The forwarding limit is stated.
  - [ ] The lost link limit is stated.
  - [ ] The offline limit is stated.
  - [ ] The compromised reader limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists on main.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
