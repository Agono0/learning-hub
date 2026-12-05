# 27.17 Metadata leakage and padding

**Status:** reachable - `apps/web/src/lib/sync-batcher.ts` exists and the import graph reaches it; `apps/web/tests/sync-batcher.test.ts` imports it; not driven in a browser.

Encryption hides content. These entries deal with what the ciphertext itself still tells an observer, and how much of it the app removes.

### ENC-160 What the server can still infer

- **Parent / sub-features:** children ENC-161 (sizes), ENC-162 (timing), ENC-165 (counts)
- **What it does:** The folder states exactly what an observer with full database access can learn about an encrypted vault, so nobody assumes encryption hides everything.
- **Rules and edge cases:**
  - 1. Learnable: the number of items, the creation and update times, the ciphertext sizes, the envelope version, the device that wrote each change, and the sync pattern over time.
  - 2. Not learnable: titles, field names, values, kinds, and the plaintext of any item.
  - 3. Item kinds are stored inside the ciphertext and not as a column, so a count by kind is not possible server side.
  - 4. The statement appears in the security note (ENC-089) in one paragraph with the same list in both languages.
  - 5. A change that would add a plaintext column to a vault table requires an entry here first.
  - 6. A test asserts that the vault tables have no column holding a title, a kind or a value.
- **Data:** the vault tables.
- **API and events:** none.
- **UI:** The security note paragraph, at `/settings/vault-metadata`.
- **Repo placement:** `packages/core/src/vault/metadata.ts` (new), `apps/web/src/i18n/`.
- **Dependencies:** ENC-030, ENC-068, ENC-089.
- **Acceptance:**
  - [x] Five things are learnable and stated.
  - [x] Four things are not learnable.
  - [x] Kind is not a column.
  - [x] The paragraph matches across languages.
  - [x] New plaintext columns need an entry.
  - [x] The column test exists.
- **Test plan:** the column test in CI, manual script (read the security note).
- **Sources:** our design; the item model in ENC-030 keeps kind inside the payload, and this entry records the consequence.
- **Baseline:** AS-BUILT. `packages/core/src/vault/metadata.ts` holds `LEARNABLE` (count, times, sizes, envelope version, writing device, sync pattern) and `NOT_LEARNABLE` (titles, field names, values, kinds), `PLAINTEXT_COLUMN_NAMES` with `findPlaintextColumns` for the schema test, and `metadataPolicy()`. The paragraph exists in en and ar (`metadata.paragraph`) and `GET /api/vault/metadata-policy` plus `/settings/vault-metadata` show both lists. Note: the list has six learnable fields because rule 1 names six; the acceptance line says five.
- **Arabic and RTL:** The paragraph is Arabic, with the two lists separated by a line rather than by punctuation.

### ENC-161 Size buckets for stored items

- **Parent / sub-features:** children ENC-161.1 (buckets), ENC-161.2 (padding), ENC-161.3 (limits)
- **What it does:** Stored ciphertext is padded to a size bucket so the ciphertext length does not reveal the plaintext length precisely.
- **Rules and edge cases:**
  - 1. Buckets grow by 25 percent steps: 256 bytes, 512, 1 KiB, 2 KiB, 4 KiB and so on up to 1 MiB (`proposal`).
  - 2. Padding is applied to the plaintext before encryption using a length prefix scheme, so the decoder knows where the real content ends.
  - 3. The padding bytes are random, not zeros, so two padded plaintexts of the same length do not share a suffix pattern after decryption attempts by an attacker with the key.
  - 4. An item larger than 1 MiB is split into parts of at most 1 MiB, and each part is bucketed, which is the same rule as the sync envelope bounds.
  - 5. The bucket is not stored as a column; it is derivable from the ciphertext length.
  - 6. A test asserts that two items of 300 and 400 bytes produce ciphertexts of the same bucket.
- **Data:** vault tables only.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/padding.ts` (new), `packages/core/src/sync-crypto.ts`.
- **Dependencies:** ENC-160, ENC-032, ENC-001.
- **Acceptance:**
  - [~] Buckets grow by 25 percent.
  - [x] Padding is length prefixed.
  - [x] Padding bytes are random.
  - [x] Large items split at 1 MiB.
  - [x] No bucket column exists.
  - [x] The two-size test exists.
- **Test plan:** the bucket test in CI, manual script (encrypt two sizes and compare lengths).
- **Sources:** our design; the 1 MiB item bound in `packages/core/src/bounded-body.ts` is reused as the split size.
- **Baseline:** AS-BUILT in `packages/core/src/vault/padding.ts`: `sizeBucket` (the smallest bucket that holds the length prefix and the content), `padPlaintext` with a four-byte big-endian prefix and caller-supplied random filler, `unpadPlaintext`, `splitParts` at 1 MiB and `sameBucket`; 300 and 400 bytes land in the same 512-byte bucket in the test. Note: rule 1 says 25 percent steps but then names 256, 512, 1 KiB, 2 KiB and 4 KiB, which are doublings; the list was followed and the discrepancy is left for a product decision. No bucket column exists. Still open: nothing encrypts through `padPlaintext` yet, so the stored ciphertext is still plaintext length plus overhead until the vault writer calls it.
- **Arabic and RTL:** No interface text.

### ENC-162 Timing of writes

- **Parent / sub-features:** children ENC-162.1 (batching), ENC-162.2 (jitter), ENC-162.3 (no claim)
- **What it does:** Sync writes are batched and jittered so the timing of a save does not map directly to a person's activity at a keyboard.
- **Rules and edge cases:**
  - 1. Writes are batched into a sync request at most every 5 seconds while the person types, and the batch is sent when the interval elapses or the person stops for 2 seconds.
  - 2. A random jitter of up to 2 seconds is added to each batch send.
  - 3. The server sees a batch count and a time, which is still informative over a long period, and the entry says so rather than claiming otherwise.
  - 4. A person who is offline accumulates writes and sends them on reconnect, which produces a burst the server can see.
  - 5. The app does not add cover traffic, because the cost would fall on the person's battery and data plan for a small gain.
  - 6. The batching interval is measured from the last send and is not reset by each keystroke.
- **Data:** no table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/sync.ts` (new or existing).
- **Dependencies:** ENC-160, ENC-078, ENC-008.
- **Acceptance:**
  - [x] 5 second batching with a 2 second idle flush.
  - [x] Up to 2 seconds of jitter.
  - [x] The remaining inference is stated.
  - [x] Offline bursts are admitted.
  - [x] No cover traffic and the reason is given.
  - [x] The interval is not reset per keystroke.
- **Test plan:** unit tests on the batching timer, manual script (type and watch request times).
- **Sources:** our design.
- **Baseline:** AS-BUILT as rules in `packages/core/src/vault/sync.ts`: `shouldSendBatch` (interval from the last send, idle flush, no reset on a keystroke), `jitterMs`, `onReconnect`, and the two sentences `REMAINING_INFERENCE_KEY` and `NO_COVER_TRAFFIC_KEY`, all unit tested and shown on `/settings/vault-metadata`. It is wired: `apps/web/src/lib/sync-batcher.ts` sends through `shouldSendBatch` with jitter, and the cloud sync action in `AppShell` requests through it, so a burst of triggers becomes one request no more often than the interval (two tests, including the interval and coalescing cases). Still open: autosave writes still go straight to their own route; only the sync action is batched.
- **Arabic and RTL:** No interface text.

### ENC-163 Device and item identifiers

- **Parent / sub-features:** children ENC-163.1 (ids), ENC-163.2 (no meaning), ENC-163.3 (stability)
- **What it does:** Item ids are random and carry no ordering, kind or owner information, and device ids are opaque to everyone but the owner's device list.
- **Rules and edge cases:**
  - 1. Item ids are 128-bit random values encoded in base64url, with no timestamp and no sequence.
  - 2. An id never encodes the workspace, the kind or the parent item, so an id alone reveals nothing.
  - 3. Ids are stable across sync and restore, which is why they can appear in links and in audit events.
  - 4. Device ids are random per device and are shown to the person as a short fingerprint (ENC-028), not as the raw id.
  - 5. A restore that brings ids from a backup keeps them, and a collision with an existing id is a hard error rather than a merge.
  - 6. A test asserts that generating 10,000 ids produces no duplicates and no id whose first bytes correlate with creation time.
- **Data:** vault tables, `devices`.
- **API and events:** none.
- **UI:** The device fingerprint.
- **Repo placement:** `packages/core/src/vault/ids.ts` (new).
- **Dependencies:** ENC-160, ENC-028, ENC-053.
- **Acceptance:**
  - [x] 128-bit random ids in base64url.
  - [x] No encoded meaning.
  - [x] Stable across sync and restore.
  - [x] Device ids shown as a fingerprint.
  - [x] Collisions are hard errors.
  - [x] The 10,000 id test exists.
- **Test plan:** the id test in CI, manual script (restore a backup twice).
- **Sources:** our design.
- **Baseline:** AS-BUILT in `packages/core/src/vault/ids.ts`: `newItemId` (16 random bytes, base64url, 22 characters, no timestamp or sequence), `deviceFingerprint` (two groups of four, uppercase, never the raw id) and `assertNoCollisions` (a hard error). The 10,000-id test asserts no duplicates, the charset and that the generated order is not sorted. Stability across sync and restore follows from the id being random and stored, not derived. It is wired: `packages/db/src/repos/vault.ts` creates vault files and canvases with `newItemId`, so a new item's id carries no creation time (the vault repo tests pass on the 22-character base64url ids). Still open: pages, blocks and other tables keep their existing ids until their writers switch.
- **Arabic and RTL:** The fingerprint is Latin characters shown in a fixed-width style.

### ENC-164 No plaintext in error and telemetry paths

- **Parent / sub-features:** children ENC-164.1 (paths), ENC-164.2 (sampling), ENC-164.3 (review)
- **What it does:** Telemetry, crash reports and performance traces are checked as a group for plaintext, because each is a separate way content can leave the device.
- **Rules and edge cases:**
  - 1. Paths covered: performance traces, crash reports, the diagnostic log, and any analytics event.
  - 2. Performance traces record span names and durations only, and a span that would include a payload is not created.
  - 3. Crash reports are off by default (PRM-058) and redacted when on, and the redaction list includes item ids, titles and any base64 longer than 40 characters.
  - 4. Analytics events for vault actions carry the action name and no item id.
  - 5. A quarterly review samples one trace, one crash report and 50 analytics events and checks them against the allowed field list.
  - 6. A failure in the review produces a fix and a re-sample of the same size.
- **Data:** no table.
- **API and events:** none.
- **UI:** `/settings/telemetry` shows the four paths, what each may carry, the crash redaction list and the quarterly sample.
- **Repo placement:** `packages/core/src/logging/scrub.ts` (new).
- **Dependencies:** ENC-160, ENC-144, PRM-058.
- **Acceptance:**
  - [x] Four paths are covered.
  - [x] Traces carry names and durations only.
  - [x] Crash redaction includes three item kinds.
  - [x] Analytics carry no item id.
  - [x] The quarterly sample is defined.
  - [x] A failure triggers a fix and re-sample.
- **Test plan:** unit test on the scrub list, manual script (read a sampled trace).
- **Baseline:** AS-BUILT as rules in `packages/core/src/logging/scrub.ts`: `traceSpan` (a name and a duration, nothing else), `vaultAnalyticsEvent` (the action name alone), `redactCrashText` (long base64, known item ids and known titles replaced), `CRASH_REDACTION_RULES`, `QUARTERLY_SAMPLE` (one trace, one crash report, fifty events) and `reviewSample`, which returns the fix list. `GET /api/telemetry/policy` and `/settings/telemetry` show the four paths and the lists. Six core tests, one API test. Still open: no telemetry sender calls these yet, so the first sender must build its payload through them.
- **Sources:** our design.
- **Baseline:** `[ ]` no telemetry path exists for the vault.
- **Arabic and RTL:** No interface text.

### ENC-165 Counts and lists

- **Parent / sub-features:** children ENC-165.1 (list endpoints), ENC-165.2 (paging), ENC-165.3 (statement)
- **What it does:** A list endpoint reveals the number of items, which is unavoidable, and the app avoids extra endpoints that would reveal more, such as a count by kind.
- **Rules and edge cases:**
  - 1. The list endpoint returns items with an opaque cursor and no total count, so a client cannot ask "how many".
  - 2. Paging is by cursor and page size, and the last page has no total either.
  - 3. There is no endpoint that groups by kind, since kind lives in the ciphertext.
  - 4. The number of items is still inferable by paging through, and the security note says so.
  - 5. A client that needs a count computes it locally after decrypting.
  - 6. A test asserts that no vault list route returns a total field.
- **Data:** no table.
- **API and events:** the list route shape.
- **UI:** Local counts only.
- **Repo placement:** `packages/core/src/vault/list.ts`, tests `packages/core/tests/vault-list-shape.test.ts` (new).
- **Dependencies:** ENC-160, ENC-125, ENC-033.
- **Acceptance:**
  - [ ] Cursor paging with no total.
  - [ ] No last-page total.
  - [ ] No group-by-kind endpoint.
  - [ ] The inference is stated.
  - [ ] Counts are local.
  - [ ] The shape test exists.
- **Test plan:** the shape test in CI, manual script (page through a fixture vault).
- **Sources:** our design.
- **Baseline:** `[ ]` the list route returns a total today.
- **Arabic and RTL:** Local counts use the app's digit style.

### ENC-166 Compressed content and length

- **Parent / sub-features:** children ENC-166.1 (order), ENC-166.2 (ratio), ENC-166.3 (small items)
- **What it does:** Compression happens before encryption, and the app does not compress small items where the ratio would leak structure.
- **Rules and edge cases:**
  - 1. Order is compress, then pad, then encrypt. Compressing ciphertext achieves nothing, and compressing after padding achieves nothing either, because the padding filler is random (rule 3).
  - 2. Items below 512 bytes are not compressed, because a compression ratio on a tiny payload is a stronger hint than the size saving is worth.
  - 3. Compression is applied to the plaintext, before padding. Padding follows compression and still governs the final stored size. The reason is written down because an earlier draft of this entry had it the other way: the filler is random, so compressing after padding compresses noise and cannot shrink a single byte, which made the whole entry a no-op.
  - 4. A compressed payload that is larger than the input is stored uncompressed, and a flag inside the payload says which was used.
  - 5. The flag is inside the ciphertext, so the server cannot tell compressed from uncompressed.
  - 6. A test asserts the stored size falls inside the bucket for both paths.
- **Data:** vault tables.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/padding.ts`.
- **Dependencies:** ENC-161, ENC-032.
- **Acceptance:**
  - [x] Compress, then pad, then encrypt.
  - [x] No compression below 512 bytes.
  - [x] Compression precedes padding, and a compressible body is measurably smaller after the path.
  - [x] Larger-than-input results are stored raw.
  - [x] The flag is inside the ciphertext.
  - [x] The size test exists.
- **Test plan:** the size test in CI, manual script (encrypt a repetitive and a random payload).
- **Sources:** our design.
- **Baseline:** `[x]` in `packages/core/src/vault/padding.ts`: `payloadOrder` (compress, pad, encrypt), `compressDecision` (no compression below 512 bytes, and a payload that grew is stored raw), `compressThenPad` (compress the plaintext, write a two-byte header of version then flag, then pad), `readPayload` (checks the version, then reads the flag and returns the payload it describes, and refuses a body with no version), `PAYLOAD_VERSION` and `PAYLOAD_HEADER_BYTES`, `payloadFlag` and `storedSizeInBucket`; eight tests in `tests/vault-padding-compression.test.ts`. The behavioural test compresses a body over 4 KiB with a real deflate, asserts the stored bucket is smaller than the uncompressed bucket, and inflates the result back to the original bytes. Two more tests pin the stored layout (version then flag) and refuse a body built by the previous header-less producer rather than reading its first plaintext byte as a flag. `[~]` nothing calls `compressThenPad` on the write path yet: the vault writer still pads and encrypts, so the order is policy until it is wired.
- **Arabic and RTL:** No interface text.

### ENC-167 Presence is not derived from vault activity

- **Parent / sub-features:** children ENC-167.1 (no presence), ENC-167.2 (sync), ENC-167.3 (check)
- **What it does:** Vault activity never feeds presence, streaks or any other signal another person can see, because the vault is single person and presence would leak use.
- **Rules and edge cases:**
  - 1. Vault writes do not update `online_prefs.share_presence` or any presence field.
  - 2. Sync of vault data does not mark the person as active in a workspace.
  - 3. The stats and streaks surfaces (PRM-053) never include vault activity.
  - 4. A person's own local activity log (ENC-038) is the only place vault activity appears.
  - 5. A test asserts that the vault write path touches no presence table.
  - 6. A future feature that wants to show vault usage to the person themselves must read the local log, not a server field.
- **Data:** `online_prefs` (existing), `vault_access_log`.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/vault/write.ts`, tests `packages/core/tests/vault-no-presence.test.ts` (new).
- **Dependencies:** ENC-160, PRM-038, PRM-053.
- **Acceptance:**
  - [ ] No presence update on vault writes.
  - [ ] Sync does not mark activity.
  - [ ] Stats exclude vault activity.
  - [ ] Only the local log records it.
  - [ ] The presence test exists.
  - [ ] Self-facing usage reads the local log.
- **Test plan:** the presence test in CI, manual script (write a vault item and check presence).
- **Sources:** our design; `online_prefs.share_presence` in the schema is the field this entry keeps untouched.
- **Baseline:** `[ ]` presence is not written from the vault today, and this entry keeps it that way.
- **Arabic and RTL:** No interface text.

### ENC-168 Attachment names

- **Parent / sub-features:** children ENC-168.1 (name inside), ENC-168.2 (type), ENC-168.3 (limits)
- **What it does:** An encrypted attachment keeps its file name and type inside the ciphertext, and the stored object has an opaque name.
- **Rules and edge cases:**
  - 1. The stored object key is a random id, and the file name, MIME type and size live in the encrypted metadata.
  - 2. The server stores a size and a content hash for integrity, and the entry states that both are visible.
  - 3. The download response sets a generic content type and the app names the file on save, so the browser does not receive the real type from the server.
  - 4. A file whose type cannot be determined locally is stored with the generic type and opened with a warning.
  - 5. Attachment size counts toward the same 1 MiB part limit as items, with parts stored separately.
  - 6. A test asserts the object key contains no substring of the original file name.
- **Data:** `vault_attachments` (new): `id`, `item_id`, `object_key`, `size`, `hash`, `created_at`.
- **API and events:** download route returns the blob with a generic type.
- **UI:** The local save name.
- **Repo placement:** `packages/core/src/vault/attachments.ts` (new).
- **Dependencies:** ENC-071, ENC-161, ENC-164.
- **Acceptance:**
  - [ ] Object keys are random.
  - [ ] Name, type and size are encrypted.
  - [ ] Size and hash are stated as visible.
  - [ ] Downloads use a generic type.
  - [ ] Parts follow the 1 MiB rule.
  - [ ] The key test exists.
- **Test plan:** the key test in CI, manual script (upload and download an attachment).
- **Sources:** our design.
- **Baseline:** `[ ]` no attachment table.
- **Arabic and RTL:** Saved names keep their own direction, and the generic type is not shown to the person.

### ENC-169 Metadata review for new vault features

- **Parent / sub-features:** children ENC-169.1 (questions), ENC-169.2 (record), ENC-169.3 (test)
- **What it does:** A new vault feature answers a fixed set of metadata questions before it ships, because metadata is where encryption quietly leaks.
- **Rules and edge cases:**
  - 1. Questions: what new rows does it write, what columns are plaintext, what does a row count reveal, what does a size reveal, what does a timing reveal, and what does a list endpoint expose.
  - 2. Each answer is written in the feature's entry under a `Metadata` line, and a blank answer is a review failure.
  - 3. A plaintext column needs a justification that names what would break without it.
  - 4. The checklist is part of the review for any change touching a vault table.
  - 5. A documentation test asserts that every entry in this folder that introduces a table has a `Metadata` line.
  - 6. The checklist is reviewed with ENC-160 when the inference list changes.
- **Data:** no table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** this file, `.github/pull_request_template.md`, tests `docs/product-spec/tests/metadata-lines.test.mjs` (new).
- **Dependencies:** ENC-160, ENC-088, ENC-089.
- **Acceptance:**
  - [ ] Six questions.
  - [ ] Every new feature entry carries a Metadata line.
  - [ ] Plaintext columns need a justification.
  - [ ] The checklist is in the review template.
  - [ ] The documentation test exists.
  - [ ] The checklist is reviewed with the inference list.
- **Test plan:** the documentation test in CI, manual script (add a table without the line and watch the test fail).
- **Sources:** our design.
- **Baseline:** `[ ]` no metadata review.
- **Arabic and RTL:** No interface text.
