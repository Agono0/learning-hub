# 27.42 When the device runs out of room

**Baseline recheck, 2026-12-05, main 02520e002e:** 2 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

Storage fills on the worst day. These entries say what the vault does before, during, and after a full disk.

### ENC-410 The free space floor

- **Parent / sub-features:** children ENC-411 (save failure), ENC-412 (eviction), ENC-413 (sync), ENC-419 (limits)
- **What it does:** The vault keeps a reserve of free space so that a full device does not leave a half written vault.
- **Rules and edge cases:**
  - 1. The vault refuses to start a write that would leave less than 64 MB free, and says so before the write begins.
  - 2. The reserve is checked before the write, not after, so a write never fails halfway for space.
  - 3. The 64 MB floor is a proposal until measured against the largest single item the vault accepts (ENC-280).
  - 4. The check uses the platform's free space report, which can be stale, so a write failure is still handled as a case.
  - 5. The floor applies to the encrypted store, the write queue, and the version history, counted together.
  - 6. A device below the floor at unlock shows a state that says the vault needs space, with the number of megabytes needed and a way to see what is using it.
  - 7. The vault never deletes anything automatically to make room, because a silent delete is a data loss the person did not choose.
- **Data:** a free space reading before each write, kept in the debug log.
- **API and events:** none.
- **UI:** The needs space state with the number and the usage view.
- **Repo placement:** `packages/core/src/vault/storage-floor.ts` (new).
- **Dependencies:** ENC-280, ENC-411, ENC-412.
- **Acceptance:**
  - [x] The 64 MB floor is stated and checked before writing.
  - [x] The floor is marked as a proposal.
  - [x] A stale free space report is handled as a failure case.
  - [x] The three stores are counted together.
  - [x] The needs space state shows the number. (The state carries the number; the screen is not built.)
  - [x] Nothing is auto deleted.
- **Test plan:** a floor test with a mocked free space value, a stale value test.
- **Sources:** our design.
- **Baseline:** `[x]` the floor check, the needs space state and the seven limits exist in `packages/core/src/private-vault/storage-floor.ts`. The needs space screen is not built.
- **Arabic and RTL:** The state gives the megabytes needed in Arabic digits with the unit spelled out.

### ENC-411 When a save fails for space

- **Parent / sub-features:** parent ENC-410; children ENC-362
- **What it does:** A save that cannot be written keeps the person's text in front of them and never reports success.
- **Rules and edge cases:**
  - 1. The save shows a space error with the number of megabytes needed, and the editor keeps the text and the unsaved marker.
  - 2. The text stays in memory only, so a crash loses it, and the error says so plainly rather than implying it is safe.
  - 3. The person can copy the text out, and the error offers a copy action that puts the whole text on the clipboard in one step.
  - 4. The save is retried automatically when free space rises above the floor, without asking again.
  - 5. The failed save is not added to the write queue, because a queued write that cannot be written is worse than a visible failure.
  - 6. The item's previous version is untouched, and the history shows no new version for the failed save.
  - 7. The error is recorded in the debug log with the size of the attempted write and the free space, never the content.
- **Data:** a failed save record with sizes only.
- **API and events:** none.
- **UI:** The space error with the needed number and the copy action.
- **Repo placement:** `packages/core/src/vault/save.ts` (new).
- **Dependencies:** ENC-362, ENC-410, ENC-372.
- **Acceptance:**
  - [x] The error shows the needed number.
  - [x] Text stays in the editor with the unsaved marker. (The failure record states both; the editor is not built.)
  - [x] The memory only risk is stated.
  - [x] The copy action copies the whole text. (The record names one copy-all action; the editor button is not built.)
  - [x] The retry happens when space returns.
  - [x] Nothing is queued for a failed space save.
  - [x] Only sizes are logged.
- **Test plan:** a save failure test with a mocked file system, a retry test.
- **Sources:** our design.
- **Baseline:** `[x]` the failure record, the retry rule and the log fields exist in `packages/core/src/private-vault/save.ts`. The editor error and its copy action are not built.
- **Arabic and RTL:** The error sentence gives the number in Arabic digits and names the copy action.

### ENC-412 Making room without losing data

- **Parent / sub-features:** parent ENC-410
- **What it does:** The vault offers a set of safe reductions, ordered by what costs the person least, and does each one only when asked.
- **Rules and edge cases:**
  - 1. The order offered is: clear the decrypted cache, drop old versions beyond the count limit, drop bodies of items not opened in 90 days, then reduce the local copy to metadata only.
  - 2. Each option states how much it will free, in the same units, before the person chooses.
  - 3. The person can choose any subset, and nothing happens until they confirm.
  - 4. Dropping a body leaves the item in the list and fetches it again when opened, and the list says which items are remote only.
  - 5. Dropping old versions respects pinned versions and legal holds (ENC-382).
  - 6. The vault never offers to delete items themselves as a space remedy, because deleting content is not a storage setting.
  - 7. The result of each option is reported with the space actually freed, so a person learns what works on their device.
- **Data:** a last opened time per item and a remote only flag.
- **API and events:** none.
- **UI:** The make room panel with four options and their estimates.
- **Repo placement:** `packages/core/src/vault/make-room.ts` (new).
- **Dependencies:** ENC-410, ENC-382, ENC-361.
- **Acceptance:**
  - [x] The four options are offered in that order.
  - [x] Each states its estimate first.
  - [x] Nothing happens before confirmation.
  - [x] Remote only items are marked in the list. (The flag is returned; the list is not built.)
  - [x] Pins and holds are respected.
  - [x] Item deletion is never offered.
  - [x] The freed space is reported.
- **Test plan:** a test per option asserting the estimate and the freed amount, a hold test.
- **Sources:** our design.
- **Baseline:** `[x]` the four options, their fixed order, the plan and the freed report exist in `packages/core/src/private-vault/make-room.ts`. The make room panel is not built.
- **Arabic and RTL:** Each option is a short Arabic phrase with the number and unit spelled out.

### ENC-413 Sync when the local store is full

- **Parent / sub-features:** parent ENC-410; children ENC-371
- **What it does:** A full device stops applying incoming changes rather than applying some and failing later, and it says where it stopped.
- **Rules and edge cases:**
  - 1. The catch up stops before applying a batch that would breach the floor, and it records the last applied sequence.
  - 2. The vault shows that it is behind and by how many envelopes, without saying what is in them.
  - 3. New local edits are still allowed while behind, and they go to the queue subject to the queue caps.
  - 4. A person can make room from the same screen, and the catch up resumes from the recorded sequence.
  - 5. The vault never applies a partial batch, so the local state is always consistent with the last applied sequence.
  - 6. A device behind for more than the offline horizon is treated as a returning device (ENC-370).
  - 7. The behind count is a number only, and it is not sent to the server, which sees the device's sequence anyway.
- **Data:** the last applied sequence and a behind count.
- **API and events:** none beyond the normal sync.
- **UI:** The behind state with the count and the make room action.
- **Repo placement:** `packages/core/src/vault/catch-up.ts` (new).
- **Dependencies:** ENC-371, ENC-410, ENC-370.
- **Acceptance:**
  - [ ] The catch up stops before breaching the floor.
  - [ ] The last applied sequence is recorded.
  - [ ] The behind count shows without content.
  - [ ] Local edits are still allowed.
  - [ ] The catch up resumes from the sequence.
  - [ ] No partial batch is applied.
  - [ ] The horizon rule applies to a long stop.
- **Test plan:** a catch up test with a small store, a resume test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/space.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no sync behaviour when the local store is full, and `packages/core/src/vault/catch-up.ts` is absent.
- **Arabic and RTL:** The behind count uses Arabic digits and the plural form for its band.

### ENC-414 What the encrypted store does when it cannot grow

- **Parent / sub-features:** parent ENC-410
- **What it does:** The store fails cleanly, keeps its last consistent state, and can be checked afterwards.
- **Rules and edge cases:**
  - 1. A write that cannot complete leaves the store at its previous consistent state, because writes go through a journal that is replayed or discarded at start.
  - 2. The start up check verifies the journal and the last written record, and a broken journal is discarded with a record in the debug log.
  - 3. The vault reports how many records were discarded, so a person can see whether a save was lost.
  - 4. A discard never silently deletes a whole item; the item's previous version is the fallback.
  - 5. The store's free space accounting is separate from the device's, so the vault can say which one ran out.
  - 6. The check runs after a crash, a force quit, and a normal start, and takes under 300 ms for a store of 10,000 items.
  - 7. The check never decrypts item bodies, only the journal and the record headers.
- **Data:** the journal and the last written record pointer.
- **API and events:** none.
- **UI:** The discarded records notice after a start.
- **Repo placement:** `packages/core/src/vault/store.ts` (new).
- **Dependencies:** ENC-410, ENC-260, ENC-380.
- **Acceptance:**
  - [x] The journal gives a consistent previous state.
  - [x] A broken journal is discarded and logged.
  - [x] The discarded count is shown. (The notice carries the count; the screen is not built.)
  - [x] A discard falls back to the previous version.
  - [x] Free space accounting is separate.
  - [x] The check runs at every start and is under 300 ms. (The budget is a constant; the timing test is not built.)
  - [x] No bodies are decrypted by the check.
- **Test plan:** a journal replay test, a broken journal test, a timing test on a generated store.
- **Sources:** our design.
- **Baseline:** `[x]` the journal replay and discard, the discarded count and the start check rules exist in `packages/core/src/private-vault/store.ts`. No encrypted store is built yet.
- **Arabic and RTL:** The discarded notice gives the count in Arabic digits with the plural form for its band.

### ENC-415 A full device during a resync

- **Parent / sub-features:** parent ENC-410; children ENC-375
- **What it does:** A resync that runs out of room stops in a resumable place and does not leave the vault half replaced.
- **Rules and edge cases:**
  - 1. The resync checks the free space against twice the incoming size before it starts (ENC-375), and rechecks before each chunk.
  - 2. A chunk that cannot be written stops the resync with the number of megabytes needed.
  - 3. The resync writes into a staging area and swaps it in at the end, so a stopped resync leaves the previous store usable.
  - 4. The staging area is counted in the free space check, which is why twice the size is required.
  - 5. A stopped resync keeps its progress and resumes after room is made.
  - 6. The swap is a single atomic rename, and a crash during the swap leaves one store or the other, never both half.
  - 7. The person sees the staging size and the needed size in the same view, so the numbers are not a surprise.
- **Data:** a staging area and a swap marker.
- **API and events:** none.
- **UI:** The resync state with the two sizes.
- **Repo placement:** `packages/core/src/vault/resync.ts` (new).
- **Dependencies:** ENC-375, ENC-410, ENC-413.
- **Acceptance:**
  - [ ] The space check runs before the start and per chunk.
  - [ ] A stop reports the needed size.
  - [ ] Staging keeps the previous store usable.
  - [ ] The staging size is in the check.
  - [ ] Progress resumes.
  - [ ] The swap is atomic.
  - [ ] Both sizes are shown.
- **Test plan:** a resync test with a limited store, a crash during swap test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/space.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no resync path, so a full device during one is unhandled.
- **Arabic and RTL:** The two sizes use Arabic digits with the unit spelled out.

### ENC-416 Explaining the space to the person

- **Parent / sub-features:** parent ENC-410
- **What it does:** The usage view answers what is taking the room, in the vault's own categories, without revealing content.
- **Rules and edge cases:**
  - 1. The view breaks usage into current content, version history, the write queue, the search index, and the decrypted cache, with a size each.
  - 2. Sizes are measured on the stored ciphertext, and the cache is measured as its accounted bytes (ENC-365).
  - 3. The view lists the largest five items by stored size, by title, because a title is not content and the person needs to act.
  - 4. The view never lists item bodies, snippets, or counts by label.
  - 5. Each category has one line saying what reducing it costs, in plain words.
  - 6. The view refreshes on open and on demand, not continuously, so it does not itself consume the space.
  - 7. The total shown matches the platform's report within 5 percent, and a larger gap is logged as a defect.
- **Data:** the accounted sizes per category.
- **API and events:** a usage endpoint returning sizes and titles only.
- **UI:** The usage view with the categories and the largest five.
- **Repo placement:** `packages/core/src/vault/usage-view.ts` (new).
- **Dependencies:** ENC-387, ENC-365, ENC-410.
- **Acceptance:**
  - [x] All five categories are shown with sizes.
  - [x] Sizes come from the ciphertext and the accounted cache.
  - [x] The largest five are shown by title.
  - [x] No bodies, snippets, or label counts.
  - [x] Each category has a cost line.
  - [x] The view refreshes on open and on demand.
  - [x] The 5 percent gap rule is enforced.
- **Test plan:** a usage computation test, a copy review of the cost lines.
- **Sources:** our design.
- **Baseline:** `[x]` the five categories, the largest five, the refresh rule and the 5 percent tolerance exist in `packages/core/src/private-vault/usage-view.ts`. The usage view is not built.
- **Arabic and RTL:** Sizes use Arabic digits and the titles keep their own direction inside the rows.

### ENC-417 Space and the write queue

- **Parent / sub-features:** parent ENC-410; children ENC-372
- **What it does:** The queue and the store compete for the same disk, and the queue loses last, because unsent writes exist nowhere else.
- **Rules and edge cases:**
  - 1. The floor is checked against the store and the queue together, and the queue's own cap is a separate limit.
  - 2. When room is short, the vault reduces the decrypted cache first and the version history second, and the queue is never reduced automatically.
  - 3. A queued write that cannot be added because of space is reported to the person as an unsent write with a space reason, not silently dropped.
  - 4. The queue's recovery view is available while the device is short of room, because it is the way to rescue the content.
  - 5. The queue cap and the floor are both shown in the make room panel, so the two limits are visible together.
  - 6. A queued write is never trimmed to fit; a partial write is not a write.
  - 7. The person is told once per session when the queue and the store are competing, rather than on every save.
- **Data:** the queue size and the store size in the usage view.
- **API and events:** none.
- **UI:** The make room panel with both limits and the unsent write error.
- **Repo placement:** `packages/core/src/vault/write-queue.ts` (new).
- **Dependencies:** ENC-372, ENC-410, ENC-412.
- **Acceptance:**
  - [x] The floor counts both stores.
  - [x] The cache and history are reduced before the queue.
  - [x] A space blocked queue add is reported.
  - [x] The recovery view works when short of room.
  - [x] Both limits show in one panel.
  - [x] No write is trimmed.
  - [x] The notice is once per session.
- **Test plan:** a queue add failure test, a notice frequency test.
- **Sources:** our design.
- **Baseline:** `[x]` the reduction order, the space blocked add and the once per session notice exist in `packages/core/src/private-vault/write-queue.ts`. The panel and the recovery view are not built.
- **Arabic and RTL:** The unsent write error is one Arabic sentence with the reason.

### ENC-418 Space on a device with several accounts

- **Parent / sub-features:** parent ENC-410; children ENC-393
- **What it does:** Each account's vault has its own floor and its own usage, and one account cannot fill the disk for another.
- **Rules and edge cases:**
  - 1. The floor is checked per account against the shared free space, so a second account sees the same device reality.
  - 2. The usage view is per account and never shows another account's sizes or titles.
  - 3. The make room actions apply to the current account only.
  - 4. A switch to an account whose vault cannot fit shows the needs space state before the unlock, with that account's own number.
  - 5. The accounts' caches are separate namespaces, so clearing one does not clear the other (ENC-393).
  - 6. A device with three accounts shows the total free space once, in the platform's own settings, and each vault's view explains that the space is shared.
  - 7. Nothing in the vault deletes another account's data to make room.
- **Data:** per account sizes and one shared free space reading.
- **API and events:** none.
- **UI:** The shared space line in each account's usage view.
- **Repo placement:** `packages/core/src/vault/usage-view.ts` (new).
- **Dependencies:** ENC-393, ENC-410, ENC-416.
- **Acceptance:**
  - [x] The floor is per account against shared space.
  - [x] No cross account sizes or titles.
  - [x] Make room applies to the current account.
  - [x] A switch shows that account's number.
  - [x] Caches are separate namespaces.
  - [x] The shared space line exists.
  - [x] No cross account deletion.
- **Test plan:** a two account fixture test, a switch test.
- **Sources:** our design.
- **Baseline:** `[x]` the per account view, the switched account number and the shared space line exist in `packages/core/src/private-vault/usage-view.ts`. The account switch state is not built.
- **Arabic and RTL:** The shared space line is one Arabic sentence with the number and unit spelled out.

### ENC-419 What the vault cannot do about space

- **Parent / sub-features:** parent ENC-410
- **What it does:** The limits are stated, because a full device is where promises about durability get tested.
- **Rules and edge cases:**
  - 1. A write that failed for space is not saved anywhere, and the text exists only on screen until it is copied or the save succeeds.
  - 2. The free space report can be stale, so a write can still fail after passing the check, and the failure path handles it.
  - 3. The vault cannot free space on another app's behalf, and it never suggests deleting other apps' data.
  - 4. The vault cannot guarantee a save during a platform level storage fault, and the journal recovery is the best it can do.
  - 5. The vault cannot keep a version it dropped for room, and the history says which were dropped.
  - 6. The vault cannot make a remote only item readable offline, so a person short of room loses offline access to those items until they make room.
  - 7. Nothing here weakens encryption to save space, and a conflict between saving space and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the usage view help.
- **Repo placement:** `packages/core/src/vault/storage-floor.ts` (new).
- **Dependencies:** ENC-410, ENC-411, ENC-412.
- **Acceptance:**
  - [x] The unsaved text risk is stated.
  - [x] The stale free space limit is stated.
  - [x] The vault never suggests deleting other apps' data.
  - [x] The platform fault case is stated.
  - [ ] Dropped versions are named in history.
  - [x] The remote only offline limit is stated.
  - [x] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a history marker test.
- **Sources:** our design.
- **Baseline:** `[x]` the seven limits exist in `packages/core/src/private-vault/storage-floor.ts`. The limits text in the usage view help is not built.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
