# 27.28 How big a vault may get

**Baseline recheck, 2026-12-05, main 02520e002e:** 4 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/local-sync/chunks.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-chunks.test.ts` imports it; not driven in a browser.

Every encrypted structure has a size at which it stops being practical. These entries set the caps, what happens at the edge, and how the vault behaves when it is large.

### ENC-270 One record and one ciphertext

- **Parent / sub-features:** children ENC-271 (attachments), ENC-276 (refusal codes), ENC-277 (versioning)
- **What it does:** A note body has a cap and its ciphertext has a cap, and a write over either is refused before any encryption work is wasted.
- **Rules and edge cases:**
  - 1. A note body is capped at 4 MiB of UTF-8 text, stated as a proposal, and the editor refuses the paste that would pass it rather than truncating silently.
  - 2. Ciphertext is capped at the body cap plus 1 KiB of envelope overhead, and a ciphertext over the cap is refused even if the body was under it, because the envelope is part of the stored item.
  - 3. The cap counts bytes, not characters, so Arabic text costs two bytes per character and the editor says so at the limit.
  - 4. A record over the cap can still be read, exported and split by the person; nothing is deleted for being large.
  - 5. The sync item cap of 1 MiB in `packages/core/src/bounded-body.ts` applies to the sync path, so a 4 MiB note syncs in chunks or is refused by that layer, and the two caps are documented together.
  - 6. A test asserts the boundary at exactly the cap and one byte over for both the body and the ciphertext.
- **Data:** `MAX_BODY_BYTES` 4194304, `MAX_CIPHERTEXT_BYTES` 4195328, both proposals.
- **API and events:** refusal code `record_too_large` with the two numbers.
- **UI:** The editor counter shows bytes and the limit.
- **Repo placement:** `packages/core/src/vault/limits.ts` (new), `packages/core/src/bounded-body.ts` (verified).
- **Dependencies:** ENC-030, ENC-200, ENC-276.
- **Acceptance:**
  - [ ] The body cap is 4 MiB by proposal.
  - [ ] The ciphertext cap adds 1 KiB.
  - [ ] Bytes are counted, not characters.
  - [ ] Large records stay readable.
  - [ ] Both caps are documented together.
  - [ ] The boundary tests exist.
- **Test plan:** unit tests at the boundary, a manual paste of a 5 MiB file.
- **Sources:** our design; `packages/core/src/bounded-body.ts` caps a sync item at 1 MiB (verified).
- **Baseline:** `[~]` BUILT: a content cap per record - `MAX_ITEM_CONTENT_BYTES = 1024 * 1024` (`packages/core/src/share-channels/bounded-body.ts:18`) with `BodyLimitError` (30) and `measureJson` (95). NOT BUILT: a cap on a vault record; the module is the share channel's. The path the old line named, packages/core/src/bounded-body.ts, does not exist; the file is `packages/core/src/share-channels/bounded-body.ts`.
- **Arabic and RTL:** The counter is Arabic with Western digits, and the byte note names the two-byte cost of Arabic letters.

### ENC-271 Attachments and chunking

- **Parent / sub-features:** parent ENC-270; children ENC-272 (manifest)
- **What it does:** An attachment has a larger cap than a note and is split into fixed chunks so one failed chunk does not fail the whole upload.
- **Rules and edge cases:**
  - 1. An attachment is capped at 100 MiB, stated as a proposal, and the refusal names the size.
  - 2. Chunks are 1 MiB of ciphertext, each with its own iv, and the chunk count is stored in the attachment header.
  - 3. The whole attachment is encrypted with one key and the chunks are independent ciphertexts under it, so a missing chunk is detectable by index.
  - 4. A resume uploads only the missing chunk indexes, and the server stores chunks as opaque blobs keyed by attachment id and index.
  - 5. A chunk over 1 MiB is refused, and a set of chunks whose count does not match the header is refused as incomplete.
  - 6. A test asserts that a resume with one missing chunk sends exactly one chunk.
- **Data:** `attachment_chunks` (new): `attachment_id`, `idx`, `byte_size`, `ciphertext_hash`.
- **API and events:** `PUT /api/vault/attachments/:id/chunks/:idx`; refusal codes `attachment_too_large`, `chunk_too_large`, `chunks_incomplete`.
- **UI:** The upload row with chunk progress.
- **Repo placement:** `packages/core/src/vault/attachments.ts` (verified area), `apps/web/src/server/handlers/vault/attachments/route.ts` (new).
- **Dependencies:** ENC-270, ENC-190, ENC-272.
- **Acceptance:**
  - [ ] The cap is 100 MiB by proposal.
  - [ ] Chunks are 1 MiB with their own iv.
  - [ ] One key, independent chunk ciphertexts.
  - [ ] Resume sends missing chunks only.
  - [ ] Three refusal codes exist.
  - [ ] The resume test exists.
- **Test plan:** unit tests for chunk splitting and assembly, handler test for the resume path.
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: chunk framing - `packages/core/src/local-sync/chunks.ts`, frame contract at 9-16. NOT BUILT: chunked attachment storage.
- **Arabic and RTL:** Chunk progress is a number and a bar; labels are Arabic.

### ENC-272 The sync manifest cap

- **Parent / sub-features:** parent ENC-270; children ENC-273 (versions)
- **What it does:** A sync manifest is capped, and a vault that would exceed the cap syncs in several manifests rather than one oversized document.
- **Rules and edge cases:**
  - 1. A manifest is capped at 16 MiB and at 10,000 items, matching the limits in `packages/core/src/bounded-body.ts` (verified).
  - 2. A vault over 10,000 items is split into manifests by collection, and each manifest names its parent collection so a reader can assemble the set.
  - 3. A manifest over 16 MiB even after splitting is refused with `manifest_too_large`, and the person is told which collection is the cause.
  - 4. The reader refuses a manifest that declares more items than it contains, so a truncated download is not read as a smaller vault.
  - 5. Manifest splitting does not change record ids, so links keep working across a split.
  - 6. A test asserts that 10,001 items produce two manifests and that a truncated manifest is refused.
- **Data:** `sync_manifests` (new): `id`, `vault_id`, `collection_id`, `item_count`, `byte_size`, `created_at`.
- **API and events:** refusal code `manifest_too_large`.
- **UI:** The sync status shows the manifest count when it is above one.
- **Repo placement:** `packages/core/src/vault/sync-manifest.ts` (new), `packages/core/src/bounded-body.ts` (verified).
- **Dependencies:** ENC-200, ENC-001.
- **Acceptance:**
  - [ ] The caps are 16 MiB and 10,000 items.
  - [ ] Splitting is by collection.
  - [ ] A too-large collection is named.
  - [ ] Declared count must match.
  - [ ] Ids survive a split.
  - [ ] The split and truncation tests exist.
- **Test plan:** unit tests for splitting and truncation, handler test for the refusal.
- **Sources:** our design; `packages/core/src/bounded-body.ts` (verified, 16 MiB manifest and 10,000 items).
- **Baseline:** `[~]` BUILT: `MAX_MANIFEST_BODY_BYTES = 16 * 1024 * 1024` and `MAX_VERSIONS_PER_MANIFEST = 200` (`packages/core/src/share-channels/bounded-body.ts:16`, 22). NOT BUILT: splitting a manifest.
- **Arabic and RTL:** The sync status sentence is Arabic and names the collection.

### ENC-273 Version history and its cap

- **Parent / sub-features:** parent ENC-272; children ENC-274 (trees)
- **What it does:** Each record keeps a bounded number of prior versions, and the oldest are dropped with a stated rule rather than silently.
- **Rules and edge cases:**
  - 1. A record keeps 200 versions, matching the version cap in `packages/core/src/bounded-body.ts` (verified).
  - 2. When the cap is reached, the oldest version is dropped and the person is told once per record that older versions are gone.
  - 3. A version that is older than 90 days is dropped even when under the count cap, stated as a proposal.
  - 4. Dropping a version never changes the current record or its id.
  - 5. A pinned version is exempt from both rules until it is unpinned, and the pin is visible in the history list.
  - 6. A test asserts that the 201st save drops exactly one version and that a pinned version survives.
- **Data:** `record_versions` (new): `record_id`, `seq`, `ciphertext`, `created_at`, `pinned`.
- **API and events:** audit `vault.version_pruned` with record id and count.
- **UI:** The history list with the pin control and the notice.
- **Repo placement:** `packages/core/src/vault/versions.ts` (new).
- **Dependencies:** ENC-200, ENC-270.
- **Acceptance:**
  - [ ] The count cap is 200.
  - [ ] The oldest is dropped and stated.
  - [ ] The 90 day rule is a proposal.
  - [ ] The current record is unaffected.
  - [ ] Pins are exempt.
  - [ ] The 201st-save test exists.
- **Test plan:** unit test with a fake clock, UI test for the notice.
- **Sources:** our design; `packages/core/src/bounded-body.ts` caps versions at 200 (verified).
- **Baseline:** `[~]` BUILT: the cap on versions per manifest - `MAX_VERSIONS_PER_MANIFEST = 200` (`packages/core/src/share-channels/bounded-body.ts:22`). NOT BUILT: pruning the history of a vault item.
- **Arabic and RTL:** The notice is one Arabic sentence naming the record title.

### ENC-274 Trees, depth and node counts

- **Parent / sub-features:** parent ENC-273; children ENC-275 (large vault)
- **What it does:** Collection trees have a depth cap and a node cap, and a tree that would exceed either is refused at the operation that would cross it.
- **Rules and edge cases:**
  - 1. Depth is capped at 32 and total nodes at 100,000, matching `packages/core/src/bounded-body.ts` (verified).
  - 2. Moving a subtree that would push any node past depth 32 is refused with `depth_exceeded`, and the refusal names the deepest node.
  - 3. Creating the node that would pass 100,000 is refused with `nodes_exceeded`, and the count is shown.
  - 4. A tree imported over the cap is imported flat, with a report line saying so, rather than failing the whole import.
  - 5. The caps count nodes per vault, not per collection, so splitting into collections does not buy headroom.
  - 6. A test asserts depth 33 is refused and that a flat import over the cap succeeds with the report line.
- **Data:** node count maintained on the vault row and recomputed nightly.
- **API and events:** refusal codes `depth_exceeded`, `nodes_exceeded`.
- **UI:** The move dialog shows the resulting depth before confirming.
- **Repo placement:** `packages/core/src/vault/tree.ts` (new), `packages/core/src/bounded-body.ts` (verified).
- **Dependencies:** ENC-250.
- **Acceptance:**
  - [ ] Depth is 32 and nodes 100,000.
  - [ ] The deepest node is named.
  - [ ] The node refusal shows the count.
  - [ ] An over-cap import goes flat with a report line.
  - [ ] Caps are per vault.
  - [ ] The depth 33 test exists.
- **Test plan:** unit tests for both caps, manual script moving a deep subtree.
- **Sources:** our design; `packages/core/src/bounded-body.ts` (verified, depth 32 and 100,000 nodes).
- **Baseline:** `[~]` BUILT: `MAX_CONTENT_DEPTH = 32` and `MAX_CONTENT_NODES = 100_000` (`packages/core/src/share-channels/bounded-body.ts:26`, 28), enforced through `measureJson` (95). NOT BUILT: the same for a vault tree.
- **Arabic and RTL:** The count and depth labels are Arabic with Western digits.

### ENC-275 A large vault on a small device

- **Parent / sub-features:** parent ENC-274; children ENC-278 (measuring)
- **What it does:** Above a size threshold the app switches to degraded modes that keep it usable, and each mode is stated rather than appearing as slowness.
- **Rules and edge cases:**
  - 1. Thresholds are stated as proposals: full index above 20,000 records, on-demand index above 100,000, and thumbnails off above 50,000.
  - 2. In on-demand mode search covers titles and recent records until a full index is built, and the search screen says what it is covering.
  - 3. Above the thumbnail threshold, images load on open instead of in lists, and the list shows a placeholder.
  - 4. A device with less than 500 MB free refuses a large import before starting and names the space needed.
  - 5. Degraded modes never change what is stored, only what is loaded eagerly, so moving to a larger device restores the full behavior.
  - 6. A test asserts that the mode selection follows the record count and that a low-space import is refused.
- **Data:** `device_settings.mode` values `full`, `on_demand`, `minimal`.
- **API and events:** none.
- **UI:** The settings page shows the current mode and why.
- **Repo placement:** `packages/core/src/vault/scale.ts` (new).
- **Dependencies:** ENC-241, ENC-278.
- **Acceptance:**
  - [ ] Three thresholds are proposals.
  - [ ] On-demand search states its coverage.
  - [ ] Thumbnails load on open.
  - [ ] Low space refuses an import.
  - [ ] Modes change loading only.
  - [ ] The mode selection test exists.
- **Test plan:** unit test for mode selection, manual script with a large fixture vault.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/scale.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: NOT BUILT: no mode selection for a small device. Nearest are `QuotaLevel` and `nextWriteStep` (`packages/core/src/platform-storage/quota.ts:16`, 116).
- **Arabic and RTL:** The mode explanation is Arabic and names the record count.

### ENC-276 Refusal codes for size

- **Parent / sub-features:** parent ENC-270; children ENC-270 (caps)
- **What it does:** Every size refusal has a code, a number and a next step, and the same code means the same thing wherever it appears.
- **Rules and edge cases:**
  - 1. Codes: `record_too_large`, `attachment_too_large`, `chunk_too_large`, `chunks_incomplete`, `manifest_too_large`, `depth_exceeded`, `nodes_exceeded`, `insufficient_space`.
  - 2. Each code carries the limit and the observed value, so a message can say "4.2 MiB of 4 MiB" without the client knowing the cap.
  - 3. The next step is one of: split the record, remove versions, move to a flat collection, free space, or nothing (a hard limit).
  - 4. Codes come from the same taxonomy as ENC-120, so a size refusal and a format refusal read the same way in support.
  - 5. A code is never reused for a different meaning, and a retired code stays in the table marked retired.
  - 6. A test asserts that every code has a limit, an observed value and a next step.
- **Data:** `SIZE_REFUSALS` constant table.
- **API and events:** the codes appear in error responses.
- **UI:** The message template per code.
- **Repo placement:** `packages/core/src/vault/limits.ts` (new).
- **Dependencies:** ENC-270, ENC-120, ENC-275.
- **Acceptance:**
  - [ ] Eight codes exist.
  - [ ] Each carries limit and observed value.
  - [ ] Each has a next step.
  - [ ] The taxonomy matches ENC-120.
  - [ ] Retired codes stay listed.
  - [ ] The table test exists.
- **Test plan:** unit test over the table, handler test for one code end to end.
- **Sources:** our design.
- **Baseline:** `[~]` BUILT: a refusal for a body over a cap - `BodyLimitError` (`packages/core/src/share-channels/bounded-body.ts:30`) with `readBoundedText` (41). NOT BUILT: size refusal codes for the vault.
- **Arabic and RTL:** Each code maps to one Arabic sentence that includes both numbers.

### ENC-277 The numbers are ours and they are versioned

- **Parent / sub-features:** parent ENC-270
- **What it does:** Every cap in this section is our own proposal, stored in one table with a version, so a change is a reviewed edit rather than a scattered constant.
- **Rules and edge cases:**
  - 1. All caps live in one table with a version string `caps_v1`, and no module hardcodes a limit.
  - 2. Raising a cap is safe for readers and requires no migration; lowering one requires a report of records that would then be over the cap.
  - 3. Lowering a cap never deletes content; it only refuses new writes over the new limit.
  - 4. The table records the reason for each number in one line, so a future reader can tell a measured limit from a guess.
  - 5. Competitor numbers are not adopted here, and where a public source informed a choice it is cited in the entry that uses it.
  - 6. A test asserts that changing the table version changes the refusal messages' limit values and nothing else.
- **Data:** `CAPS` table with `version` and per-cap `reason`.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/limits.ts` (new).
- **Dependencies:** ENC-270, ENC-276.
- **Acceptance:**
  - [ ] One table with a version.
  - [ ] Raising needs no migration.
  - [ ] Lowering reports affected records.
  - [ ] Lowering deletes nothing.
  - [ ] Each cap has a reason line.
  - [ ] The version test exists.
- **Test plan:** unit test on table consumption, a review of the reasons.
- **Sources:** our design; no competitor number is used.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/limits.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: NOT BUILT: the caps are literals and not a versioned set - `MAX_MANIFEST_BODY_BYTES`, `MAX_ITEM_CONTENT_BYTES`, `MAX_CONTENT_DEPTH`, `MAX_CONTENT_NODES` (`packages/core/src/share-channels/bounded-body.ts:16`, 18, 26, 28); `CAPS_VERSION|LIMITS_VERSION` over both trees: 0.
- **Arabic and RTL:** no direction-specific behavior.

### ENC-278 Measuring the vault on the device

- **Parent / sub-features:** parent ENC-275; children ENC-276 (codes)
- **What it does:** The settings page reports what the vault occupies and what each part costs, computed on the device without sending sizes anywhere.
- **Rules and edge cases:**
  - 1. The report breaks down records, attachments, versions, index and chain, and totals them.
  - 2. Sizes are computed from local files and stored counts, and the computation runs at most once per hour unless the person asks.
  - 3. The numbers are never sent to the service, and the support bundle includes only the mode and the total, not the breakdown.
  - 4. A person can free space by removing versions older than a date, and the action states the number and the size before it runs.
  - 5. Freeing space never touches current records or pinned versions.
  - 6. A test asserts that the breakdown sums to the total and that the free-space action leaves pinned versions.
- **Data:** local size report, cached for an hour.
- **API and events:** none.
- **UI:** The storage section with the breakdown and the free-space action.
- **Repo placement:** `packages/core/src/vault/scale.ts` (new).
- **Dependencies:** ENC-275, ENC-273, ENC-260.
- **Acceptance:**
  - [ ] Five parts plus a total.
  - [ ] Recomputed hourly at most.
  - [ ] Nothing is sent.
  - [ ] The free-space action states number and size.
  - [ ] Current and pinned survive.
  - [ ] The sum test exists.
- **Test plan:** unit test on a fixture vault, manual script freeing space.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/scale.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: NOT BUILT: no storage report for the vault. Nearest are `WARNING_THRESHOLDS` and `decideWarnings` (`packages/core/src/usage/warnings.ts:37`, 90) and `QuotaLevel` (`packages/core/src/platform-storage/quota.ts:16`).
- **Arabic and RTL:** The breakdown rows are Arabic, and sizes use Western digits with a unit word.

### ENC-279 What a cap does not promise

- **Parent / sub-features:** parent ENC-270
- **What it does:** The spec states what these limits do not guarantee, so nobody reads a cap as a performance promise.
- **Rules and edge cases:**
  - 1. A cap is not a performance target: a vault at the cap may be slow on a low-end device, and ENC-275 is the mitigation.
  - 2. A cap does not bound total vault size, since many records each under the cap still add up.
  - 3. A cap does not bound server storage cost, and the service may apply its own quota separately, which is stated where quotas are set.
  - 4. A cap does not protect against a decompression bomb inside an allowed attachment; that is the scanner's job (ENC-190).
  - 5. A cap does not prevent a person from importing many small records that are individually fine but useless; import caps (ENC-250) cover that case.
  - 6. A test asserts the limits text lists these five points.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the storage section.
- **Repo placement:** `packages/core/src/vault/limits.ts` (new).
- **Dependencies:** ENC-270, ENC-275, ENC-190, ENC-250.
- **Acceptance:**
  - [ ] Caps are not performance targets.
  - [ ] Total vault size is unbounded.
  - [ ] Server quotas are separate.
  - [ ] Decompression bombs are the scanner's job.
  - [ ] Import caps are separate.
  - [ ] The limits test exists.
- **Test plan:** unit test on the constant, manual read with a reviewer.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/limits.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: NOT BUILT: no statement of what a cap does not promise. Nearest is the honest-limits pair `AT_REST_LIMITS` (`packages/core/src/private-vault/at-rest.ts:198`), two sentences written for a different mechanism.
- **Arabic and RTL:** The five points are Arabic sentences, each naming what the cap does not cover.
