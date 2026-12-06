# 27.104 A vault item on the lock screen, a widget, or a notification

**Baseline recheck, 2026-12-05, main 02520e002e:** 2 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

Surfaces outside the app can show text without the vault open. These entries say what they may show.

### ENC-1028 Outside surfaces show nothing from the vault

- **Parent / sub-features:** children ENC-1029, ENC-1030, ENC-1031, ENC-1035
- **What it does:** A notification, a widget, a share sheet suggestion, or a lock screen card never holds a vault item's title or body.
- **Rules and edge cases:**
  - 1. The only text a surface may show is a fixed label such as a vault item changed.
  - 2. A surface never holds a count of vault items.
  - 3. A test asserts that a notification payload has no vault title.
  - 4. The label is the same for every vault event so that events cannot be told apart.
  - 5. A push payload carries no item id of a vault item.
  - 6. The setting to show more is not offered.
  - 7. The limits say that a notification still shows that something happened.
- **Data:** none stored.
- **API and events:** surface suppressed event.
- **UI:** The notification preview.
- **Repo placement:** `packages/core/src/vault/surfaces.ts` (new).
- **Dependencies:** ENC-560, ENC-1029, ENC-1030, ENC-1031, ENC-1035
- **Acceptance:**
  - [ ] Surfaces carry fixed labels.
  - [ ] No counts are shown.
  - [ ] The payload test exists.
  - [ ] Labels are identical.
  - [ ] Push has no id.
  - [ ] No setting reveals more.
  - [ ] The happened limit is stated.
- **Test plan:** a payload test, a label test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` the product already suppresses output on a shared device (`notifications/away-notice.ts`; `habits/scene-link.ts:123`) and the vault has no surface gate of its own.
- **Arabic and RTL:** The fixed label is Arabic.

### ENC-1029 Widgets

- **Parent / sub-features:** parent ENC-1028
- **What it does:** A widget never reads the vault, and a widget that wants vault data shows an open the app button.
- **Rules and edge cases:**
  - 1. A widget runs without the vault key and cannot request it.
  - 2. A widget's cached data is built only from non vault items.
  - 3. A test asserts that no widget timeline entry has a vault id.
  - 4. The open button shows no item name.
  - 5. Locking the vault refreshes widgets within one minute, our number.
  - 6. The limits say that a widget on a lock screen is visible to anyone near.
- **Data:** widget data without vault items.
- **API and events:** none.
- **UI:** The widget view.
- **Repo placement:** `packages/core/src/vault/surfaces.ts` (new).
- **Dependencies:** ENC-1028
- **Acceptance:**
  - [ ] Widgets hold no key.
  - [ ] Caches skip the vault.
  - [ ] The test exists.
  - [ ] The button has no name.
  - [ ] Refresh is within a minute.
  - [ ] The nearby limit is stated.
- **Test plan:** a cache test, a refresh test, a copy review.
- **Sources:** our design, marked proposal.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/vault/surfaces.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; no widget reads a vault item.
- **Arabic and RTL:** The widget text is Arabic.

### ENC-1030 Share sheet and suggestions

- **Parent / sub-features:** parent ENC-1028
- **What it does:** Suggestions from the system, such as recent items, never include vault items.
- **Rules and edge cases:**
  - 1. The app donates no vault item to any system suggestion list.
  - 2. Opening a vault item does not add it to recent items outside the app.
  - 3. A test asserts that no donation call is made for a vault item.
  - 4. Search indexing by the platform skips vault items.
  - 5. A shortcut to a vault item is refused with a stated reason.
  - 6. The limits say that the platform may keep what an earlier version donated, and cleaning it is the person's job.
- **Data:** none.
- **API and events:** donation skipped event.
- **UI:** The refusal text.
- **Repo placement:** `packages/core/src/vault/surfaces.ts` (new).
- **Dependencies:** ENC-1028
- **Acceptance:**
  - [ ] No donations are made.
  - [ ] Recents skip the vault.
  - [ ] The test exists.
  - [ ] Indexing skips the vault.
  - [ ] Shortcuts are refused.
  - [ ] The earlier version limit is stated.
- **Test plan:** a donation test, an index test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` incoming shares have an intake (`packages/core/src/platform-intake/share-intake.ts`) and nothing controls an outgoing suggestion.
- **Arabic and RTL:** The refusal is Arabic.

### ENC-1031 Notification actions

- **Parent / sub-features:** parent ENC-1028
- **What it does:** A notification action never acts on a vault item, and a reply from a notification is refused for vault threads.
- **Rules and edge cases:**
  - 1. Actions such as reply or mark done skip vault threads.
  - 2. A tap opens the app to the lock state.
  - 3. A test asserts that a notification action on a vault thread is not registered.
  - 4. Reading is only after unlock.
  - 5. A watch or a car display shows the fixed label too.
  - 6. The limits say that a connected device's own settings are outside the app.
- **Data:** none.
- **API and events:** none.
- **UI:** The notification.
- **Repo placement:** `packages/core/src/vault/surfaces.ts` (new).
- **Dependencies:** ENC-1028, ENC-1029
- **Acceptance:**
  - [ ] Actions skip vault threads.
  - [ ] A tap opens the lock state.
  - [ ] The test exists.
  - [ ] Reading needs unlock.
  - [ ] Other displays show the label.
  - [ ] The device limit is stated.
- **Test plan:** an action test, a tap test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` a notifications log route exists (`apps/web/src/server/handlers/notifications/log/route.ts`) and no notification action touches a vault item.
- **Arabic and RTL:** The label is Arabic.

### ENC-1032 Screen recording and previews of the app

- **Parent / sub-features:** parent ENC-1028
- **What it does:** The app switcher snapshot and recents screenshots of the app hide vault content.
- **Rules and edge cases:**
  - 1. When the app goes to the background with a vault item open, the snapshot is replaced by a blank cover.
  - 2. The cover is applied before the system takes the snapshot.
  - 3. A test asserts that the background transition applies the cover.
  - 4. The cover shows only the app name.
  - 5. The cover is removed after the person unlocks again.
  - 6. The limits say that a platform that does not support the cover cannot hide the snapshot.
- **Data:** none.
- **API and events:** cover applied event.
- **UI:** The cover.
- **Repo placement:** `packages/core/src/vault/surfaces.ts` (new).
- **Dependencies:** ENC-1028
- **Acceptance:**
  - [ ] A cover replaces the snapshot.
  - [ ] The cover is early.
  - [ ] The test exists.
  - [ ] The cover shows a name.
  - [ ] Unlock removes it.
  - [ ] The platform limit is stated.
- **Test plan:** a transition test, a platform test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` a watermark exists for a revealed value and is off by default (`private-vault/watermark.ts:9,32,37`), print masking exists (`private-vault/capture-note.ts:33,38,41`), and nothing detects a recording.
- **Arabic and RTL:** The cover name is Arabic.

### ENC-1033 Clipboard and drag

- **Parent / sub-features:** parent ENC-1028
- **What it does:** Copying from a vault item uses a short lived clipboard entry that is marked private where the platform allows.
- **Rules and edge cases:**
  - 1. A copied value expires from the clipboard after 60 seconds, our number.
  - 2. A copy is marked private where the platform supports a mark.
  - 3. A test asserts that the clipboard is cleared after the period only if it still holds the copied value.
  - 4. Dragging a vault item out of the app is refused.
  - 5. A paste to another app is the person's act and is not tracked.
  - 6. The limits say that a clipboard manager may keep the value.
- **Data:** a timer in memory.
- **API and events:** clipboard cleared event.
- **UI:** The copy toast.
- **Repo placement:** `packages/core/src/vault/surfaces.ts` (new).
- **Dependencies:** ENC-1028
- **Acceptance:**
  - [ ] The period is 60 seconds.
  - [ ] A private mark is set.
  - [ ] The test exists.
  - [ ] Drag is refused.
  - [ ] Pastes are not tracked.
  - [ ] The manager limit is stated.
- **Test plan:** a timer test, a drag test, a copy review.
- **Sources:** our design, marked proposal.
- **Baseline:** `[~]` a secret clipboard clears after thirty seconds (`private-vault/clipboard.ts:17`) and drag is not handled anywhere.
- **Arabic and RTL:** The toast is Arabic.

### ENC-1034 Voice and accessibility readers

- **Parent / sub-features:** parent ENC-1028
- **What it does:** A screen reader reads a vault item only while unlocked, and the locked state reads a fixed label.
- **Rules and edge cases:**
  - 1. The locked state is exposed to assistive tools as one label.
  - 2. The label has no title.
  - 3. A test asserts that the accessibility tree has no vault text when locked.
  - 4. Unlocked reading follows the normal reader rules.
  - 5. A voice command to read a vault item asks for unlock first.
  - 6. The limits say that a reader may speak aloud in a shared room.
- **Data:** none.
- **API and events:** none.
- **UI:** The locked label.
- **Repo placement:** `packages/core/src/vault/surfaces.ts` (new).
- **Dependencies:** ENC-1028
- **Acceptance:**
  - [ ] Locked state is one label.
  - [ ] No title is exposed.
  - [ ] The test exists.
  - [ ] Unlocked reading works.
  - [ ] Voice asks for unlock.
  - [ ] The room limit is stated.
- **Test plan:** a tree test, a voice test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/vault/surfaces.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing; no reader or voice path is gated.
- **Arabic and RTL:** The label is Arabic and reads in order.

### ENC-1035 What this cannot promise

- **Parent / sub-features:** parent ENC-1028
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. The vault cannot stop a person from reading a screen over a shoulder.
  - 2. The vault cannot control a platform that keeps a snapshot.
  - 3. The vault cannot remove what the person pasted elsewhere.
  - 4. The vault cannot hide that a notification arrived.
  - 5. The vault cannot control a connected watch's settings.
  - 6. The vault cannot clear a clipboard manager.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/surfaces.ts` (new).
- **Dependencies:** ENC-1028
- **Acceptance:**
  - [ ] The limits are stated.
  - [ ] The screen shows them.
  - [ ] The wording is plain.
  - [ ] No promise exceeds the design.
  - [ ] The list is reviewed with each change.
  - [ ] The copy is tested.
  - [ ] Arabic is reviewed.
- **Test plan:** a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no limits copy for an outside surface.
- **Arabic and RTL:** The limits text is Arabic.
