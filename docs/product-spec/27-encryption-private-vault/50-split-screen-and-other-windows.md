# 27.50 Split screen, drag and drop, and other windows

**Baseline recheck, 2026-12-05, main 02520e002e:** 8 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/components/AppearanceApplier.tsx` exists and the import graph reaches it; `apps/web/tests/database-grid-ui.test.ts` imports it; not driven in a browser.

A vault on a tablet or a desktop can be open next to something else. These entries keep that from becoming a leak.

### ENC-490 Content next to the vault

- **Parent / sub-features:** children ENC-491 (drag and drop), ENC-492 (screen share), ENC-493 (external keyboard), ENC-499 (limits)
- **What it does:** The vault assumes another app can see the same screen, and it behaves accordingly without hiding the fact from the person.
- **Rules and edge cases:**
  - 1. The vault does not claim the screen is private, and the settings text says another app in split view can see it.
  - 2. The screen protection setting covers the whole app window, and in split view it covers only the vault's window where the platform allows it.
  - 3. A person can hide content with a tap on the title bar, which covers the item without locking the vault, so a glance away is quick.
  - 4. The hide action is available on every vault screen and is reachable by keyboard.
  - 5. The vault never assumes the other window is the person's own, and it never asks them to confirm what else is open.
  - 6. A screenshot taken while the vault is visible is outside the app's control on most platforms, and the limits say so.
  - 7. The quick hide state clears on unlock or on a deliberate show, and never on a timer, so a person is not surprised by content appearing.
- **Data:** a per session hide state.
- **API and events:** none.
- **UI:** The quick hide action on the title bar.
- **Repo placement:** `apps/web/src/components/vault/quick-hide.tsx` (new).
- **Dependencies:** ENC-100, ENC-427, ENC-491.
- **Acceptance:**
  - [ ] The split view statement is in settings.
  - [ ] Screen protection covers the app window.
  - [ ] Quick hide exists on every vault screen.
  - [ ] Quick hide is keyboard reachable.
  - [ ] The vault never asks what else is open.
  - [ ] The screenshot limit is stated.
  - [ ] Quick hide clears only on unlock or show.
- **Test plan:** a quick hide test per screen, a copy review of the settings text.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/vault-windows.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no quick hide exists: `apps/web/src/components/vault/` is not a directory at 9e1c04be41, and a grep for quick-hide or a vault blur toggle over apps/web/src and packages/core/src returns nothing.
- **Arabic and RTL:** The hide action label is a short Arabic phrase and the covered state carries no text.

### ENC-491 Dragging content out and in

- **Parent / sub-features:** parent ENC-490
- **What it does:** Dragging from the vault decrypts only what the person dragged, and dragging in creates a new encrypted item rather than a link to a plaintext file.
- **Rules and edge cases:**
  - 1. A drag out writes the plaintext to the drop target's own storage, which is outside the vault, and the vault says so before the first drag.
  - 2. The vault never keeps a copy of what it dragged out, and it does not track the drop target.
  - 3. A drag in of a file encrypts it on drop and deletes the temporary plaintext it used, per the temporary file rules (ENC-452).
  - 4. A drag in from another app never keeps a reference to the source file, so a later change to the source does not change the vault item.
  - 5. A drag between two vault windows of the same workspace is a copy per the copy rules, not a move.
  - 6. A drag between two workspaces is refused, because a cross vault copy needs the copy action with its two permission checks.
  - 7. The person can turn drag out off entirely, and then the item body refuses to start a drag while the title still drags as a reference.
- **Data:** a per person drag out setting.
- **API and events:** none.
- **UI:** The first drag notice and the setting.
- **Repo placement:** `apps/web/src/lib/vault/drag.ts` (new).
- **Dependencies:** ENC-452, ENC-490, ENC-448.
- **Acceptance:**
  - [ ] The first drag notice exists.
  - [ ] No copy of dragged out content is kept.
  - [ ] A drag in deletes its temporary file.
  - [ ] No reference to a source file is kept.
  - [ ] Same workspace drag is a copy.
  - [ ] Cross workspace drag is refused.
  - [ ] The drag out off setting exists.
- **Test plan:** a drag fixture test per direction, a temporary file cleanup test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/vault-windows.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no drag handling for vault content exists. The only drag code in the tree is the database grid's (`apps/web/src/lib/database-transfer-ui.ts`, `apps/web/src/lib/database-grid-ui.ts`), which moves database rows, not vault items or files.
- **Arabic and RTL:** The notice is one Arabic sentence.

### ENC-492 Screen sharing and recording

- **Parent / sub-features:** parent ENC-490
- **What it does:** The vault notices when the platform reports a screen share and says so, without pretending it can stop the capture.
- **Rules and edge cases:**
  - 1. Where the platform reports an active screen share or recording, the vault shows a persistent marker naming it.
  - 2. The marker does not block reading, because a person may be sharing deliberately, for example to explain something.
  - 3. The marker appears before content is drawn, so a person does not show something by accident while the marker loads.
  - 4. The marker is dismissed only by ending the share, and the vault rechecks the state every 30 seconds while open.
  - 5. The vault does not log the marker's appearance as a security event, because a share is not an attack.
  - 6. Where the platform cannot report a share, the vault says so in its limits and shows no marker, rather than guessing.
  - 7. The marker is the same shape on every platform, so support can describe it once.
- **Data:** none new.
- **API and events:** none.
- **UI:** The share marker.
- **Repo placement:** `apps/web/src/components/vault/share-marker.tsx` (new).
- **Dependencies:** ENC-490, ENC-100, ENC-429.
- **Acceptance:**
  - [ ] The marker shows when reported.
  - [ ] It does not block reading.
  - [ ] It appears before content.
  - [ ] It clears only when the share ends.
  - [ ] The state is rechecked every 30 seconds.
  - [ ] No security event is logged.
  - [ ] Platforms without reporting are named in the limits.
- **Test plan:** a marker state test per platform, a recheck test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/vault-windows.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no code reads a screen-share or screen-capture state. The only `isRecording` in the tree is `apps/web/src/components/settings/ShortcutsSection.tsx:172`, which records a key binding.
- **Arabic and RTL:** The marker text is one Arabic sentence.

### ENC-493 An external keyboard and a second screen

- **Parent / sub-features:** parent ENC-490; children ENC-424
- **What it does:** An external display is treated as a place content can be seen, and the vault states that a second screen is outside its protection.
- **Rules and edge cases:**
  - 1. On a platform that supports a second display, the vault can render there, and the screen protection applies per display where the platform allows.
  - 2. Where the platform cannot protect a second display, the vault says so before content is shown there, once per session.
  - 3. An external keyboard's input is treated as the person's input, and the vault does not distinguish it.
  - 4. A hardware keyboard shortcut for the quick hide action exists and is the same on every platform.
  - 5. The vault never sends content to a display the platform reports as not the active one without the person's action, such as moving the window.
  - 6. A screen share to a projector is treated as a share, per the marker rule.
  - 7. The settings text says which displays the protection covers on each platform.
- **Data:** a per session acknowledgement of the second display limit.
- **API and events:** none.
- **UI:** The one per session statement and the shortcut.
- **Repo placement:** `apps/web/src/components/vault/displays.ts` (new).
- **Dependencies:** ENC-490, ENC-424, ENC-492.
- **Acceptance:**
  - [ ] Protection applies per display where possible.
  - [ ] The one per session statement exists.
  - [ ] External keyboard input is not distinguished.
  - [ ] The shortcut is the same everywhere.
  - [ ] No content goes to an inactive display without action.
  - [ ] Projector shares show the marker.
  - [ ] The per platform coverage is stated.
- **Test plan:** a display fixture test per platform, a shortcut test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/vault-windows.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: nothing in apps/web distinguishes a second display or an external keyboard; there is no display or screen-size branch outside a math renderer's `displayMode` option (`apps/web/src/components/pages/editor/renderers/MathBlock.tsx:25`).
- **Arabic and RTL:** The statement is one Arabic sentence and the shortcut keys stay Latin.

### ENC-494 Two vault windows at once

- **Parent / sub-features:** parent ENC-490; children ENC-443
- **What it does:** Two windows on one vault are allowed, and a lock in one locks both, because the key is the same.
- **Rules and edge cases:**
  - 1. A second window on the same workspace uses the same unlock state, so opening it does not ask for the PIN again.
  - 2. A lock in either window locks both, and both show the lock screen.
  - 3. A background lock timer is shared, and the timer starts when the last window loses focus.
  - 4. A save in one window is visible in the other on the next refresh of that item, and the vault does not try to merge two open editors.
  - 5. If both windows edit the same item, the second save is treated as a conflict per the conflict rules, and the person sees both versions.
  - 6. A second window on a different workspace follows the switching rules, so the first may lock per the default (ENC-443).
  - 7. Closing one window does not lock the vault while another remains open, and the lock happens when the last one closes.
- **Data:** a shared unlock state with a window count.
- **API and events:** none.
- **UI:** The lock screen in each window.
- **Repo placement:** `apps/web/src/lib/vault/windows.ts` (new).
- **Dependencies:** ENC-443, ENC-230, ENC-050.
- **Acceptance:**
  - [ ] The second window shares the unlock.
  - [ ] A lock in one locks both.
  - [ ] The timer is shared and starts at the last blur.
  - [ ] Saves refresh in the other window.
  - [ ] Two edits become a conflict.
  - [ ] A different workspace follows the switching rules.
  - [ ] Closing one window does not lock.
- **Test plan:** a two window test per case, a conflict test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/vault-windows.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: there is no window registry and no cross-window channel for vault state. `BroadcastChannel` appears once in the tree, as an iframe allowlist string (`apps/web/src/ui/exercises/code-runner.ts:100`); the only cross-tab listeners are appearance (`apps/web/src/components/AppearanceApplier.tsx:57`) and hotkeys (`apps/web/src/lib/hotkey-store.ts:81`).
- **Arabic and RTL:** Both windows render in the same direction for the same person.

### ENC-495 Drag and drop with a locked vault

- **Parent / sub-features:** parent ENC-491
- **What it does:** A locked vault accepts no drop and offers no drag, and the refusal says why in one line.
- **Rules and edge cases:**
  - 1. A drop on a locked vault window is refused, and the person is told to unlock first.
  - 2. The dropped file is not stored anywhere by the vault, so nothing is left behind in a temporary location.
  - 3. A drag from a locked vault window cannot start, because there is no decrypted content to drag.
  - 4. A drop that arrives in the moment of locking is refused, and the check runs at the drop, not at the drag start.
  - 5. The refusal is one line with an unlock action, and it does not open the unlock screen automatically, so a person is not interrupted mid gesture.
  - 6. A drop on the vault's taskbar or dock icon follows the same rule, and the file is not queued.
  - 7. A test asserts that no file appears in the vault's temporary directory after a refused drop.
- **Data:** none new.
- **API and events:** none.
- **UI:** The one line refusal with the unlock action.
- **Repo placement:** `apps/web/src/lib/vault/drag.ts` (new).
- **Dependencies:** ENC-491, ENC-050, ENC-452.
- **Acceptance:**
  - [ ] A drop on a locked vault is refused.
  - [ ] Nothing is stored from a refused drop.
  - [ ] No drag starts from a locked vault.
  - [ ] The check runs at the drop.
  - [ ] The refusal is one line and does not auto open unlock.
  - [ ] The dock icon case follows the same rule.
  - [ ] The temporary directory test exists.
- **Test plan:** a refused drop test, a temporary directory assertion.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/vault-windows.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: there is no drag module and no locked-vault drop refusal.
- **Arabic and RTL:** The refusal line is one Arabic sentence with the action as a button.

### ENC-496 Printing from the vault

- **Parent / sub-features:** parent ENC-490
- **What it does:** Printing decrypts to a print job the vault does not control, and the person is told that once before the first print.
- **Rules and edge cases:**
  - 1. The first print in a vault shows a one time statement that the print job is outside the vault and may be stored by the print system.
  - 2. A print of an item above the team label requires a confirmation naming the label, because a print is a copy that cannot be revoked.
  - 3. The vault prints only the item body and never the comments, the history, or the share panel.
  - 4. A print to a network printer is treated as a share, and the share marker rule applies where the platform reports it.
  - 5. The vault never keeps a copy of the print output, and the temporary file used for the print is deleted per the temporary file rules (ENC-452).
  - 6. A print of a remote only item fetches the body first and then prints, with the progress shown.
  - 7. The print action is refused while the vault is locked, per the drop rule.
- **Data:** a per person first print acknowledgement.
- **API and events:** none.
- **UI:** The one time statement and the label confirmation.
- **Repo placement:** `apps/web/src/lib/vault/print.ts` (new).
- **Dependencies:** ENC-490, ENC-452, ENC-492.
- **Acceptance:**
  - [ ] The one time statement exists.
  - [ ] High labels need a confirmation naming the label.
  - [ ] Only the body is printed.
  - [ ] Network printers show the marker where reported.
  - [ ] No print output is kept and the temporary file is deleted.
  - [ ] Remote only items fetch with progress.
  - [ ] A locked vault refuses to print.
- **Test plan:** a print content test, a temporary file cleanup test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/vault-windows.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: printing exists for orders, not for vault content: `packages/core/src/vault/print.ts` exports `PrintablePage` (line 9) and `printOrder` (line 18). It has no vault branch and there is no first-print notice.
- **Arabic and RTL:** The statement is one Arabic sentence and the label name renders in the reader's language.

### ENC-497 A vault in a web browser window

- **Parent / sub-features:** parent ENC-490; children ENC-395
- **What it does:** The web client assumes other tabs and extensions can see the page, and it narrows what a page can keep.
- **Rules and edge cases:**
  - 1. The web client never writes vault content to persistent storage, and the keys stay in memory (ENC-395).
  - 2. A tab that is hidden for 15 minutes locks the vault, and the tab's title shows a locked state with no item title.
  - 3. The tab title never contains an item title, even while unlocked, because a title appears in the tab strip and in history.
  - 4. The browser's own session restore brings the page back locked, per the restore rule.
  - 5. A drag from the page follows the drag rules, and a drag into the page follows the drop rules.
  - 6. The page refuses to run in an iframe other than the embed route, per the framing rule (PRM-551).
  - 7. The limits say that a browser extension with page access can read what the page can read, and the vault cannot prevent it.
- **Data:** none new.
- **API and events:** none.
- **UI:** The tab title and the locked state.
- **Repo placement:** `apps/web/src/lib/vault/browser-tab.ts` (new).
- **Dependencies:** ENC-395, ENC-491, PRM-551.
- **Acceptance:**
  - [ ] No content in persistent storage.
  - [ ] The 15 minute hidden lock exists.
  - [ ] The tab title carries no item title.
  - [ ] A restored page comes back locked.
  - [ ] Drag rules apply both ways.
  - [ ] Framing is refused outside the embed route.
  - [ ] The extension limit is stated.
- **Test plan:** a storage scan test, a tab title test, a framing test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/vault-windows.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: a web vault client does exist: `apps/web/src/components/PrivateVaultStudio.tsx` and `apps/web/src/lib/private-vault-controller.ts`. What does not exist is a browser-window path: `apps/web/src/lib/vault/browser-tab.ts` is absent and `apps/web/src/lib/vault/` is not a directory.
- **Arabic and RTL:** The locked tab title is one Arabic word.

### ENC-498 Copying between the vault and another app

- **Parent / sub-features:** parent ENC-490; children ENC-493
- **What it does:** A copy leaves the vault as plaintext on the clipboard, and the vault says so and offers to clear it.
- **Rules and edge cases:**
  - 1. The first copy in a vault shows a one time statement that the clipboard is shared with other apps.
  - 2. The vault offers to clear the clipboard 60 seconds after a copy, and the setting is on by default.
  - 3. The clear happens only if the clipboard still holds what the vault put there, so it never wipes something the person copied since.
  - 4. A copy of an item above the team label requires a confirmation naming the label, per the print rule.
  - 5. The vault never copies content automatically, and no share or export action writes to the clipboard without the person's copy action.
  - 6. The clear runs even when the vault is locked, because it does not need the key.
  - 7. The statement and the setting are shown in the same place, so a person can turn the clear off after reading why it exists.
- **Data:** a clipboard clear setting and the copied value's hash for the comparison.
- **API and events:** none.
- **UI:** The one time statement and the setting.
- **Repo placement:** `apps/web/src/lib/vault/clipboard.ts` (new).
- **Dependencies:** ENC-490, ENC-496, ENC-050.
- **Acceptance:**
  - [ ] The one time statement exists.
  - [ ] The 60 second clear is on by default.
  - [ ] The clear only runs when the clipboard still matches.
  - [ ] High labels need a confirmation.
  - [ ] No automatic copy exists.
  - [ ] The clear works while locked.
  - [ ] The statement and setting are together.
- **Test plan:** a clipboard comparison test, a lock interaction test.
- **Sources:** our design.
- **Baseline:** `[ ]` a clipboard module does exist: `packages/core/src/private-vault/clipboard.ts` (`SecretClipboard` line 37, `CLIPBOARD_CLEAR_MS = 30_000` line 17, `ACCESS_LOG_KEY` line 19, `CopyResult` line 34). It covers copy out and a timed clear; there is no copy-in path and no cross-app bridge.
- **Arabic and RTL:** The statement is one Arabic sentence.

### ENC-499 What multi window use cannot promise

- **Parent / sub-features:** parent ENC-490
- **What it does:** The limits are stated, because a second window and a second screen are where assumptions about privacy break.
- **Rules and edge cases:**
  - 1. The vault cannot stop another app in split view from reading the screen, and it says so rather than claiming a private screen.
  - 2. The vault cannot stop a screenshot or a screen recording on a platform without the secure flag, and the limits name those platforms.
  - 3. The vault cannot stop a drag out from being stored by the drop target, which is outside the vault.
  - 4. The vault cannot clear a clipboard that another app has already read.
  - 5. The vault cannot stop a browser extension with page access, and it says so in the web client's limits.
  - 6. The vault cannot keep two windows of the same item in sync while both are being edited, so one save becomes a conflict.
  - 7. No multi window setting weakens encryption, and a conflict between convenience and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the settings help.
- **Repo placement:** `apps/web/src/components/vault/quick-hide.tsx` (new).
- **Dependencies:** ENC-490, ENC-491, ENC-498.
- **Acceptance:**
  - [ ] The split view limit is stated.
  - [ ] The screenshot limit is stated with the platforms.
  - [ ] The drag out limit is stated.
  - [ ] The clipboard read limit is stated.
  - [ ] The extension limit is stated.
  - [ ] The two window edit limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a settings render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no window registry, no display handling, and no multi-window limits text anywhere in the product.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
