# 74.3 Wire errors, chunks and the manifest (AS BUILT)

Header: read at `origin/main` `26a792f0`. Files: `packages/core/src/local-sync/protocol.ts` (91 lines), `chunks.ts` (286), `manifest-adapter.ts` (174). Nothing was run.

### LSA-301 Wire error frames

- **Status:** AS BUILT.
- **Parent / sub-features:** LSA. Intent LSYN-070.
- **What it does:** The closed set of codes one device may send another, and the frame that carries one.
- **Rules and edge cases:**
  1. The set is `bad_chunk`, `bad_auth`, `out_of_scope`, `budget_exceeded`, `version_mismatch`, `busy`, `cancelled`. Codes are English identifiers.
  2. An unknown incoming code normalizes to `bad_chunk` and the raw value is reported separately.
  3. An error frame carries exactly `{type, sessionId, code}`. Extra incoming fields are dropped on decode; encoding a code outside the set is refused.
  4. A malformed frame decodes to null.
- **Data:** frame shape only.
- **API and events:** wire frames; no HTTP route consumes them yet.
- **UI:** none.
- **Repo placement:** `protocol.ts`; tests `local-sync-protocol.test.ts`.
- **Dependencies:** none.
- **Acceptance:**
  - [x] The set is exactly the documented one, so drift fails (test "is exactly the documented closed set, English codes (drift fails this test)").
  - [x] Unknown codes degrade to `bad_chunk` (test "degrades an unknown code to bad_chunk and reports the raw value").
  - [x] Extra payload fields are dropped (test "normalizes an unknown incoming code and drops any extra payload fields").
  - [x] Malformed frames give null (test "returns null for malformed frames").
- **Test plan:** eight `it` blocks in `local-sync-protocol.test.ts`.
- **Sources:** repo, `protocol.ts`.
- **Baseline:** [x].
- **Arabic and RTL:** not applicable.

### LSA-302 Chunk header, size gate and checksum

- **Status:** AS BUILT.
- **Parent / sub-features:** LSA. Intent LSYN-068, LSYN-069.
- **What it does:** Validates a chunk header and payload before allocating memory for either.
- **Rules and edge cases:**
  1. Constants: `LAN_CHUNK_TARGET_BYTES` 256 KiB, `LAN_CHUNK_CAP_BYTES` 1 MiB, `COMPRESSION_MIN_BYTES` 1024, `ADAPTIVE_CHUNK_FLOOR_BYTES` 16 KiB. The sizes are spec proposals, not measured.
  2. A header has `sessionId` (non-empty), `index`, `recordIndex`, `recordOffset`, `plainLength` (non-negative integers), `encoding` (`identity` or `gzip`), `byteLength`, `sha256` (64 lowercase hex).
  3. `validateChunkHeader` rejects a non-object, an empty session id, a non-integer or negative field, an unknown encoding marker, a malformed checksum, and `byteLength` or `plainLength` outside 0 to 1 MiB. Every rejection is a `ChunkError` with code `bad_chunk`.
  4. `verifyAndDecodeChunk` checks the cap, then that the payload length equals `byteLength`, then the SHA-256 of the wire bytes, and only then decompresses a `gzip` payload. A tampered payload never reaches the decompressor.
  5. `sha256HexBytes` uses Web Crypto and throws a plain Error when it is missing.
  6. `plainLength` bounds the decode buffer, but the decompressor does not enforce it: a `gzip` payload that expands past `plainLength` is only caught by the later slice length check in LSA-303. A decompression-size cap is NOT BUILT.
- **Data:** `ChunkHeader`, `ChunkError`.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `chunks.ts`; tests `local-sync-chunks.test.ts`.
- **Dependencies:** `./protocol`.
- **Acceptance:**
  - [x] An unknown marker is `bad_chunk` (test "rejects an unknown encoding marker as bad_chunk").
  - [x] An oversized chunk is refused before allocation (test "rejects an oversized chunk before allocation").
  - [x] A checksum mismatch is refused before decoding (test "rejects a payload whose checksum does not match before decoding").
  - [x] The markers are exactly the two documented ones (test "exposes exactly the documented markers").
  - [ ] A gzip payload that expands beyond `plainLength` is rejected before the full buffer exists (rule 6, no test).
- **Test plan:** the tests above plus a new test for rule 6 once the decompressor is capped.
- **Sources:** repo, `chunks.ts` read in full.
- **Baseline:** [x] except rule 6 [ ].
- **Arabic and RTL:** not applicable.

### LSA-303 Compression, splitting and reassembly

- **Status:** AS BUILT.
- **Parent / sub-features:** LSA. Intent LSYN-068, LSYN-069.
- **What it does:** Turns records into chunks and back.
- **Rules and edge cases:**
  1. `prepareChunkPayload` gzips only when the input is at least 1024 bytes, the caller did not mark it already compressed, and the gzip output is strictly smaller; otherwise the payload is the plaintext with encoding `identity`.
  2. Compression runs on plaintext. Encryption is applied by the caller afterwards, never before.
  3. `splitRecords(sessionId, records, {targetBytes?, alreadyCompressed?})` puts exactly one slice of one record in each chunk, in record order, with a running `index`. The target must be an integer from 1 to the cap, else `bad_chunk`. A zero-length record yields one empty chunk.
  4. Each header's `byteLength` and `sha256` describe the wire payload; `plainLength` and `recordOffset` describe the plaintext slice. A payload above the cap after packing throws.
  5. `reassembleRecord(slices)` sorts by `recordOffset`, requires the first offset to be 0 and each next offset to equal the running total, and requires each decoded slice length to equal `plainLength`; a gap, an overlap or a length mismatch is `bad_chunk`.
  6. `AdaptiveChunkSizer(initial = 256 KiB)` accepts 16 KiB to 1 MiB, else `bad_chunk`. `recordFailures(n)` halves the target once per failure, floored at 16 KiB, and never raises it. A new session builds a new sizer.
  7. A BLE caller passes its negotiated MTU as `targetBytes`; no BLE transport exists yet (LSA-405).
- **Data:** `PackedChunks {headers, payloads}`.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `chunks.ts`; tests `local-sync-chunks.test.ts`.
- **Dependencies:** LSA-302.
- **Acceptance:**
  - [x] Under 1 KB stays raw; compressible large data compresses; incompressible stays raw; marked data is never compressed (four tests on `prepareChunkPayload`).
  - [x] Sizes cap-1, cap and cap+1 round-trip (test "round-trips records at the boundary sizes cap-1, cap and cap+1").
  - [x] A large record splits with contiguous offsets, one slice per chunk, with a BLE-sized target (tests "splits a large record across chunks with contiguous offsets", "keeps one record slice per chunk and honors a BLE-sized target").
  - [x] A target above the cap is refused (test "rejects a target above the hard cap").
  - [x] A gap in offsets is refused on reassembly (test "rejects reassembly with a gap in the offsets").
  - [x] The sizer shrinks and never grows (test "shrinks on failure bursts and never grows within a session").
- **Test plan:** fifteen `it` blocks in `local-sync-chunks.test.ts`.
- **Sources:** repo, `chunks.ts`.
- **Baseline:** [x].
- **Arabic and RTL:** not applicable, bytes only.

### LSA-304 The session manifest

- **Status:** AS BUILT.
- **Parent / sub-features:** LSA. Intent LSYN-004 rule 4, LSYN-069.
- **What it does:** Describes a whole transfer so a receiver can validate it before reading any payload, and so a resumed session can skip what landed.
- **Rules and edge cases:**
  1. Shape: `{v: 1, sessionId, records: [{index, byteLength, sha256}], chunks: [{index, recordIndex, recordOffset, plainLength, encoding, byteLength, sha256}]}`. Chunk sizes are capped at 1 MiB in the schema.
  2. `buildSessionManifest` packs records with `splitRecords`, hashes each record's plaintext, and validates its own output before returning it along with the payloads aligned to `manifest.chunks`.
  3. `validateSessionManifest` fails with `bad_chunk` on a schema error (first issue message), non-contiguous record or chunk indexes, a chunk that points at an unknown record, a record with no chunks, a gap or overlap in a record's slices, or slices whose total differs from the record's `byteLength`.
  4. `diffManifestForResume(manifest, landedSha256Set)` returns the chunks whose wire checksum is not in the landed set, in manifest order.
  5. Resume matches on wire checksum only, so two chunks with identical payloads count as landed together; this is safe because identical bytes are interchangeable.
  6. There is no manifest signature or session-key binding in this module: authenticity comes from the paired channel (LSA-402).
- **Data:** `SessionManifest`, `RecordManifestEntry`, `ChunkManifestEntry`.
- **API and events:** none; `LanTransport` carries the manifest.
- **UI:** none.
- **Repo placement:** `manifest-adapter.ts`; tests `local-sync-manifest-adapter.test.ts`.
- **Dependencies:** LSA-302, LSA-303, zod.
- **Acceptance:**
  - [x] A built manifest validates and matches plaintext checksums (test "produces a manifest that validates and matches the plaintext checksums").
  - [x] An unknown marker, an oversized chunk, non-contiguous coverage, an unknown record reference and a wrong shape are each rejected (five tests).
  - [x] Landed chunks are skipped, nothing landed returns everything, all landed returns nothing (two tests).
- **Test plan:** nine `it` blocks in `local-sync-manifest-adapter.test.ts`.
- **Sources:** repo, `manifest-adapter.ts` read in full.
- **Baseline:** [x].
- **Arabic and RTL:** not applicable.
