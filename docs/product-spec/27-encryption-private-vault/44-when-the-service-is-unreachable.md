# 27.44 When the service is unreachable

A local first vault should keep working when the service does not. These entries say what still works, what waits, and what a person is told.

### ENC-430 The vault works with no service

- **Parent / sub-features:** children ENC-431 (key state), ENC-432 (waits), ENC-433 (errors), ENC-439 (limits)
- **What it does:** Unlocking, reading cached items, editing, and searching work with the service down, and the app says it is offline rather than pretending.
- **Rules and edge cases:**
  - 1. Unlock is local, so it works with no network and no service.
  - 2. A cached item opens and can be edited, and the save goes to the queue (ENC-372).
  - 3. Search over the local index works, with the incomplete line only if the catch up was interrupted (ENC-376).
  - 4. The app shows an offline state in one place, with the last successful sync time.
  - 5. An item that is remote only cannot be opened, and the row says it needs a connection rather than showing an error.
  - 6. The offline state never blocks the item list or the editor, so a person can keep working.
  - 7. A person who has never unlocked this device cannot unlock offline, because the key ceremony needs the service (ENC-110).
- **Data:** a last sync time per device.
- **API and events:** none.
- **UI:** The offline state with the last sync time.
- **Repo placement:** `packages/core/src/vault/offline-state.ts` (new).
- **Dependencies:** ENC-050, ENC-372, ENC-376.
- **Acceptance:**
  - [ ] Unlock works offline.
  - [ ] Cached items open and edit.
  - [ ] Local search works.
  - [ ] The offline state shows the last sync time.
  - [ ] Remote only items say they need a connection.
  - [ ] Nothing blocks the editor.
  - [ ] A first unlock still needs the service.
- **Test plan:** an offline harness test per action, a first unlock test.
- **Sources:** our design.
- **Baseline:** `[x]` the offline state with its last sync time, the remote only row, the first unlock rule and the never block the editor rule are pure functions in `packages/core/src/private-vault/offline-state.ts`, covered by `packages/core/tests/private-vault-offline.test.ts`; no UI renders them yet.
- **Arabic and RTL:** The last sync time renders in the reader's timezone with the date written out.

### ENC-431 When key state cannot be fetched

- **Parent / sub-features:** parent ENC-430; children ENC-373
- **What it does:** A device that cannot reach the key state keeps working with what it has, and stops when a key it needs is missing.
- **Rules and edge cases:**
  - 1. The device uses its cached key state, with the epoch and generation it last saw.
  - 2. It can open items whose keys it already holds, and refuses items from an epoch it has no key for with a message that says a connection is needed.
  - 3. It never assumes its own status is unchanged, so it does not claim to be active; the app says the device status is unknown until the service is reachable.
  - 4. A local write continues to work for items the device can open, and the envelope records the epoch it used.
  - 5. On reconnection, the key state is fetched before the queue is replayed, so a revoked device learns it is revoked before sending anything (ENC-373).
  - 6. A cached key state older than 30 days is treated as unknown, and the vault requires a connection before any write, because the world may have changed too much.
  - 7. The person sees one line about the unknown status, not a warning on every item.
- **Data:** the cached key state with a fetched at time.
- **API and events:** none.
- **UI:** The one line about unknown device status.
- **Repo placement:** `packages/core/src/vault/key-state.ts` (new).
- **Dependencies:** ENC-373, ENC-430, ENC-330.
- **Acceptance:**
  - [ ] Cached key state is used.
  - [ ] Items from an unknown epoch are refused with the connection message.
  - [ ] The device never claims to be active.
  - [ ] Local writes record their epoch.
  - [ ] Key state is fetched before the queue replays.
  - [ ] A 30 day stale state blocks writes.
  - [ ] One line only.
- **Test plan:** an offline key state test per case, a reconnect ordering test.
- **Sources:** our design.
- **Baseline:** `[x]` the cached key state, the epoch refusal, the stale cache write block and the unknown device status are in `packages/core/src/private-vault/key-state.ts`, covered by `packages/core/tests/private-vault-offline.test.ts`.
- **Arabic and RTL:** The one line is a single Arabic sentence.

### ENC-432 What waits and what does not

- **Parent / sub-features:** parent ENC-430
- **What it does:** Each vault feature is either local or waiting, and the app says which on the feature itself.
- **Rules and edge cases:**
  - 1. Local: unlock, open a cached item, edit, search the local index, compare versions whose bodies are local, and make room.
  - 2. Waiting: sync, fetch a remote item, fetch a version body, share an item with someone new, and change the vault's settings.
  - 3. A waiting action shows as waiting, not as failed, and the person can retry when connected.
  - 4. The vault list marks items with unsent changes with a small marker, so a person knows what has not left the device.
  - 5. A waiting action is kept in a list the person can see, with the action and the item, so nothing is silently dropped.
  - 6. The waiting list is capped at 200 entries, and beyond that the oldest is summarised into a count.
  - 7. The waiting list is cleared on success and kept on failure with the reason.
- **Data:** a waiting actions list on device.
- **API and events:** none.
- **UI:** The waiting list and the unsent marker.
- **Repo placement:** `packages/core/src/vault/waiting-actions.ts` (new).
- **Dependencies:** ENC-430, ENC-372.
- **Acceptance:**
  - [ ] The five local features work offline.
  - [ ] The five waiting features wait rather than fail.
  - [ ] Waiting is distinct from failed.
  - [ ] Unsent markers appear in the list.
  - [ ] The waiting list is visible.
  - [ ] The 200 entry cap summarises.
  - [ ] Success clears and failure keeps with a reason.
- **Test plan:** an offline test per feature, a list cap test.
- **Sources:** our design.
- **Baseline:** `[x]` the local and waiting feature lists, the unsent marker and the capped waiting list are in `packages/core/src/private-vault/waiting-actions.ts`, covered by `packages/core/tests/private-vault-offline.test.ts`.
- **Arabic and RTL:** The unsent marker is a short Arabic phrase and the list rows read right to left.

### ENC-433 Telling an outage from an error

- **Parent / sub-features:** parent ENC-430; children ENC-130
- **What it does:** A person can tell whether the vault is waiting on the service or something is actually wrong.
- **Rules and edge cases:**
  - 1. A network failure, a service error, and a refused request each get different copy, because the person's next step differs.
  - 2. The copy names the next step: wait, retry, or contact support, and never all three.
  - 3. A service error that persists for three attempts shows a status line that says the service is having trouble, sourced from the health endpoint's own state rather than guessed.
  - 4. The health state is cached for 60 seconds, so a burst of failures does not hammer the endpoint.
  - 5. A refused request, such as a revoked session, is never described as a network problem, because that would hide a security event.
  - 6. The vault never shows a spinner for more than 10 seconds without a message and a way out.
  - 7. The copy for each of the three cases is reviewed together, so the differences are deliberate.
- **Data:** a cached health state with a fetched at time.
- **API and events:** the health endpoint's state.
- **UI:** The three error copies and the status line.
- **Repo placement:** `packages/core/src/vault/errors.ts` (new).
- **Dependencies:** ENC-130, ENC-430, ENC-421.
- **Acceptance:**
  - [ ] Three distinct copies exist.
  - [ ] Each names exactly one next step.
  - [ ] The status line comes from the health state.
  - [ ] The health state is cached for 60 seconds.
  - [ ] A refusal is never called a network problem.
  - [ ] No spinner past 10 seconds without a message.
  - [ ] The copies are reviewed together.
- **Test plan:** a copy table test per case, a spinner timeout test.
- **Sources:** our design.
- **Baseline:** `[x]` the three copies with one next step each, the health status line with its 60 second cache and the spinner rule are in `packages/core/src/private-vault/errors.ts`; the health endpoint is not called from here.
- **Arabic and RTL:** Each copy is one Arabic sentence with the action as a button.

### ENC-434 Coming back after an outage

- **Parent / sub-features:** parent ENC-430; children ENC-371
- **What it does:** Reconnection resumes in a fixed order, and the person is not asked to press anything to make it happen.
- **Rules and edge cases:**
  - 1. The order is: fetch key state, replay the write queue, then catch up from the log.
  - 2. Key state first, so a revoked device stops before sending anything (ENC-431).
  - 3. The queue replays before the catch up, so the person's own edits are applied before other people's changes arrive, which makes a conflict easier to understand.
  - 4. The whole resume runs in the background with the progress indicator, and no modal blocks the app.
  - 5. A failure at any step stops the sequence and retries with backoff, starting again from that step and not from the beginning.
  - 6. A resume that runs more than 30 seconds shows the catch up summary when it finishes (ENC-378).
  - 7. The person sees one notice when the resume completes, and nothing while it runs unless it fails.
- **Data:** a resume step marker on device.
- **API and events:** none.
- **UI:** The background progress indicator and the completion notice.
- **Repo placement:** `packages/core/src/vault/resume.ts` (new).
- **Dependencies:** ENC-431, ENC-372, ENC-371.
- **Acceptance:**
  - [ ] The three step order is fixed.
  - [ ] Key state runs first.
  - [ ] The queue replays before catch up.
  - [ ] No modal blocks the app.
  - [ ] A failure resumes from its own step.
  - [ ] The 30 second summary rule applies.
  - [ ] One notice on completion.
- **Test plan:** an ordering test with recorded steps, a failure and retry test.
- **Sources:** our design.
- **Baseline:** `[x]` the fixed order, the resume from the failed step, the no modal rule, the summary threshold and the retry backoff are in `packages/core/src/private-vault/resume.ts`.
- **Arabic and RTL:** The completion notice is one Arabic sentence.

### ENC-435 A long outage

- **Parent / sub-features:** parent ENC-430
- **What it does:** An outage of hours is different from one of seconds, and the app changes what it does and what it says.
- **Rules and edge cases:**
  - 1. After 15 minutes the offline state stops retrying every few seconds and backs off to one attempt per minute, so the device is not draining the battery.
  - 2. After 24 hours the offline state says the vault has not synced in a day, with the time of the last sync.
  - 3. The write queue caps still apply during an outage, and the person is warned before the cap is reached (ENC-372).
  - 4. The app never deletes cached items to make an outage less visible.
  - 5. A person can copy the content of an item out while offline, and the export rule for its label still applies (PRM-453).
  - 6. When the service returns, the resume follows the order in ENC-434, and a very large backlog shows the summary rather than a silent catch up.
  - 7. The app records the outage start and end in the debug log, with no content, so a support case can be understood.
- **Data:** the outage start and end in the debug log.
- **API and events:** none.
- **UI:** The day long offline state.
- **Repo placement:** `packages/core/src/vault/offline-state.ts` (new).
- **Dependencies:** ENC-430, ENC-434, ENC-372.
- **Acceptance:**
  - [ ] The backoff to one attempt per minute exists.
  - [ ] The 24 hour state shows the last sync time.
  - [ ] Queue caps still apply with a warning.
  - [ ] No cached items are deleted.
  - [ ] Copying out respects the label.
  - [ ] The resume order applies after an outage.
  - [ ] The debug log records start and end.
- **Test plan:** a fake clock backoff test, a 24 hour state test.
- **Sources:** our design.
- **Baseline:** `[x]` the retry backoff after fifteen minutes, the day long state, the never delete a cached item rule and the outage log fields are in `packages/core/src/private-vault/offline-state.ts`.
- **Arabic and RTL:** The 24 hour state gives the last sync time in the reader's timezone.

### ENC-436 An outage during the key ceremony

- **Parent / sub-features:** parent ENC-430; children ENC-110
- **What it does:** A key ceremony that fails partway leaves the device in a known state, and the person can start again cleanly.
- **Rules and edge cases:**
  - 1. The ceremony writes its progress to a local marker, so a restart knows whether it finished.
  - 2. A ceremony that did not finish deletes any partial key material before starting again, so no half key exists.
  - 3. The person sees one message that says the setup did not finish and offers to try again, with no partial vault left behind.
  - 4. An item cannot be created before the ceremony completes, so no content is encrypted with a key that will be discarded.
  - 5. A device that finished the ceremony but could not tell the service retries the registration on the next start, using the key it already made.
  - 6. The retry is idempotent: two attempts with the same device id produce one device, not two.
  - 7. The marker is cleared only after the service confirms, so a crash between the two leaves the retry path.
- **Data:** a ceremony marker with its step and a device id.
- **API and events:** the registration endpoint is idempotent per device id.
- **UI:** The setup did not finish message with the retry action.
- **Repo placement:** `packages/core/src/vault/ceremony.ts` (new).
- **Dependencies:** ENC-110, ENC-430, ENC-240.
- **Acceptance:**
  - [ ] The marker records progress.
  - [ ] Partial key material is deleted before a retry.
  - [ ] One message offers a retry.
  - [ ] No item can be created early.
  - [ ] Registration retries on the next start.
  - [ ] Registration is idempotent per device id.
  - [ ] The marker clears only after confirmation.
- **Test plan:** a crash at each step test, an idempotent registration test.
- **Sources:** our design.
- **Baseline:** `[x]` the ceremony marker, the restart plan, the per device registration key and the refusal before confirmation are in `packages/core/src/private-vault/ceremony.ts`.
- **Arabic and RTL:** The message is one Arabic sentence with the retry action as a button.

### ENC-437 Outage and shared vaults

- **Parent / sub-features:** parent ENC-430; children ENC-120
- **What it does:** In a shared vault an outage means the person may be working on an older copy, and the app says so without blocking them.
- **Rules and edge cases:**
  - 1. A shared item opened offline shows its last synced time and a marker that others may have changed it.
  - 2. Editing is allowed, and the edit is queued as normal.
  - 3. A person who lost access to the item during the outage finds out at the resume, and the item is removed then (ENC-377).
  - 4. The app never claims an item is up to date while offline, and the marker is on every shared item, not only edited ones.
  - 5. A comment written offline is queued and appears with its original time, which the catch up corrects if the clock was wrong (ENC-374).
  - 6. The shared vault's key rotation during an outage means some items cannot be opened until the resume, and the row says so.
  - 7. The app does not ask the person to avoid editing during an outage, because that would make the product useless exactly when it is needed.
- **Data:** a last synced time per item.
- **API and events:** none.
- **UI:** The may have changed marker and the last synced time.
- **Repo placement:** `packages/core/src/vault/offline-state.ts` (new).
- **Dependencies:** ENC-120, ENC-430, ENC-377.
- **Acceptance:**
  - [ ] The marker appears on every shared item offline.
  - [ ] Editing is allowed and queued.
  - [ ] Lost access is handled at resume.
  - [ ] No up to date claim offline.
  - [ ] Comment times are corrected after a clock fix.
  - [ ] Rotation blocked items say so.
  - [ ] No advice to stop editing.
- **Test plan:** an offline shared vault fixture test, a resume removal test.
- **Sources:** our design.
- **Baseline:** `[~]` the shared item marker, the never up to date rule, the rotation pending row and the never ask a person to stop editing rule are in `packages/core/src/private-vault/offline-state.ts`; no shared vault model exists in the tree to attach them to yet.
- **Arabic and RTL:** The marker is a short Arabic phrase and the synced time renders in the reader's timezone.

### ENC-438 Support during an outage

- **Parent / sub-features:** parent ENC-430; children ENC-150
- **What it does:** Support can help with an outage using what the person can tell them, and without asking for anything that would break the vault.
- **Rules and edge cases:**
  - 1. The support bundle can be produced offline and exported when a connection returns, and it contains numbers, states, and codes with no content.
  - 2. Support never asks for a PIN, a recovery code, or a key, and the support script says so in its first line.
  - 3. The bundle includes the last sync time, the queue count, the offline state, and the debug log lines about outages, with content excluded.
  - 4. A person who cannot export the bundle can read a short code on screen and give it to support, and the code maps to the same state fields.
  - 5. Support can see the service's own health state for the person's region, and can say whether the outage is known.
  - 6. The bundle is generated locally, so it works with no service, which is the case it exists for.
  - 7. The bundle is capped at 1 MB and lists what it excluded, so a person can see it is safe to send.
- **Data:** the bundle fields and the short code mapping.
- **API and events:** none.
- **UI:** The bundle export and the short code.
- **Repo placement:** `packages/core/src/vault/support-bundle.ts` (new).
- **Dependencies:** ENC-150, ENC-430, ENC-433.
- **Acceptance:**
  - [ ] The bundle works offline.
  - [ ] The support script forbids asking for secrets.
  - [ ] The bundle carries the four state groups and no content.
  - [ ] The short code maps to the same fields.
  - [ ] Support can see the region health state.
  - [ ] Generation is local.
  - [ ] The 1 MB cap and the exclusion list exist.
- **Test plan:** a bundle content test asserting no content fields, a short code mapping test.
- **Sources:** our design.
- **Baseline:** `[x]` the four bundle fields, the exclusion list, the one megabyte cap, the short code and the script's first line are in `packages/core/src/private-vault/support-bundle.ts`.
- **Arabic and RTL:** The short code is Latin characters shown left to right inside the Arabic screen.

### ENC-439 What local first cannot promise during an outage

- **Parent / sub-features:** parent ENC-430
- **What it does:** The limits are stated, because an outage is when people test the promise.
- **Rules and edge cases:**
  - 1. A device that has never unlocked cannot start during an outage, because the ceremony needs the service.
  - 2. A remote only item cannot be read during an outage, and no amount of retrying changes that.
  - 3. Sharing with someone new cannot happen during an outage, because the other person's access needs the service.
  - 4. A revoked device does not know it is revoked until the resume, so a person who lost their device should remove it from another device rather than wait.
  - 5. A conflict caused during an outage still needs a person to resolve it after the resume.
  - 6. An outage does not weaken any encryption or cache rule, and the vault does not lower protection to keep working.
  - 7. Nothing here is a promise about a service outage's length, and the product never states a recovery time it does not control.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the offline state help.
- **Repo placement:** `packages/core/src/vault/offline-state.ts` (new).
- **Dependencies:** ENC-430, ENC-436, ENC-437.
- **Acceptance:**
  - [ ] The first unlock limit is stated.
  - [ ] The remote only limit is stated.
  - [ ] The new share limit is stated.
  - [ ] The revoked device advice is stated.
  - [ ] The conflict requirement is stated.
  - [ ] No protection is lowered.
  - [ ] No recovery time is promised.
- **Test plan:** a copy review of the limits text, an offline state render test.
- **Sources:** our design.
- **Baseline:** `[x]` the seven limits, the never lower protection rule and the never promise a recovery time rule are in `packages/core/src/private-vault/offline-state.ts`.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
