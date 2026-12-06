# 27.45 Several workspaces on one device

**Baseline recheck, 2026-12-05, main 02520e002e:** 8 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

A person is often in more than one workspace, and the vault must keep them apart on one disk with one key store.

### ENC-440 One vault per workspace

- **Parent / sub-features:** children ENC-441 (keys), ENC-442 (search), ENC-443 (switching), ENC-449 (limits)
- **What it does:** Each workspace's vault has its own key, its own store, and its own unlock state, and nothing is shared between them.
- **Rules and edge cases:**
  - 1. Each workspace has its own vault key and its own device key record, so unlocking one does not unlock another.
  - 2. The local store is namespaced per workspace, and a path in one namespace cannot resolve into another.
  - 3. The decrypted cache is per workspace and is cleared when that workspace's vault locks, not when another one locks.
  - 4. A person can have at most 10 workspace vaults on one device, and the 11th requires removing one first.
  - 5. The workspace list shows each vault's lock state, so a person knows which are open.
  - 6. Signing out of one workspace's vault does not sign out the others (ENC-390 applies per workspace).
  - 7. The vault never reuses a key across workspaces, even when the same person creates both, and a test asserts distinct keys.
- **Data:** a per workspace namespace id and a vault key record.
- **API and events:** none.
- **UI:** The workspace list with lock states.
- **Repo placement:** `packages/core/src/vault/workspace-vaults.ts` (new).
- **Dependencies:** ENC-020, ENC-390, ENC-441.
- **Acceptance:**
  - [ ] Keys are per workspace.
  - [ ] Stores are namespaced and cannot cross.
  - [ ] The cache is per workspace.
  - [ ] The 10 vault cap is enforced.
  - [ ] Lock states are shown per vault.
  - [ ] Sign out is per workspace.
  - [ ] The distinct keys test exists.
- **Test plan:** a two workspace fixture asserting distinct keys and no cross path, a cap test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/workspaces-on-device.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no multi workspace vault support exists: `packages/core/src/vault/workspace-vaults.ts` is absent. Workspaces exist as a product concept (`workspaces` in `packages/db/src/schema.ts`) with no vault per workspace.
- **Arabic and RTL:** Workspace names are shown as stored and each keeps its own direction.

### ENC-441 One key store, several vaults

- **Parent / sub-features:** parent ENC-440
- **What it does:** The platform's key store holds one wrapped key per workspace, and a single platform authentication can serve several without merging them.
- **Rules and edge cases:**
  - 1. Each wrapped vault key is a separate entry in the platform store, named with the workspace id, so removing one leaves the others.
  - 2. One platform authentication can unwrap several keys in one gesture, and the vault asks once per unlock action rather than once per workspace.
  - 3. Unwrapping several keys still yields separate keys, and the vault never derives one from another.
  - 4. Removing a workspace's entry is a removal of that vault on that device (ENC-394), not of the others.
  - 5. A platform store that is cleared by the operating system loses every workspace's wrapped key at once, and the app says so at the next start per workspace.
  - 6. The entry names are not readable as content, only as ids, so a store dump reveals no workspace names.
  - 7. A test asserts that removing one entry leaves the others usable.
- **Data:** platform store entries keyed by workspace id.
- **API and events:** none.
- **UI:** The per workspace state after a store clear.
- **Repo placement:** `packages/core/src/vault/key-store.ts` (new).
- **Dependencies:** ENC-440, ENC-394, ENC-110.
- **Acceptance:**
  - [ ] One entry per workspace, named by id.
  - [ ] One authentication can unwrap several.
  - [ ] Keys stay separate.
  - [ ] Removing one entry affects one vault.
  - [ ] A store clear is reported per workspace.
  - [ ] Entry names carry no workspace names.
  - [ ] The removal test exists.
- **Test plan:** a store fixture test with three workspaces, a clear simulation test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/workspaces-on-device.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no key store per vault. `packages/core/src/private-vault/key-ring.ts` wraps one vault key in a passphrase and a recovery slot.
- **Arabic and RTL:** The per workspace state text is Arabic with the workspace name as a proper noun.

### ENC-442 Search across workspaces

- **Parent / sub-features:** parent ENC-440; children ENC-250
- **What it does:** Search runs per workspace by default, and a cross workspace search shows which workspace each result came from and never merges locked vaults.
- **Rules and edge cases:**
  - 1. The default search is scoped to the current workspace.
  - 2. A cross workspace search is a separate action, and it only searches vaults that are unlocked in this session.
  - 3. A locked vault's items are never returned, and the result page says how many workspaces were not searched.
  - 4. Each result row shows its workspace name, because two items can have the same title.
  - 5. The cross workspace search is off by default and is a per person setting.
  - 6. The search never returns a count of matches in a locked workspace, because that would leak structure.
  - 7. A result opened from the cross workspace search switches to that workspace, and the switch runs the normal per workspace checks.
- **Data:** a per person setting for cross workspace search.
- **API and events:** a scope parameter on the search endpoint.
- **UI:** The scope control and the workspace name in result rows.
- **Repo placement:** `packages/core/src/vault/search-scope.ts` (new).
- **Dependencies:** ENC-250, ENC-440, ENC-364.
- **Acceptance:**
  - [ ] The default scope is the current workspace.
  - [ ] Cross workspace search covers unlocked vaults only.
  - [ ] Unsearched workspace count is shown.
  - [ ] Result rows name the workspace.
  - [ ] The setting is off by default.
  - [ ] No counts from locked vaults.
  - [ ] Opening a result switches with the normal checks.
- **Test plan:** a search scope test with one locked and one unlocked vault, a leak test for counts.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/workspaces-on-device.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no vault search exists, so there is no scope to search across.
- **Arabic and RTL:** Result rows put the workspace name after the title and keep each name's direction.

### ENC-443 Switching between vaults

- **Parent / sub-features:** parent ENC-440; children ENC-393
- **What it does:** Moving from one workspace's vault to another locks the first by default, and the person can choose otherwise once.
- **Rules and edge cases:**
  - 1. The default is to lock the first vault when the second unlocks, so one gesture never leaves two open.
  - 2. A person can choose to keep several open for a session, and the setting reverts at the next start.
  - 3. A switch that keeps both open shows both lock states in the workspace list, so it is not a hidden state.
  - 4. The background lock timer applies per vault and starts when that vault's workspace leaves the foreground.
  - 5. A switch never carries the clipboard, a selected item, or a search term across, so a paste cannot cross by accident.
  - 6. A switch that fails to unlock the second vault leaves the first open and says why.
  - 7. The debug log records the switch as two workspace ids and no content.
- **Data:** a session setting for keeping several open and a per vault lock timer.
- **API and events:** none.
- **UI:** The workspace list with lock states and the session setting.
- **Repo placement:** `packages/core/src/vault/workspace-vaults.ts` (new).
- **Dependencies:** ENC-440, ENC-393, ENC-050.
- **Acceptance:**
  - [ ] The default locks the first vault.
  - [ ] Keeping several open is a session setting.
  - [ ] Both states are visible.
  - [ ] Lock timers are per vault.
  - [ ] No clipboard, selection, or search term crosses.
  - [ ] A failed switch leaves the first open with a reason.
  - [ ] The log records ids only.
- **Test plan:** a switch test per default and setting, a clipboard isolation test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/workspaces-on-device.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no switching between vaults.
- **Arabic and RTL:** The lock state labels are short Arabic words.

### ENC-444 Storage and eviction across vaults

- **Parent / sub-features:** parent ENC-440; children ENC-410
- **What it does:** The free space floor is shared, and each vault's share of the disk is visible so one workspace cannot fill the device.
- **Rules and edge cases:**
  - 1. The floor is checked against the device's free space for whichever vault is writing, so all vaults see the same reality.
  - 2. The usage view shows per workspace sizes and the device total, and it never shows another workspace's titles.
  - 3. A per workspace size cap can be set by that workspace's owner, and reaching it trims history before refusing a save (ENC-387).
  - 4. Making room in one vault never deletes another vault's data, even when the other vault is the larger one.
  - 5. Eviction from the decrypted cache is per vault, so a lock in one vault frees its cache only.
  - 6. A device short of room for a new workspace shows the needed size before the first unlock, with the option to reduce another vault.
  - 7. The device total shown matches the platform's report within 5 percent, and a larger gap is logged as a defect.
- **Data:** per workspace sizes and a device total.
- **API and events:** none.
- **UI:** The usage view with per workspace rows.
- **Repo placement:** `packages/core/src/vault/storage-view.ts` (new).
- **Dependencies:** ENC-410, ENC-387, ENC-440.
- **Acceptance:**
  - [ ] The floor is shared.
  - [ ] Usage is per workspace with a device total.
  - [ ] The per workspace cap trims before refusing.
  - [ ] No cross vault deletion.
  - [ ] Cache eviction is per vault.
  - [ ] The needed size shows before a first unlock.
  - [ ] The 5 percent rule is enforced.
- **Test plan:** a two workspace storage fixture test, a cap test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/workspaces-on-device.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no storage view and no eviction across vaults.
- **Arabic and RTL:** Sizes use Arabic digits and workspace names keep their own direction.

### ENC-445 Removing one workspace from a device

- **Parent / sub-features:** parent ENC-440; children ENC-394
- **What it does:** Removing one workspace's vault deletes only its keys and its store, and the others keep working.
- **Rules and edge cases:**
  - 1. The removal deletes that workspace's vault key, store, cache, and queue, and nothing else.
  - 2. Unsent writes in that workspace are warned about with the recovery view (ENC-396), and the removal waits for the choice.
  - 3. The other vaults' lock states are unchanged by the removal.
  - 4. The platform store entry for that workspace is removed, and the entry names of the others are untouched.
  - 5. A removal on the device is local; removing the device from the workspace is a separate action (ENC-394), and the two are distinguished in one sentence each.
  - 6. A person who removes a workspace they still belong to can add it back, which starts a new ceremony for that workspace only.
  - 7. The removal record is local and names the workspace id, with no content.
- **Data:** a local removal record per workspace.
- **API and events:** none.
- **UI:** The removal action with the queue warning and the two sentence distinction.
- **Repo placement:** `packages/core/src/vault/workspace-vaults.ts` (new).
- **Dependencies:** ENC-394, ENC-396, ENC-441.
- **Acceptance:**
  - [ ] Only that workspace's data is deleted.
  - [ ] Unsent writes are warned about first.
  - [ ] Other lock states are unchanged.
  - [ ] Only that store entry is removed.
  - [ ] The two removals are distinguished in one sentence each.
  - [ ] Adding back starts a new ceremony for that workspace.
  - [ ] The record carries the id only.
- **Test plan:** a three workspace removal test, a queue warning test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/workspaces-on-device.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no path removes one workspace from a device.
- **Arabic and RTL:** The two sentences are Arabic and name the action rather than the mechanism.

### ENC-446 A workspace the person has lost access to

- **Parent / sub-features:** parent ENC-440; children ENC-377
- **What it does:** When a person is removed from a workspace, its vault is removed from the device too, and the person is told once.
- **Rules and edge cases:**
  - 1. The next check after removal deletes that workspace's store, key, cache, and queue on every device of that person.
  - 2. The person sees one notice that they no longer have access, with the workspace name and no reason unless the owner gave one.
  - 3. Unsent writes in that workspace are dropped, because the person cannot send them, and the notice says how many were dropped.
  - 4. The other workspaces on the device are untouched, and their lock states do not change.
  - 5. A person who is re-added later starts a new ceremony for that workspace and gets no history from before, unless the owner shared it again.
  - 6. The workspace disappears from the workspace list at the next start rather than immediately, so a person does not lose context mid action.
  - 7. The removal is recorded locally with the workspace id and the date, with no content.
- **Data:** a local removal record and a dropped queue count.
- **API and events:** a notice on the next check.
- **UI:** The one notice with the dropped count.
- **Repo placement:** `packages/core/src/vault/workspace-vaults.ts` (new).
- **Dependencies:** ENC-377, ENC-440, ENC-372.
- **Acceptance:**
  - [ ] Removal deletes the four things on every device.
  - [ ] One notice with the workspace name.
  - [ ] The dropped count is stated.
  - [ ] Other workspaces are untouched.
  - [ ] Re-adding starts fresh.
  - [ ] The list updates at the next start.
  - [ ] The record has no content.
- **Test plan:** a removal fixture test with a queue, a re-add test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/workspaces-on-device.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no state for a workspace the person has lost access to.
- **Arabic and RTL:** The notice gives the dropped count in Arabic digits with the plural form.

### ENC-447 Vaults and the app switcher

- **Parent / sub-features:** parent ENC-440; children ENC-100
- **What it does:** The app switcher preview never shows content from any vault, and this holds with several workspaces open.
- **Rules and edge cases:**
  - 1. Every vault screen is covered by the platform's privacy overlay or a blank cover, whichever the platform supports.
  - 2. The cover is applied per vault screen, so a switch between two open vaults does not briefly show the other one.
  - 3. The cover appears before the content is drawn on resume, not after, so there is no frame of content.
  - 4. The cover is the same for every vault, so the preview reveals neither the workspace nor the item.
  - 5. A person cannot turn the cover off, and the settings page says it is always on where the platform allows.
  - 6. A platform that cannot cover its switcher is named in the limits, and the vault says so on that platform.
  - 7. A test captures the switcher state after backgrounding and asserts no content frame.
- **Data:** none new.
- **API and events:** none.
- **UI:** The cover per vault screen.
- **Repo placement:** `packages/core/src/vault/privacy-cover.ts` (new).
- **Dependencies:** ENC-100, ENC-440, ENC-429.
- **Acceptance:**
  - [ ] Every vault screen is covered.
  - [ ] The cover is per screen.
  - [ ] The cover precedes content on resume.
  - [ ] One cover for all vaults.
  - [ ] It cannot be turned off.
  - [ ] Platforms without cover are named.
  - [ ] The capture test exists.
- **Test plan:** a background and resume capture test per platform, a copy review of the limits line.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/workspaces-on-device.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no privacy cover exists: `packages/core/src/vault/privacy-cover.ts` is absent.
- **Arabic and RTL:** The cover carries no text, so it is direction neutral.

### ENC-448 A person in two workspaces with the same item title

- **Parent / sub-features:** parent ENC-440
- **What it does:** Two items with the same title in two vaults stay separate, and the product never links them or merges their history.
- **Rules and edge cases:**
  - 1. Item ids are per workspace, so an id from one vault is meaningless in another and is refused if used.
  - 2. A copy of an item from one workspace to another is a new item with a new id and a new key, and the copy records where it came from in its own history.
  - 3. Version history never crosses a copy, and the copied item starts with one version.
  - 4. A search result or a link from a notification always resolves inside its own workspace.
  - 5. A comment or a mention never resolves across workspaces, and a person mentioned in one workspace is mentioned only there.
  - 6. The copy action is offered only where the person can read the source and write the destination, and it respects both labels (PRM-453).
  - 7. The copy never moves the original and never removes it from the source.
- **Data:** a copied from field on the new item's history.
- **API and events:** a copy endpoint that takes a source and destination workspace.
- **UI:** The copy action with the destination picker.
- **Repo placement:** `packages/core/src/vault/copy-across.ts` (new).
- **Dependencies:** ENC-440, ENC-380, PRM-453.
- **Acceptance:**
  - [ ] Ids are refused across workspaces.
  - [ ] A copy is a new item with a new key.
  - [ ] History does not cross the copy.
  - [ ] Links and notifications resolve in their own workspace.
  - [ ] Mentions never cross.
  - [ ] The copy needs both permissions and respects both labels.
  - [ ] The original stays put.
- **Test plan:** a copy test across two vaults, a cross id refusal test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no copy across vaults.
- **Arabic and RTL:** The destination picker lists workspace names as stored, each keeping its direction.

### ENC-449 What several vaults on one device cannot promise

- **Parent / sub-features:** parent ENC-440
- **What it does:** The limits are stated, because one device with several vaults is where assumptions about isolation get tested.
- **Rules and edge cases:**
  - 1. One device key protects each vault's wrapped key, so a compromised device with the unlock route reaches every vault on it, one unlock at a time.
  - 2. The product cannot stop a person from keeping several vaults open at once if they choose to, and it only makes the default safer.
  - 3. The product cannot stop the operating system from clearing the key store, which loses every vault's wrapped key at once.
  - 4. The product cannot guarantee isolation from a device level attacker who can read process memory, which is the memory limit (ENC-300).
  - 5. A workspace owner cannot see or control which other workspaces a person has on their device.
  - 6. Removing one workspace from a device does not remove the person from the workspace on the server.
  - 7. No setting weakens any vault's encryption, and a conflict between convenience and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the workspace list help.
- **Repo placement:** `packages/core/src/vault/workspace-vaults.ts` (new).
- **Dependencies:** ENC-440, ENC-441, ENC-300.
- **Acceptance:**
  - [ ] The one device key limit is stated.
  - [ ] The several open limit is stated.
  - [ ] The key store clear limit is stated.
  - [ ] The memory limit is referenced.
  - [ ] Owners cannot see other workspaces.
  - [ ] Local removal is not server removal.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a workspace list render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no multi-vault support, so none is qualified.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
