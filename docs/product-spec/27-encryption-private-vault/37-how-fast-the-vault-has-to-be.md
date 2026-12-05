# 27.37 How fast the vault has to be

**Status:** reachable - `apps/web/src/components/PrivateVaultStudio.tsx` exists and the import graph reaches it; `packages/core/tests/sync-crypto.test.ts` imports it; not driven in a browser.

A private vault is judged on speed as much as on secrecy, because a slow vault gets turned off. These entries set budgets, how they are measured, and what happens when one is missed.

### ENC-360 Budgets are stated per action, not per vault

- **Parent / sub-features:** children ENC-361 (open), ENC-362 (save), ENC-363 (sync), ENC-364 (search), ENC-365 (memory)
- **What it does:** Each vault action has a latency budget at the 95th percentile on a named reference device, and the budgets are published rather than left to feel.
- **Rules and edge cases:**
  - 1. The reference device is a four core phone from three years before the release, with 4 GB of memory, stated by model in the test notes.
  - 2. Budgets are at the 95th percentile of a fixed script of 200 runs, never an average.
  - 3. Unlock after a warm start has a budget of 600 ms with a six digit PIN and the default key derivation settings.
  - 4. Unlock after a cold start has a budget of 1,800 ms, which includes reading the device key from the platform store.
  - 5. The budget covers the time from the tap to the first decrypted pixel, not the network.
  - 6. A budget is a ceiling for the default settings; a person who chooses a higher key derivation cost gets a warning that unlock will be slower, with the expected number.
  - 7. The numbers are marked as proposals until measured on the reference device, and the measurement is a release gate.
- **Data:** a budgets table in the repo with the action, percentile, reference device, and number.
- **API and events:** none.
- **UI:** The settings warning names the expected unlock time for a higher cost setting.
- **Repo placement:** `packages/core/src/vault/budgets.ts` (new), `docs/product-spec/27-encryption-private-vault/budgets.md` (new).
- **Dependencies:** ENC-050, ENC-020, ENC-361.
- **Acceptance:**
  - [ ] The reference device is named by model.
  - [ ] The percentile is the 95th.
  - [ ] Both unlock budgets are stated.
  - [ ] The measured span is tap to first pixel.
  - [ ] A higher cost setting warns with a number.
  - [ ] The numbers are marked as proposals.
- **Test plan:** a benchmark script that writes the percentile to a file the release job reads.
- **Sources:** our design.
- **Baseline:** `[~]` the two KDF costs are fixed (`packages/core/src/sync-crypto.ts:19` at 210,000 iterations, `packages/core/src/focus-lock/pin.ts:32` at 600,000) and no timing budget exists: `packages/core/src/vault/budgets.ts` is absent and nothing in `packages/core/src/vault` measures how long an action takes.
- **Arabic and RTL:** The warning gives the time in Arabic numerals with the unit spelled out.

### ENC-361 Opening one item

- **Parent / sub-features:** parent ENC-360
- **What it does:** Opening an item already in the local cache shows decrypted content within 150 ms, and opening one that needs a fetch shows a skeleton within 100 ms.
- **Rules and edge cases:**
  - 1. A cached item decrypts on the main thread only when the item is under 64 KB; larger items decrypt off the main thread.
  - 2. The 150 ms budget is measured from the tap to the first line of readable text, not to the last line.
  - 3. An uncached item shows a skeleton within 100 ms and replaces it when the content arrives, with no layout jump larger than one line.
  - 4. The item key is cached for the life of the unlock session, so a second open of the same item has a 50 ms budget.
  - 5. A batch of 20 items opened in sequence stays under 400 ms per item on average, because the per item key derivation happens once.
  - 6. A failure to decrypt shows the error state, not a blank page, and the budget clock stops at the error.
- **Data:** none new.
- **API and events:** none.
- **UI:** The skeleton component and the error state.
- **Repo placement:** `apps/web/src/components/vault/item-view.tsx` (new).
- **Dependencies:** ENC-360, ENC-130.
- **Acceptance:**
  - [ ] The 150 ms and 100 ms budgets are in the table.
  - [ ] The 64 KB split decides the thread.
  - [ ] The 50 ms repeat budget exists.
  - [ ] The layout jump limit is one line.
  - [ ] The error state replaces a blank page.
- **Test plan:** a trace based test over a recorded run, plus a manual stopwatch check on the reference device.
- **Sources:** our design.
- **Baseline:** `[~]` an item view exists inside the vault screen: `apps/web/src/components/PrivateVaultStudio.tsx` (940 lines) loads the item list at `:406` and draws each row at `:473`, and `apps/web/src/components/vault/item-view.tsx` does not exist. No budget is attached to opening one, and nothing records how long it took.
- **Arabic and RTL:** The skeleton uses the same line height as Arabic body text so the jump is measured the same way.

### ENC-362 Saving an edit

- **Parent / sub-features:** parent ENC-360
- **What it does:** A save confirms locally within 120 ms and the encrypted write reaches disk before the confirmation shows.
- **Rules and edge cases:**
  - 1. The confirmation is a local state change, not a server acknowledgement.
  - 2. The write order is: encrypt, write to the local store, flush, then confirm.
  - 3. The 120 ms budget covers the flush for an item under 256 KB.
  - 4. A larger item shows a saving state until the flush finishes, and the state is visible rather than a silent wait.
  - 5. The network sync starts after the confirmation and never blocks it.
  - 6. Two saves within one second collapse into one write with the last content, and the confirmation still shows for the first.
  - 7. A failed flush keeps the item open with the unsaved marker and a retry, and never shows the saved state.
- **Data:** a dirty flag and a last flushed timestamp per item.
- **API and events:** none.
- **UI:** The saving and saved states.
- **Repo placement:** `packages/core/src/vault/save.ts` (new).
- **Dependencies:** ENC-361, ENC-230.
- **Acceptance:**
  - [ ] Confirmation is local.
  - [ ] Flush happens before confirmation.
  - [ ] The 120 ms budget is stated.
  - [ ] Large items show a saving state.
  - [ ] Sync never blocks the confirmation.
  - [ ] Coalescing keeps the last content.
  - [ ] A failed flush never shows saved.
- **Test plan:** a test that kills the process after confirmation and asserts the content survives.
- **Sources:** our design.
- **Baseline:** `[ ]` no save path and no measurement: `packages/core/src/vault/save.ts` is absent.
- **Arabic and RTL:** The saving and saved words are short Arabic words that fit the same width so the layout does not shift.

### ENC-363 Syncing a change

- **Parent / sub-features:** parent ENC-360; children ENC-230 (conflicts)
- **What it does:** A change on one device appears on another within 2 seconds on a warm connection, and the budget is measured device to device.
- **Rules and edge cases:**
  - 1. The budget is 2 seconds at the 95th percentile on the same network, from the saving device's confirmation to the second device's decrypted display.
  - 2. The budget includes the wake of the second device from a background state, which is where most of the time goes.
  - 3. A change larger than 1 MB has a 6 second budget, stated separately.
  - 4. A device in low power mode is exempt from the budget and shows a delayed state in the vault list.
  - 5. The measurement is a synthetic clock in the test harness, not a manual stopwatch, so it can run in CI.
  - 6. A missed budget is a defect with the two halves timed separately: the send and the receive.
  - 7. The budget is not a promise for a device that has not opened the app in a day, which uses the normal push path.
- **Data:** a timing record per sync event in the debug log, kept for seven days on device only.
- **API and events:** the sync envelope carries a sent timestamp (ENC-320 rules apply to it).
- **UI:** A delayed state in the vault list for a device in low power mode.
- **Repo placement:** `packages/core/src/vault/sync-timing.ts` (new).
- **Dependencies:** ENC-010, ENC-320, ENC-230.
- **Acceptance:**
  - [ ] The 2 second budget is stated with its span.
  - [ ] The 6 second budget exists for large items.
  - [ ] Low power mode is exempt and visible.
  - [ ] The send and receive halves are timed separately.
  - [ ] The debug log is device only and expires at seven days.
- **Test plan:** a two device harness test in CI with the synthetic clock.
- **Sources:** our design.
- **Baseline:** `[~]` batching exists and instrumentation does not: `packages/core/src/vault/sync.ts` decides when to send (`shouldSendBatch` at `:34`, `onReconnect` at `:50`) with the intervals at `:14` to `:16`, and records no duration for a sync.
- **Arabic and RTL:** The delayed label is one Arabic word plus the reason in a tooltip.

### ENC-364 Searching the encrypted index

- **Parent / sub-features:** parent ENC-360; children ENC-250 (search)
- **What it does:** A search over 10,000 vault items returns its first results within 400 ms, and the index is searched locally.
- **Rules and edge cases:**
  - 1. The budget is 400 ms for the first page of 20 results over 10,000 items on the reference device.
  - 2. The index is decrypted once per unlock session, and that cost is counted in the unlock budget rather than in each search.
  - 3. A search that needs to decrypt item bodies for a phrase match is marked slow and runs in a second pass, with the first page of title matches shown before it finishes.
  - 4. Typing does not trigger a search on every keystroke; the debounce is 120 ms.
  - 5. A vault with more than 50,000 items shows a notice that search may be slower and offers the narrowing filters first.
  - 6. The search runs off the main thread, and the UI never blocks on it.
  - 7. The 400 ms budget is a proposal until measured on the reference device with a generated corpus.
- **Data:** the encrypted index (ENC-250), plus a generated test corpus of 10,000 items.
- **API and events:** none.
- **UI:** The search field with the debounce and the slow search marker.
- **Repo placement:** `packages/core/src/vault/search-timing.ts` (new).
- **Dependencies:** ENC-250, ENC-360.
- **Acceptance:**
  - [ ] The 400 ms budget is stated with its corpus size.
  - [ ] Index decryption is counted at unlock.
  - [ ] The phrase pass is separate and marked.
  - [ ] The debounce is 120 ms.
  - [ ] The 50,000 item notice exists.
  - [ ] Search is off the main thread.
- **Test plan:** a benchmark over the generated corpus, run in CI nightly.
- **Sources:** our design.
- **Baseline:** `[ ]` no vault search exists: `packages/core/src/vault/search-timing.ts` is absent and no module in `packages/core/src/vault` searches item content.
- **Arabic and RTL:** Search results highlight the matched Arabic term without changing letter joining.

### ENC-365 Memory ceiling on a small device

- **Parent / sub-features:** parent ENC-360; children ENC-300 (key material in memory)
- **What it does:** The vault holds no more than 64 MB of decrypted content in memory at any time and evicts rather than grows.
- **Rules and edge cases:**
  - 1. The ceiling covers decrypted bodies, decrypted index pages, and plaintext held for a pending save.
  - 2. The cache holds at most 32 MB of decrypted item bodies, evicting the least recently used first.
  - 3. A single item larger than 8 MB is never held whole; it is streamed and decrypted in chunks, and editing it is refused with an explanation.
  - 4. Eviction zeroes the buffer before releasing it (ENC-301).
  - 5. The ceiling is measured in a test that opens 500 items in sequence and asserts the peak stays under it.
  - 6. On a device where the platform reports low memory, the cache drops to 8 MB and the vault does not crash.
  - 7. The numbers are proposals until measured with the platform's memory profiler on the reference device.
- **Data:** an in memory cache with an accounted byte total.
- **API and events:** none.
- **UI:** The refusal for an oversized item names the size limit.
- **Repo placement:** `packages/core/src/vault/memory-budget.ts` (new).
- **Dependencies:** ENC-300, ENC-301, ENC-280.
- **Acceptance:**
  - [ ] The 64 MB ceiling is stated.
  - [ ] The 32 MB cache limit is enforced with least recent eviction.
  - [ ] Items over 8 MB are streamed and editing is refused.
  - [ ] Eviction zeroes buffers.
  - [ ] The 500 item test asserts the peak.
  - [ ] Low memory drops the cache to 8 MB.
- **Test plan:** a memory profiler run in CI on the reference device image.
- **Sources:** our design.
- **Baseline:** `[ ]` no cache accounting exists.
- **Arabic and RTL:** The refusal sentence includes the size in Arabic digits with the unit spelled out.

### ENC-366 How the numbers are measured and reported

- **Parent / sub-features:** parent ENC-360
- **What it does:** Each budget has one measurement script and one report line, and the report is part of the release record.
- **Rules and edge cases:**
  - 1. Each budget has a named script that produces a number for the reference device and a number for the developer machine, kept apart.
  - 2. The report line gives the action, the percentile, the measured number, the budget, and pass or fail.
  - 3. The report is attached to the release, and a missing line blocks the release.
  - 4. A fail needs either a fix or a written decision that raises the budget, recorded in the decisions folder with the reason.
  - 5. The measurement never runs against a debug build, because a debug build's numbers mean nothing.
  - 6. Measurements run three times and the middle run is reported, so a noisy machine does not decide.
  - 7. The scripts are in the repo and run on a machine with no network, so the result cannot depend on a fetch.
- **Data:** the budget table plus a report file per release.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/vault-bench/` (new), `packages/core/src/vault/budgets.ts` (new).
- **Dependencies:** ENC-360.
- **Acceptance:**
  - [ ] Every budget has a script.
  - [ ] Device and developer numbers are kept apart.
  - [ ] A missing report line blocks the release.
  - [ ] A raised budget needs a recorded decision.
  - [ ] No debug builds are measured.
  - [ ] Three runs with the middle reported.
  - [ ] Scripts run without network.
- **Test plan:** a CI job that runs the scripts and fails on a missing line.
- **Sources:** our design.
- **Baseline:** `[ ]` no benchmark scripts exist: `scripts/vault-bench/` is absent, and the checks in `scripts/` (`check-i18n-parity.mjs`, `check-logical-direction.mjs`) measure copy and layout, not the vault.
- **Arabic and RTL:** The report is developer facing and English only; the rule is noted so nobody translates it by mistake.

### ENC-367 What happens when a budget is missed

- **Parent / sub-features:** parent ENC-360
- **What it does:** A missed budget degrades in a stated order, and the person is told rather than left waiting.
- **Rules and edge cases:**
  - 1. The first response to a miss is a visible progress state within 100 ms, so the wait is legible.
  - 2. The second is to drop optional work: thumbnails, previews, and the phrase search pass go first.
  - 3. The third is to reduce the cache, which makes later opens slower but keeps memory bounded.
  - 4. The fourth is a notice in the vault list that the vault is running slowly on this device, with the reason when it is known.
  - 5. Nothing is skipped that would weaken the encryption, and the key derivation cost is never lowered to meet a budget.
  - 6. A device that misses the same budget in three sessions in a row gets a diagnostic entry in the support bundle, with numbers and no content.
  - 7. The person is never asked to turn off the vault to make it faster.
- **Data:** a per device counter of budget misses by action.
- **API and events:** none.
- **UI:** The progress state, the slow notice, and the support bundle entry.
- **Repo placement:** `packages/core/src/vault/degrade.ts` (new).
- **Dependencies:** ENC-360, ENC-150, ENC-301.
- **Acceptance:**
  - [ ] Progress shows within 100 ms.
  - [ ] The drop order is fixed and stated.
  - [ ] Cache reduction is the third step.
  - [ ] The slow notice names the reason when known.
  - [ ] Key derivation cost is never lowered.
  - [ ] The three session counter feeds the bundle.
  - [ ] Nobody is asked to turn the vault off.
- **Test plan:** a test that forces each step and asserts the order.
- **Sources:** our design.
- **Baseline:** `[ ]` no degradation path exists.
- **Arabic and RTL:** The slow notice is one Arabic sentence with the action named.

### ENC-368 Background work budgets

- **Parent / sub-features:** parent ENC-360
- **What it does:** Vault background work is capped so it never drains a battery or competes with the app in the foreground.
- **Rules and edge cases:**
  - 1. Background sync for the vault is capped at 30 seconds per wake and 20 wakes a day on the platform's background scheduler.
  - 2. Index maintenance runs only when the device is charging and on a network the person marked as unmetered.
  - 3. A background run never decrypts item bodies for search; it only moves encrypted bytes and updates the encrypted index.
  - 4. A background run stops at the platform's deadline and resumes at the next wake with no partial state (ENC-230 rules apply).
  - 5. The vault reports no background activity in the battery settings beyond what it actually did.
  - 6. A person can turn background sync off, and the vault then syncs only while open, with the tradeoff stated in one line.
  - 7. These caps are proposals until measured against the platform's background limits on the reference device.
- **Data:** a wake counter per day, reset at local midnight.
- **API and events:** none.
- **UI:** The background sync toggle with the one line tradeoff.
- **Repo placement:** `packages/core/src/vault/background.ts` (new).
- **Dependencies:** ENC-363, ENC-230.
- **Acceptance:**
  - [ ] The 30 second and 20 wake caps are stated.
  - [ ] Index maintenance needs charging and unmetered.
  - [ ] No body decryption in the background.
  - [ ] A stop leaves no partial state.
  - [ ] Battery reporting matches actual work.
  - [ ] The toggle exists with the tradeoff line.
- **Test plan:** a scheduler test with a fake clock, a test that a mid run stop leaves no partial state.
- **Sources:** our design.
- **Baseline:** `[ ]` no background vault work exists.
- **Arabic and RTL:** The tradeoff line is one Arabic sentence.

### ENC-369 What these budgets cannot promise

- **Parent / sub-features:** parent ENC-360
- **What it does:** The budgets are about the app, not the network, the platform, or the device's own state, and saying so is part of the promise.
- **Rules and edge cases:**
  - 1. The budgets do not cover network time, which is outside the app's control and is reported separately as a wait state.
  - 2. They do not cover a device whose storage is full, where a flush can take seconds and the app shows the saving state until it finishes.
  - 3. They do not cover a platform key store that prompts the person, where the prompt wait is counted and shown as a separate step.
  - 4. They do not cover a device in thermal throttling, which the app detects and reports in the slow notice.
  - 5. They are not a promise on a device older than the reference device, which is why the slow notice exists.
  - 6. They never justify weakening the encryption, and a conflict between a budget and a security rule is resolved for the security rule with a recorded decision.
  - 7. A person who sees a slow vault has a path to a support bundle with numbers and no content, and the support answer never asks them to disable the vault.
- **Data:** the wait state categories in the debug log.
- **API and events:** none.
- **UI:** The wait states and the slow notice.
- **Repo placement:** `packages/core/src/vault/degrade.ts` (new).
- **Dependencies:** ENC-367, ENC-360.
- **Acceptance:**
  - [ ] Network time is reported separately.
  - [ ] Full storage is named as a limit.
  - [ ] Key store prompts are a separate step.
  - [ ] Thermal throttling is detected and reported.
  - [ ] Older devices are named as out of scope.
  - [ ] Security wins a conflict with a recorded decision.
  - [ ] The support bundle carries numbers and no content.
- **Test plan:** a copy review of the limits text, a test that each wait state is set.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no budget is stated anywhere, so none is qualified.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
