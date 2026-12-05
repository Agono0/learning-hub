# 27.110 Comparing two versions of a vault item

**Status:** reachable - `packages/core/src/history/retention.ts` exists and the import graph reaches it; `packages/core/tests/share-channels-bounded-body.test.ts` imports it; not driven in a browser.

A comparison needs both versions in plain form at once. These entries say how it is done safely.

### ENC-1076 A comparison runs only on the device

- **Parent / sub-features:** children ENC-1077, ENC-1078, ENC-1079, ENC-1083
- **What it does:** A comparison decrypts both versions on the device and never sends either to the server.
- **Rules and edge cases:**
  - 1. The service stores versions as ciphertext and cannot diff them.
  - 2. The device decrypts both versions into memory only.
  - 3. A test asserts that no plain version is written to disk during a comparison.
  - 4. The result is drawn on the screen and is not saved.
  - 5. Closing the view clears both versions from memory.
  - 6. A comparison needs the vault to be open and relocks on the idle rule.
  - 7. The limits say that a screen shows both versions to any watcher.
- **Data:** none stored.
- **API and events:** comparison opened event with no content.
- **UI:** The compare view.
- **Repo placement:** `packages/core/src/vault/compare.ts` (new).
- **Dependencies:** ENC-560, ENC-1077, ENC-1078, ENC-1079, ENC-1083
- **Acceptance:**
  - [ ] Diffs run on device.
  - [ ] Memory only holds plain text.
  - [ ] The disk test exists.
  - [ ] Results are not saved.
  - [ ] Close clears memory.
  - [ ] Idle locks apply.
  - [ ] The watcher limit is stated.
- **Test plan:** a disk test, a memory test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/sync-crypto.ts` defines `DEFAULT_PBKDF2_ITERATIONS = 210_000` (line 19) and AES-256-GCM (lines 13, 27, 40), and nothing else here exists: `packages/core/src/vault/compare.ts` is absent and `packages/core/src/vault/` has no versions module. Version retention that does exist is for other content: `MAX_VERSIONS = 200` at `packages/core/src/history/retention.ts:4`.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1077 Showing what changed in a secret field

- **Parent / sub-features:** parent ENC-1076
- **What it does:** A changed secret field shows that it changed and, on request, shows both values masked.
- **Rules and edge cases:**
  - 1. The default shows changed and not the values.
  - 2. A reveal needs a tap and is per value.
  - 3. A test asserts that no value is drawn until the reveal.
  - 4. A reveal hides again after 15 seconds, our number.
  - 5. A changed field shows the time of the change.
  - 6. The limits say that a value, once seen, is in the person's head.
- **Data:** none.
- **API and events:** reveal event with the field id.
- **UI:** The field row.
- **Repo placement:** `packages/core/src/vault/compare.ts` (new).
- **Dependencies:** ENC-1076
- **Acceptance:**
  - [ ] The default hides values.
  - [ ] Reveals are per value.
  - [ ] The test exists.
  - [ ] A reveal lasts 15 seconds.
  - [ ] The time is shown.
  - [ ] The memory limit is stated.
- **Test plan:** a reveal test, a timer test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no comparison path, and no secret field to compare.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1078 Restoring an older version

- **Parent / sub-features:** parent ENC-1076
- **What it does:** Restoring makes the old version the newest one and keeps the others.
- **Rules and edge cases:**
  - 1. A restore adds a version and deletes none.
  - 2. The restore is signed by the device that made it.
  - 3. A test asserts that the version count rises by one.
  - 4. A restore of a field that was removed from the template keeps the value in an extra field.
  - 5. A restore on a shared item notifies the others by a fixed label.
  - 6. The limits say that a restore by one person changes what others see.
- **Data:** a version row.
- **API and events:** version restored event.
- **UI:** The restore button.
- **Repo placement:** `packages/core/src/vault/compare.ts` (new).
- **Dependencies:** ENC-1076
- **Acceptance:**
  - [ ] A restore adds a version.
  - [ ] The device signs it.
  - [ ] The count test exists.
  - [ ] Removed fields are kept.
  - [ ] Others get a fixed label.
  - [ ] The change limit is stated.
- **Test plan:** a version test, a field test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no restore-a-version for vault content. Page versions have their own restore (`recordPageRestore`, `packages/db/src/repos/page-history.ts:757`).
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1079 How many versions are kept

- **Parent / sub-features:** parent ENC-1076
- **What it does:** A vault item keeps its last 200 versions, our number, unless the person pins one. The cap is a count and not a time window.
- **Rules and edge cases:**
  - 1. The cap is a count per item, 200 versions, and it is not a duration: a count is deterministic and visible, while a time window needs age-based enforcement that can fail silently and makes versions vanish because of age rather than replacement.
  - 2. Copy never expresses retention as a duration. No sentence of the form "kept as long as you keep making them", and no day or month figure, appears in the screen, the limits or the help text.
  - 3. If a duration is ever a real requirement it is a deletion policy with its own enforcement and its own entry, not a line in this one.
  - 4. A pinned version is never removed by the rule.
  - 5. A test asserts that version 201 removes version 1 and not a pinned one.
  - 6. Removal destroys the ciphertext and not only a flag.
  - 7. The screen tells the person the number kept.
  - 8. The limits say that an old version can hold a secret that was since changed.
- **Data:** a pin flag.
- **API and events:** version pruned event.
- **UI:** The history setting.
- **Repo placement:** `packages/core/src/vault/compare.ts` (new).
- **Dependencies:** ENC-1076
- **Acceptance:**
  - [ ] The cap is a count of 200 versions, and no duration is stated anywhere in the copy.
  - [ ] The prune test exists at version 201.
  - [ ] Removal destroys ciphertext.
  - [ ] The number is shown.
  - [ ] The old secret limit is stated.
- **Test plan:** a prune test at version 201, a pin test, a copy review that fails on any duration wording.
- **Sources:** our design.
- **Baseline:** `[~]` a version cap exists for other content: `MAX_VERSIONS = 200` at `packages/core/src/history/retention.ts:4` and `MAX_VERSIONS_PER_MANIFEST = 200` at `packages/core/src/share-channels/bounded-body.ts:22`. No vault item has versions, so a version count has nothing to apply to yet. The 200 count is the precedent; the earlier 50-or-180-days figures in this entry were our own numbers with no precedent in the tree, and the lead's ruling drops them: counts, not day counts.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1080 Comparing across devices

- **Parent / sub-features:** parent ENC-1076
- **What it does:** A comparison uses the versions the device holds, and says which versions are not yet here.
- **Rules and edge cases:**
  - 1. A missing version is shown as not yet synced.
  - 2. A comparison never fetches plain text from another device.
  - 3. A test asserts that a missing version shows the placeholder.
  - 4. The device can ask to sync the missing version in encrypted form.
  - 5. A version from a device with a lost key shows as unreadable.
  - 6. The limits say that the history can differ between devices for a while.
- **Data:** none.
- **API and events:** none.
- **UI:** The placeholder.
- **Repo placement:** `packages/core/src/vault/compare.ts` (new).
- **Dependencies:** ENC-1076
- **Acceptance:**
  - [ ] Missing versions are named.
  - [ ] No plain text is fetched.
  - [ ] The test exists.
  - [ ] Sync is offered.
  - [ ] Unreadable is shown.
  - [ ] The difference limit is stated.
- **Test plan:** a placeholder test, a sync test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no cross-device version comparison.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1081 Who authored a version

- **Parent / sub-features:** parent ENC-1076
- **What it does:** Each version shows the person and the device that made it, from signed data.
- **Rules and edge cases:**
  - 1. The author is read from the signature and not a free field.
  - 2. A version with a bad signature is flagged and kept.
  - 3. A test asserts that a changed author is detected.
  - 4. A removed person's name stays as of removal.
  - 5. The device name is the person's label for it.
  - 6. The limits say that a signature shows a key made it and not a person.
- **Data:** a signature per version.
- **API and events:** bad signature event.
- **UI:** The author line.
- **Repo placement:** `packages/core/src/vault/compare.ts` (new).
- **Dependencies:** ENC-1076
- **Acceptance:**
  - [ ] Authors come from signatures.
  - [ ] Bad ones are flagged.
  - [ ] The test exists.
  - [ ] Names stay after removal.
  - [ ] Device names are labels.
  - [ ] The key limit is stated.
- **Test plan:** a signature test, a flag test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no signed version authorship.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1082 Exporting a comparison

- **Parent / sub-features:** parent ENC-1076
- **What it does:** A comparison can be copied as text only after the person confirms that it will hold secrets.
- **Rules and edge cases:**
  - 1. The confirm names the fields that hold secrets.
  - 2. The copy goes to the clipboard with the short lifetime rule.
  - 3. A test asserts that no comparison is exported without the confirm.
  - 4. A comparison cannot be saved as a file in the first version of the feature.
  - 5. The log notes that a copy happened and not its content.
  - 6. The limits say that the clipboard can be read by other apps.
- **Data:** none.
- **API and events:** comparison copied event.
- **UI:** The confirm dialog.
- **Repo placement:** `packages/core/src/vault/compare.ts` (new).
- **Dependencies:** ENC-1076
- **Acceptance:**
  - [ ] The confirm names fields.
  - [ ] The clipboard rule applies.
  - [ ] The test exists.
  - [ ] No file save exists.
  - [ ] The log has no content.
  - [ ] The clipboard limit is stated.
- **Test plan:** a confirm test, a log test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1083 What this cannot promise

- **Parent / sub-features:** parent ENC-1076
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A comparison cannot be private from someone watching the screen.
  - 2. A comparison cannot recall a value once seen.
  - 3. A comparison cannot prove a person made a change.
  - 4. A comparison cannot keep versions the rule removed.
  - 5. A comparison cannot be exact when sync is behind.
  - 6. A comparison cannot protect a copied text.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/compare.ts` (new).
- **Dependencies:** ENC-1076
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
- **Baseline:** `[ ]` nothing exists: no limits text for this area.
- **Arabic and RTL:** The limits text is Arabic.
