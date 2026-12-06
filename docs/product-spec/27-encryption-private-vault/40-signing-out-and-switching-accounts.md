# 27.40 Signing out and switching accounts

**Baseline recheck, 2026-12-05, main 02520e002e:** 8 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/components/PairedDevicesPanel.tsx` exists and the import graph reaches it; `apps/web/tests/private-vault-controller.test.ts` imports it; not driven in a browser.

Most vault leaks on a shared browser come from a sign out that only looked like one. These entries define what leaving the vault actually does.

### ENC-390 What signing out must do

- **Parent / sub-features:** children ENC-391 (keys), ENC-392 (cache), ENC-393 (account switch), ENC-399 (limits)
- **What it does:** Signing out of the vault ends the unlock, drops every key from memory, and removes decrypted content from the device, in that order.
- **Rules and edge cases:**
  - 1. The order is fixed: end the session, zero the keys, delete the decrypted cache, then clear the UI state.
  - 2. The operation is complete only when all four steps report success, and a failure keeps the person signed in with an error rather than half out.
  - 3. The device key stays on the device, wrapped, because signing out is not removing the device (ENC-240 rules apply to removal).
  - 4. Encrypted content may stay on the device, because without the key it is unreadable, and the vault says so plainly.
  - 5. Signing out of the account signs out of the vault in the same action, and there is no separate vault session left behind.
  - 6. A sign out triggered by the server, such as a revoked session, runs the same four steps.
  - 7. The next unlock requires the PIN or the platform authentication, with no remembered shortcut.
- **Data:** a sign out result record with the four step outcomes, kept in the debug log for seven days.
- **API and events:** a session end call to the server, and the local steps run regardless of its result.
- **UI:** The sign out action with a failure state that names what did not finish.
- **Repo placement:** `packages/core/src/vault/session.ts` (new).
- **Dependencies:** ENC-050, ENC-240, ENC-391.
- **Acceptance:**
  - [ ] The four steps run in the stated order.
  - [ ] A step failure keeps the person signed in with an error.
  - [ ] The device key stays wrapped on the device.
  - [ ] Encrypted content may stay and the vault says so.
  - [ ] Account sign out ends the vault.
  - [ ] A server sign out runs the same steps.
  - [ ] The next unlock needs the PIN or platform authentication.
- **Test plan:** a step ordering test with a mocked failure at each step, a revoked session test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/session.ts`, `packages/core/src/private-vault/sign-out.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no vault session module exists: `packages/core/src/vault/session.ts` is absent, and the sign-out the tree does have is the platform auth's policy stubs (`packages/core/src/platform-auth/index.ts:93` and `:97`), which return true and drop no key.
- **Arabic and RTL:** The failure state names the step in Arabic and keeps any technical id left to right.

### ENC-391 Zeroing keys on the way out

- **Parent / sub-features:** parent ENC-390; children ENC-300 (memory)
- **What it does:** Every key held in memory is overwritten before it is released, and the vault counts them so a missed one is detectable.
- **Rules and edge cases:**
  - 1. Keys are held in buffers the vault can overwrite, never in strings, because a string cannot be zeroed.
  - 2. The registry of held keys is checked at sign out, and a key still registered after the sweep is logged as a defect in the debug log.
  - 3. The item key cache, the index key, and the device key handle are all in the registry.
  - 4. A copy held by a platform API, such as a key passed to a web crypto call, cannot be zeroed, and the vault keeps the lifetime of that copy as short as possible and says so in the limits.
  - 5. The sweep runs twice, before and after the cache delete, so a key released during the delete is caught.
  - 6. A sign out during an active save waits for the save to finish, up to two seconds, then sweeps regardless and marks the save as unsaved.
  - 7. The registry count before and after is in the debug log as two numbers, never the keys themselves.
- **Data:** the key registry and the two counts.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/key-registry.ts` (new).
- **Dependencies:** ENC-300, ENC-390.
- **Acceptance:**
  - [ ] Keys live in overwritable buffers.
  - [ ] A leftover key is logged as a defect.
  - [ ] The three key kinds are registered.
  - [ ] Platform copies are named as a limit.
  - [ ] The sweep runs twice.
  - [ ] A save is given two seconds then marked unsaved.
  - [ ] Only counts are logged.
- **Test plan:** a registry test that asserts zero left after sign out, a save race test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/sign-out.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no key registry exists: `packages/core/src/vault/key-registry.ts` is absent. The closest structure is the key ring (`packages/core/src/private-vault/key-ring.ts`), which wraps one vault key and has no list of live keys to zero.
- **Arabic and RTL:** Developer facing, English only, and the rule is noted so the log strings are not translated.

### ENC-392 What the decrypted cache leaves behind

- **Parent / sub-features:** parent ENC-390
- **What it does:** The decrypted cache is deleted on sign out, including the parts the platform may have copied, and the vault says what it cannot reach.
- **Rules and edge cases:**
  - 1. The cache is deleted from the vault's own storage and from the in memory store.
  - 2. Thumbnails, previews, and any temporary files the vault wrote are deleted in the same pass.
  - 3. The service worker cache entries for vault pages are cleared, so a back navigation does not show a decrypted page.
  - 4. The browser's own back forward cache cannot be cleared from script, so vault pages send a no-store header and the limits say a back navigation may show a stale page on some browsers.
  - 5. Downloaded files the person saved are outside the vault and are not deleted, and the sign out screen says so in one line.
  - 6. A crash during the delete leaves a marker, and the next start finishes the delete before showing anything.
  - 7. The delete reports the number of entries removed, and a zero with a non-empty cache is logged as a defect.
- **Data:** a delete marker and a count.
- **API and events:** none.
- **UI:** The one line about downloaded files.
- **Repo placement:** `packages/core/src/vault/cache-purge.ts` (new).
- **Dependencies:** ENC-390, ENC-100.
- **Acceptance:**
  - [ ] The cache is deleted from storage and memory.
  - [ ] Thumbnails, previews, and temp files go too.
  - [ ] Service worker entries are cleared.
  - [ ] The back forward cache limit is stated.
  - [ ] Downloaded files are named as outside.
  - [ ] A crash leaves a marker that finishes the delete.
  - [ ] A zero count with a non-empty cache is a defect.
- **Test plan:** a purge test with a populated cache, a crash and restart test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/sign-out.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no cache purge exists: `packages/core/src/vault/cache-purge.ts` is absent, and nothing walks what a decrypted session left in memory or in storage.
- **Arabic and RTL:** The one line about downloaded files is a single Arabic sentence.

### ENC-393 Switching accounts on one device

- **Parent / sub-features:** parent ENC-390; children ENC-394
- **What it does:** Switching to another account runs a full sign out of the vault first, and the two accounts never share a key or a cache.
- **Rules and edge cases:**
  - 1. The switch runs the four sign out steps for the first account before the second account's session starts.
  - 2. Each account has its own device key and its own cache namespace, so nothing is reused across accounts.
  - 3. The second account's unlock needs its own PIN or platform authentication, and a remembered unlock for the first account never applies.
  - 4. Encrypted content of the first account is deleted at the switch, not kept for a faster return, because a shared device is the common case.
  - 5. The account switcher shows the accounts by name and avatar only, with no vault content and no item counts.
  - 6. A switch interrupted by a crash leaves the first account signed out, and the next start asks which account to use.
  - 7. The debug log records the switch as two account ids and no content.
- **Data:** a per account cache namespace and a switch record.
- **API and events:** none.
- **UI:** The account switcher with names and avatars only.
- **Repo placement:** `packages/core/src/vault/account-switch.ts` (new).
- **Dependencies:** ENC-390, ENC-392, ENC-140.
- **Acceptance:**
  - [ ] Sign out of the first account happens first.
  - [ ] Keys and caches are per account.
  - [ ] The second unlock needs its own authentication.
  - [ ] First account content is deleted at the switch.
  - [ ] The switcher shows no content or counts.
  - [ ] A crash leaves the first account signed out.
  - [ ] The log records ids only.
- **Test plan:** a switch test asserting no shared key, a crash test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/sign-out.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no account switch path exists: `packages/core/src/vault/account-switch.ts` is absent.
- **Arabic and RTL:** The switcher shows names as stored and keeps each name's own direction.

### ENC-394 Removing the device versus signing out

- **Parent / sub-features:** parent ENC-390; children ENC-240
- **What it does:** Signing out keeps the device enrolled; removing the device deletes the key and everything encrypted with it on that device.
- **Rules and edge cases:**
  - 1. Signing out keeps the wrapped device key, so the next unlock is fast.
  - 2. Removing the device deletes the wrapped device key, the encrypted local store, and the write queue, and it cannot be undone on that device.
  - 3. Removing the device from another device takes effect at the next check on the removed device, which then runs the same four sign out steps plus the delete.
  - 4. The person is told the difference in one sentence at the point of choice, not in a help page.
  - 5. A removed device shows a plain screen with the option to enrol again, and enrolling again starts a new key ceremony (ENC-110).
  - 6. A device with unsent writes warns before removal and offers the recovery view, because those writes never reached the server (ENC-372).
  - 7. Neither action deletes the person's account or their vault on the server.
- **Data:** a device removal record with the removing person and time.
- **API and events:** a device removal endpoint and a per device status field.
- **UI:** Two actions with the one sentence difference between them.
- **Repo placement:** `packages/core/src/vault/session.ts` (new).
- **Dependencies:** ENC-240, ENC-372, ENC-110.
- **Acceptance:**
  - [ ] Sign out keeps the device key.
  - [ ] Removal deletes key, store, and queue.
  - [ ] A remote removal runs the same steps at the next check.
  - [ ] The difference is one sentence at the choice.
  - [ ] A removed device can enrol again with a new ceremony.
  - [ ] Unsent writes are warned about and offered.
  - [ ] Neither action deletes the account.
- **Test plan:** handler tests for both paths, a remote removal test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/session.ts`, `packages/core/src/private-vault/sign-out.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no removal endpoint exists: nothing removes a device from a vault, and `paired_devices` (`packages/db/src/schema.ts:7757`) is a pairing record, not a vault membership.
- **Arabic and RTL:** The one sentence difference is written as two short Arabic sentences, one per action.

### ENC-395 Signing out on the web client

- **Parent / sub-features:** parent ENC-390; children ENC-392
- **What it does:** The web client treats a tab close as a sign out candidate and never relies on the person remembering to press the button.
- **Rules and edge cases:**
  - 1. Vault pages send a no-store cache header and never write vault content to the browser's persistent storage.
  - 2. The keys live in memory only in the web client, so a reload requires a new unlock.
  - 3. A tab that has been hidden for 15 minutes locks the vault, and the lock runs the key sweep but keeps the encrypted store.
  - 4. Closing the tab ends the session, and the keys are gone with the page.
  - 5. A shared computer is the default assumption, so the web client offers a shorter lock timeout of 2 minutes as a setting.
  - 6. The browser's own session restore may bring back a page, and it comes back locked, with the unlock screen rather than content.
  - 7. The web client never offers a remember this device option for the vault, because a cookie is not a device key.
- **Data:** a lock timeout setting per account.
- **API and events:** none.
- **UI:** The lock screen on restore and the timeout setting.
- **Repo placement:** `apps/web/src/lib/vault/session.ts` (new).
- **Dependencies:** ENC-390, ENC-392, ENC-100.
- **Acceptance:**
  - [ ] No-store headers are sent.
  - [ ] No vault content in persistent storage.
  - [ ] Keys are memory only.
  - [ ] The 15 minute hidden lock exists.
  - [ ] Tab close ends the session.
  - [ ] The 2 minute option exists.
  - [ ] A restored page comes back locked.
- **Test plan:** a header test, a storage scan test, a hidden timer test.
- **Sources:** our design.
- **Baseline:** `[~]` a web vault client exists: `apps/web/src/lib/private-vault-controller.ts` holds lock, unlock, list and save for the vault screen; `apps/web/src/lib/vault/session.ts` does not exist, and nothing in the client signs a session out or drops the key.
- **Arabic and RTL:** The lock screen text is one Arabic sentence plus the unlock action.

### ENC-396 Signing out with unsent work

- **Parent / sub-features:** parent ENC-390; children ENC-372
- **What it does:** Signing out with queued writes tells the person what will happen to them, and never drops them silently.
- **Rules and edge cases:**
  - 1. The sign out dialog shows the number of queued writes and the oldest one's time.
  - 2. The person can wait, sign out and keep the queue encrypted for the next unlock, or sign out and discard.
  - 3. Keeping the queue keeps ciphertext only, and the next unlock resumes the replay.
  - 4. Discarding shows the recovery view for seven days before the entries go, so the content can be copied out.
  - 5. A server triggered sign out with a queue keeps the queue, because the person did not choose to leave.
  - 6. The dialog never defaults to discard, and the discard action needs a second confirmation.
  - 7. The choice is recorded in the debug log with the count and no content.
- **Data:** a queue keep or discard flag on the sign out record.
- **API and events:** none.
- **UI:** The three way dialog and the recovery view.
- **Repo placement:** `packages/core/src/vault/session.ts` (new).
- **Dependencies:** ENC-372, ENC-390.
- **Acceptance:**
  - [ ] The dialog shows the count and the oldest time.
  - [ ] All three choices exist.
  - [ ] Keeping the queue keeps ciphertext only.
  - [ ] Discard shows the recovery view first.
  - [ ] A server sign out keeps the queue.
  - [ ] Discard needs a second confirmation.
  - [ ] Only the count is logged.
- **Test plan:** a dialog state test for each choice, a queue resume test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/sign-out.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no sign-out path, so nothing decides what happens to unsent work. `packages/core/src/vault/sync.ts` counts pending writes (`:34`, `:50`) and no sign-out consults it.
- **Arabic and RTL:** The dialog gives the count in Arabic digits and the oldest time in the reader's timezone.

### ENC-397 What other sessions see

- **Parent / sub-features:** parent ENC-390
- **What it does:** Signing out of one device does not sign out the others, and the vault says which is which.
- **Rules and edge cases:**
  - 1. A sign out ends only the session on that device, and other devices stay unlocked per their own timers.
  - 2. The device list shows each device's last active time and whether it is currently unlocked, when the device reports it.
  - 3. Signing out everywhere is a separate action that ends every session, and each device runs the four steps at its next check.
  - 4. A sign out everywhere does not remove devices or delete their keys, so a person can unlock again on each.
  - 5. The device list never shows what any device is viewing.
  - 6. A device that has not checked in for 30 days is shown as inactive, and its key stays valid until it is removed.
  - 7. The person sees a notice on a device when another device signs out everywhere.
- **Data:** a last active time and an unlocked flag per device.
- **API and events:** a sign out everywhere endpoint.
- **UI:** The device list with the two facts per device and the sign out everywhere action.
- **Repo placement:** `packages/core/src/vault/session.ts` (new).
- **Dependencies:** ENC-390, ENC-240.
- **Acceptance:**
  - [ ] A sign out is per device.
  - [ ] The list shows last active and unlocked state.
  - [ ] Sign out everywhere is separate.
  - [ ] It does not remove devices.
  - [ ] No viewing information is shown.
  - [ ] The 30 day inactive mark exists.
  - [ ] Other devices get a notice.
- **Test plan:** handler tests for both scopes, a device list fixture test.
- **Sources:** our design.
- **Baseline:** `[~]` a device list exists outside the vault: `apps/web/src/components/PairedDevicesPanel.tsx` renders `paired_devices` (`packages/db/src/schema.ts:7757`), and no vault surface shows which sessions hold a key.
- **Arabic and RTL:** Times render in the reader's timezone and device names keep their own direction.

### ENC-398 Signing out during an incident

- **Parent / sub-features:** parent ENC-390; children ENC-330
- **What it does:** When a person suspects their account is in someone else's hands, signing out is not enough and the product says what else to do.
- **Rules and edge cases:**
  - 1. The sign out screen offers a one action path to sign out everywhere and to change the account password.
  - 2. It also offers to review the device list and to remove devices that are not recognised.
  - 3. It says plainly that the vault stays encrypted and that a person with the PIN on a device they hold can still open it until the device is removed.
  - 4. It offers to rotate the workspace key when the person owns a shared vault, with the cost stated (ENC-330).
  - 5. It never promises that signing out revokes a copy someone already took.
  - 6. The incident path writes an audit entry that a workspace owner can see, without content.
  - 7. The screen does not ask the person to delete their account, because that loses data without improving safety.
- **Data:** an incident flag on the audit entry.
- **API and events:** the audit entry and the existing device endpoints.
- **UI:** The incident panel on the sign out screen.
- **Repo placement:** `apps/web/src/components/vault/incident-panel.tsx` (new).
- **Dependencies:** ENC-330, ENC-397, PRM-460.
- **Acceptance:**
  - [ ] The four offered actions exist.
  - [ ] The PIN on a held device limit is stated.
  - [ ] Key rotation is offered with its cost.
  - [ ] No promise about copies already taken.
  - [ ] The audit entry is written without content.
  - [ ] Account deletion is not suggested.
- **Test plan:** a copy review of the panel text, a test for the audit entry.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/sign-out.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no incident panel exists: `apps/web/src/components/vault/incident-panel.tsx` is absent and `apps/web/src/components/vault/` is not a directory.
- **Arabic and RTL:** Each offered action is a short Arabic sentence with the action as a button.

### ENC-399 What signing out cannot do

- **Parent / sub-features:** parent ENC-390
- **What it does:** The limits of a sign out are stated, because people assume it does more than it can.
- **Rules and edge cases:**
  - 1. A sign out cannot reach a copy another person already saw, printed, or photographed.
  - 2. It cannot clear the browser's back forward cache on every browser, so a stale page may appear until it reloads.
  - 3. It cannot delete files the person downloaded, which are outside the vault.
  - 4. It cannot zero a key the platform copied into its own memory, so the window for that copy is kept short and stated.
  - 5. It cannot undo a device that is already compromised and unlocked by someone else; only removing the device and rotating the key changes that.
  - 6. It cannot help a person who forgot their PIN, which is the recovery path's job (ENC-070).
  - 7. It never weakens encryption on the way out, and a conflict between speed and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text on the sign out help.
- **Repo placement:** `packages/core/src/vault/session.ts` (new).
- **Dependencies:** ENC-390, ENC-392, ENC-070.
- **Acceptance:**
  - [ ] The copies limit is stated.
  - [ ] The back forward cache limit is stated.
  - [ ] Downloaded files are named as outside.
  - [ ] Platform key copies are named with their short window.
  - [ ] The compromised device case points to removal and rotation.
  - [ ] The forgotten PIN case points to recovery.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a link test to the recovery path.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/session.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no sign-out path, so none is qualified.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
