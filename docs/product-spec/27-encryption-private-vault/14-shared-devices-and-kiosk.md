# 27.14 Shared devices and kiosk sessions

**Baseline recheck, 2026-12-05, main 02520e002e:** 2 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/components/PairedDevicesPanel.tsx` exists and the import graph reaches it; `packages/core/tests/groups-roles.test.ts` imports it; not driven in a browser.

Some devices belong to nobody. These entries cover what the vault does when the person using it will not be the person who owns the device.

### ENC-130 A shared-device session

- **Parent / sub-features:** children ENC-131 (unlock), ENC-136 (leftovers), ENC-137 (handover)
- **What it does:** The app can run in a shared-device mode where nothing about the vault persists after the session, and the mode is chosen per session rather than per install.
- **Rules and edge cases:**
  - 1. Shared-device mode is offered on the sign-in screen as a checkbox, off by default, and can also be forced by a workspace policy (PRM-112).
  - 2. In this mode the vault key lives only in memory and no unlock record is written, so the next person cannot unlock it.
  - 3. The mode disables the encrypted backup default for that session and says so before the session starts.
  - 4. The session ends on sign-out, on tab close, on idle for 5 minutes (ENC-041) and on a page reload, since a reload would otherwise keep a key in a restored tab.
  - 5. The mode is recorded in the session and shown as a chip in the header for the whole session.
  - 6. Leaving the mode requires a sign-out, so a person cannot turn it off mid-session and start persisting keys.
- **Data:** session-scoped only; `sessions.shared_device` (new column).
- **API and events:** the sign-in route accepts the flag; audit `session.shared_started`.
- **UI:** The checkbox, the header chip, and the pre-session note.
- **Repo placement:** `apps/web/src/app/(auth)/sign-in/`, `packages/core/src/vault/session.ts` (new).
- **Dependencies:** ENC-031, ENC-041, ENC-054.
- **Acceptance:**
  - [ ] Off by default and policy-forceable.
  - [ ] No unlock record is written.
  - [ ] Backup is disabled for the session and stated.
  - [ ] Four end conditions.
  - [ ] A chip is visible throughout.
  - [ ] Turning it off needs a sign-out.
- **Test plan:** integration test on each end condition, manual script (reload a shared session and confirm it locks).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: a shared-device flag for focus sessions - `sharedDevice` (`packages/core/src/notifications/away-notice.ts`), set from `focus.shared.enabled` (`apps/web/src/components/focus/FocusLifecycle.tsx:163`). NOT BUILT: one for the vault; `RelockSettings` (`packages/core/src/private-vault/relock.ts:14`) has no such field.
- **Arabic and RTL:** The chip is one Arabic word and the note is one sentence naming what will not be saved.

### ENC-131 Unlocking on a shared device

- **Parent / sub-features:** children ENC-131.1 (methods), ENC-131.2 (no PIN), ENC-131.3 (approval)
- **What it does:** A shared-device session unlocks only through a method that leaves nothing behind: the recovery key or an approval from the person's own device.
- **Rules and edge cases:**
  - 1. A PIN is not offered in shared mode, because a PIN record would persist on the device.
  - 2. The recovery key path is offered first, since it leaves no artifact after the session.
  - 3. Device approval (ENC-108) is offered second and writes only a session-scoped wrap.
  - 4. A failed attempt in shared mode still counts toward the attempt limit (ENC-044), and the counter is in memory so it resets with the session, which the screen states.
  - 5. The unlock screen never suggests saving anything for next time.
  - 6. A person who wants persistence is told to sign in on their own device instead, in one sentence.
- **Data:** session-scoped only.
- **API and events:** none.
- **UI:** Two unlock options and the sentence about persistence.
- **Repo placement:** `apps/web/src/app/(auth)/unlock/`, `packages/core/src/vault/session.ts`.
- **Dependencies:** ENC-130, ENC-061, ENC-108, ENC-044.
- **Acceptance:**
  - [ ] No PIN in shared mode.
  - [ ] Recovery key is offered first.
  - [ ] Approval writes a session-scoped wrap only.
  - [ ] Attempt counting is in memory and stated.
  - [ ] Nothing suggests saving.
  - [ ] The persistence sentence is shown.
- **Test plan:** manual script (unlock a shared session both ways), integration test that no unlock row is written.
- **Sources:** our design.
- **Baseline:** `[ ]` NOT BUILT: no shared-device unlock rule. `MAX_FAILED_ATTEMPTS = 5` and `INPUT_LOCKOUT_MS` (`packages/core/src/platform-lock/attempts.ts:12`, 14) bound attempts for every session alike.
- **Arabic and RTL:** The persistence sentence is one Arabic line and the two options are labelled with two words each.

### ENC-132 Memory hygiene on lock

- **Parent / sub-features:** children ENC-132.1 (drop), ENC-132.2 (limits), ENC-132.3 (no false claim)
- **What it does:** Locking drops every reference to key material and plaintext, and the entry states what the runtime cannot guarantee about copies already made.
- **Rules and edge cases:**
  - 1. On lock the app clears the key variable, the decrypted item cache, the search index handle and any in-flight decryption result that has not rendered.
  - 2. The app overwrites typed buffer contents where the platform gives a mutable buffer, and it does not claim this for strings, which are immutable in the runtime.
  - 3. The entry states plainly that a garbage-collected runtime cannot promise a value is gone from memory, and that this is why the lock also reloads the surface.
  - 4. A lock triggers a re-render of the vault surface from an empty state, so no component keeps a stale reference.
  - 5. In-flight promises that resolve after the lock are discarded by comparing a session generation counter.
  - 6. A test asserts that after a lock, the decrypted cache map is empty and the generation counter changed.
- **Data:** no table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/session.ts`, tests `packages/core/tests/vault-lock-hygiene.test.ts` (new).
- **Dependencies:** ENC-031, ENC-129, ENC-017.
- **Acceptance:**
  - [ ] Four things are cleared on lock.
  - [ ] Buffers are overwritten where possible.
  - [ ] The runtime limit is stated.
  - [ ] The surface re-renders empty.
  - [ ] Late promises are discarded by generation.
  - [ ] The hygiene test exists.
- **Test plan:** the hygiene test in CI, manual script (lock during a decryption and check the console).
- **Sources:** our design; the runtime's string immutability is a documented property of the platform, and this entry records it rather than working around it.
- **Baseline:** `[~]` BUILT: lock timing - `DEFAULT_RELOCK` (`packages/core/src/private-vault/relock.ts:20`), `IDLE_DEFAULT_MS` (7), `BACKGROUND_DEFAULT_MS` (10); `visibilitychange` handled in `apps/web/src/components/PrivateVaultStudio.tsx`. NOT BUILT: clearing of in-memory key material on lock, and no test for it.
- **Arabic and RTL:** No interface text.

### ENC-133 What kiosk mode removes

- **Parent / sub-features:** children ENC-133.1 (downloads), ENC-133.2 (clipboard), ENC-133.3 (print)
- **What it does:** In shared-device mode the surfaces that would leave a copy outside the session are removed: download, clipboard copy of secrets, print and export.
- **Rules and edge cases:**
  - 1. Download and export are absent from the interface and refused by the API for that session.
  - 2. Copying a secret is refused, and the copy control explains that shared mode does not allow it, in one line.
  - 3. Print renders masked for vault surfaces as in ENC-095, and printing a page outside the vault is allowed.
  - 4. The refusals return the typed denial (PRM-167) and are audited as denied attempts in the session record.
  - 5. A workspace policy can require kiosk restrictions without requiring shared mode, and the two are separate switches.
  - 6. The restrictions apply to the session only and do not change the person's own devices.
- **Data:** `sessions.kiosk` (new column).
- **API and events:** the export and copy routes check the session flag.
- **UI:** Absent controls and the one-line explanation.
- **Repo placement:** `packages/core/src/vault/session.ts`, `apps/web/src/app/(app)/vault/`.
- **Dependencies:** ENC-130, ENC-094, ENC-095, PRM-115.
- **Acceptance:**
  - [ ] Download and export are absent and refused.
  - [ ] Secret copy is refused with one line.
  - [ ] Print masking still applies.
  - [ ] Refusals are audited in the session record.
  - [ ] Kiosk and shared mode are separate switches.
  - [ ] Other devices are unaffected.
- **Test plan:** integration test on the refused routes, manual script (try to copy a secret in shared mode).
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/shared-device.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: NOT BUILT: no kiosk mode. Nearest is `RelockSettings` (`packages/core/src/private-vault/relock.ts:14`).
- **Arabic and RTL:** The one-line explanation is Arabic and names the session mode with the same word as the header chip.

### ENC-134 Locking on screen lock and user switch

- **Parent / sub-features:** children ENC-134.1 (events), ENC-134.2 (delay), ENC-134.3 (resume)
- **What it does:** The vault locks when the operating system locks the screen or the person switches away from the browser, and it does not unlock on return without a fresh unlock.
- **Rules and edge cases:**
  - 1. Signals used: the page visibility change to hidden, the platform screen lock event where available, and a focus loss longer than 60 seconds (`proposal`).
  - 2. A focus loss shorter than the delay does not lock, so a quick switch to another window is not punished.
  - 3. Return from any lock state shows the unlock surface, never the last screen.
  - 4. A shared session ends on screen lock rather than locking, since there is no unlock path left worth keeping.
  - 5. The events are recorded in the local vault log (ENC-038) with their kind, so support can tell which signal fired.
  - 6. The delay is configurable per install and defaults to 60 seconds, and a workspace policy can set it lower but not higher.
- **Data:** local settings, `vault_access_log`.
- **API and events:** none.
- **UI:** The unlock surface on return.
- **Repo placement:** `packages/core/src/vault/lock.ts` (new), `apps/web/src/app/(app)/vault/`.
- **Dependencies:** ENC-041, ENC-042, ENC-130.
- **Acceptance:**
  - [ ] Three signals are used.
  - [ ] The short-focus case does not lock.
  - [ ] Return always shows unlock.
  - [ ] A shared session ends on screen lock.
  - [ ] The signal kind is logged.
  - [ ] The policy can lower but not raise the delay.
- **Test plan:** unit tests on the delay logic, manual script (switch windows for 10 seconds and for 90 seconds).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: background lock - `BACKGROUND_DEFAULT_MS = 15_000` (`packages/core/src/private-vault/relock.ts:10`) on the visibility change. NOT BUILT: a screen lock or user switch distinguished from a tab switch.
- **Arabic and RTL:** No new interface text; the unlock surface is reused.

### ENC-135 Tab close and back-forward cache

- **Parent / sub-features:** children ENC-135.1 (close), ENC-135.2 (bfcache), ENC-135.3 (reload)
- **What it does:** Closing the tab or restoring it from the back-forward cache leaves no unlocked vault behind, and a restored page shows the unlock surface.
- **Rules and edge cases:**
  - 1. On page hide the app drops the key and writes a marker that the session ended.
  - 2. A page restored from the back-forward cache re-reads the marker and locks before rendering any vault content.
  - 3. A reload always starts locked, and shared mode also ends the session, per ENC-130.
  - 4. The marker is a session storage entry and holds only a timestamp and a boolean, never a key or an item id.
  - 5. A browser that restores the whole tab session on startup finds the marker and locks, so a restored tab never opens unlocked.
  - 6. A test drives page hide and restore and asserts the locked state on restore.
- **Data:** session storage marker.
- **API and events:** none.
- **UI:** The unlock surface after restore.
- **Repo placement:** `packages/core/src/vault/lock.ts`, `apps/web/src/app/(app)/vault/`.
- **Dependencies:** ENC-134, ENC-132, ENC-130.
- **Acceptance:**
  - [ ] Page hide drops the key and writes the marker.
  - [ ] Restore locks before rendering.
  - [ ] Reload starts locked.
  - [ ] The marker holds no key or id.
  - [ ] Session restore locks too.
  - [ ] The restore test exists.
- **Test plan:** the restore test in CI, manual script (navigate away and press back).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: a `beforeunload` guard in `apps/web/src/components/pages/PageWorkspace.tsx:399`. NOT BUILT: one for the vault; `beforeunload|pagehide|bfcache` over `packages/core/src/private-vault` and `apps/web/src/components/PrivateVaultStudio.tsx`: 0, and the studio handles only `visibilitychange`.
- **Arabic and RTL:** No new interface text.

### ENC-136 What remains after a shared session

- **Parent / sub-features:** children ENC-136.1 (list), ENC-136.2 (cleanup), ENC-136.3 (verification)
- **What it does:** A shared session leaves a stated set of traces and the app removes everything it can, with the rest listed so nobody assumes a clean device.
- **Rules and edge cases:**
  - 1. Removed by the app: keys, decrypted cache, unlock record, session storage marker, service worker caches of vault responses, and any temporary download.
  - 2. Not removed by the app: browser history entries for visited URLs, the browser's own cache of non-vault pages, and anything the operating system logs.
  - 3. The end-of-session screen lists the second group in plain words, since a person cleaning a shared machine needs to know.
  - 4. The service worker never caches a vault response, which is enforced by a route rule rather than by cleanup.
  - 5. The app does not attempt to clear browser history, because it cannot do so reliably and a partial attempt would be misleading.
  - 6. The list is reviewed with ENC-089 like any other security claim.
- **Data:** no table.
- **API and events:** none.
- **UI:** The end-of-session screen with the two lists.
- **Repo placement:** `apps/web/src/app/(auth)/sign-out/`, `packages/core/src/vault/session.ts`.
- **Dependencies:** ENC-130, ENC-132, ENC-089.
- **Acceptance:**
  - [ ] Six things are removed.
  - [ ] Three things are stated as remaining.
  - [ ] The screen shows both lists.
  - [ ] Vault responses are never cached by the worker.
  - [ ] History is not touched and the reason is recorded.
  - [ ] The list is reviewed with the security copy.
- **Test plan:** manual script (run a session and inspect storage), integration test on the worker route rule.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/shared-device.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: NOT BUILT: no statement of what remains after a shared session. Nearest is `SecretClipboard` (`packages/core/src/private-vault/clipboard.ts:37`), which clears a copy after thirty seconds.
- **Arabic and RTL:** Both lists are Arabic, each item one short line, with the removed list first.

### ENC-137 Handing a device to the next person

- **Parent / sub-features:** children ENC-137.1 (notice), ENC-137.2 (no carry-over), ENC-137.3 (account switch)
- **What it does:** Switching accounts on a shared device does not carry the previous person's vault state, and the next person is told what the device may still hold.
- **Rules and edge cases:**
  - 1. Signing out ends the session fully before the next sign-in screen renders, so no state is reused.
  - 2. The next sign-in starts with no unlock record and no cached key, which the session-scoped storage guarantees.
  - 3. The sign-out screen offers a one-line reminder to close the browser on a shared machine.
  - 4. A person who signs in within the same browser tab gets a fresh session generation counter, so any late promise from the previous session is discarded (ENC-132).
  - 5. The app never pre-fills the previous address in the sign-in field on a shared device.
  - 6. A test signs out and signs in as another person in one tab and asserts that no vault read succeeds without an unlock.
- **Data:** session storage only.
- **API and events:** none.
- **UI:** The sign-out screen line and the empty sign-in form.
- **Repo placement:** `apps/web/src/app/(auth)/`, `packages/core/src/vault/session.ts`.
- **Dependencies:** ENC-130, ENC-136, ENC-132.
- **Acceptance:**
  - [ ] Sign-out ends the session before the next screen.
  - [ ] No unlock record survives.
  - [ ] The reminder line is shown.
  - [ ] The generation counter is fresh.
  - [ ] No address is pre-filled.
  - [ ] The two-person test exists.
- **Test plan:** the two-person test in CI, manual script (sign out and in again on the same tab).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: role handover in groups - `LeaveResult` with `{ kind: 'handover' }` (`packages/core/src/groups/roles.ts:175`, 194). NOT BUILT: a device hand-over; nearest `RelockSettings` (`packages/core/src/private-vault/relock.ts:14`).
- **Arabic and RTL:** The reminder line is one Arabic sentence and the sign-in labels are unchanged.

### ENC-138 Two accounts in one browser profile

- **Parent / sub-features:** children ENC-138.1 (isolation), ENC-138.2 (keys), ENC-138.3 (switch)
- **What it does:** Two accounts used in the same browser profile keep separate keys, separate caches and separate unlock state, and one being unlocked never unlocks the other.
- **Rules and edge cases:**
  - 1. Keys are held per account in memory, keyed by the account id, and each account has its own generation counter.
  - 2. The decrypted cache is per account and is cleared for both on a lock-all action, which the interface offers.
  - 3. Switching accounts locks the one being left, so only one account is unlocked at a time.
  - 4. An unlock attempt for account B while A is unlocked first locks A, and the screen says so once.
  - 5. Stored settings such as auto lock are per account, not per browser profile.
  - 6. A test unlocks A, switches to B and asserts that a read on A returns `locked`.
- **Data:** no table; in-memory per account.
- **API and events:** none.
- **UI:** The account switcher with the lock-on-switch behavior.
- **Repo placement:** `apps/web/src/app/(app)/`, `packages/core/src/vault/session.ts`.
- **Dependencies:** ENC-031, ENC-132, ENC-137.
- **Acceptance:**
  - [ ] Keys and caches are per account.
  - [ ] Lock-all clears both.
  - [ ] Switching locks the previous account.
  - [ ] Unlocking B locks A with one line.
  - [ ] Settings are per account.
  - [ ] The switch test exists.
- **Test plan:** the switch test in CI, manual script (two accounts in one profile).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: a deliberate statement that it is unsupported - `multiAccountSupported(): false` (`packages/core/src/platform-auth/index.ts:32`). NOT BUILT: a second account in one profile; nearest `requirePrincipal` (`apps/web/src/server/handlers/devices/pairing/route.ts:10`).
- **Arabic and RTL:** The one-line notice is Arabic and names the account that was locked by its display name.

### ENC-139 Sessions from shared devices are visible

- **Parent / sub-features:** children ENC-139.1 (device list), ENC-139.2 (marking), ENC-139.3 (revocation)
- **What it does:** A shared-device session appears in the person's device list marked as shared, and can be ended from any other device.
- **Rules and edge cases:**
  - 1. The session appears with the label the person typed plus a shared chip, and never with an address.
  - 2. It expires on its own at the end of the session, and the list shows the last activity time.
  - 3. Ending it from another device signs it out and clears its in-memory keys at the next request.
  - 4. A shared session cannot be approved as a device for later joins (ENC-108), since it holds no key material between sessions.
  - 5. The list distinguishes shared sessions from ordinary devices in one column, and the empty state says when there are none.
  - 6. The list is per account and is not visible to a workspace admin.
- **Data:** `sessions` rows with the shared flag.
- **API and events:** `GET /api/sessions`, `DELETE /api/sessions/:id`; audit `session.revoked`.
- **UI:** The device list with the shared chip and the empty state.
- **Repo placement:** `apps/web/src/app/(settings)/devices/`, `packages/core/src/vault/session.ts`.
- **Dependencies:** ENC-130, ENC-026, ENC-108.
- **Acceptance:**
  - [ ] Shared sessions are marked and carry no address.
  - [ ] Last activity is shown.
  - [ ] Remote end works.
  - [ ] Shared sessions cannot be approved as devices.
  - [ ] The column distinguishes the two kinds.
  - [ ] Admins cannot see the list.
- **Test plan:** integration test on remote end, manual script (open a shared session and read the device list).
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: paired devices are listed - `apps/web/src/components/PairedDevicesPanel.tsx:32` over `GET /api/devices/pairing` (`apps/web/src/server/handlers/devices/pairing/route.ts:51`). NOT BUILT: a shared session among them.
- **Arabic and RTL:** The shared chip is one Arabic word and the label is as typed.
