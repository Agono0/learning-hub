# 26. Local sync: wire format edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per wire-format failure mode. Basics live in 29-wire-format (LSYN-068..070); these entries cover versioning on the wire, corruption, compression boundaries and forward compatibility.

### LSYN-195 Frame corruption detection

- **Parent / sub-features:** 29-wire-format.
- **What it does:** Corrupted bytes on the wire.
- **Rules and edge cases:**
  1. Every frame carries a checksum; failures drop the frame and count (aligns with LSYN-070 error codes) (new rule).
  2. Repeated corruption (proposal: 3 bad frames in a session) ends the session with a typed error (new rule).
  3. TLS integrity is the primary defense; the checksum catches implementation bugs (aligns with LSYN-134) (new rule).
  4. Corruption events feed LSYN-133 metrics (new rule).
- **Data:** Corruption counters.
- **API and events:** Typed corruption error.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/wire.ts` (`new`).
- **Dependencies:** LSYN-070, LSYN-133, LSYN-134.
- **Acceptance:**
  - [ ] Corruption never produces bad data.
- **Test plan:** Bit-flip injection tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-196 Unknown message types

- **Parent / sub-features:** 19-protocol-versioning.
- **What it does:** Newer peers sending unknown frames.
- **Rules and edge cases:**
  1. Unknown message types skip cleanly; the session continues (aligns with 19-protocol-versioning) (new rule).
  2. Unknown types count per session for diagnostics (new rule).
  3. A required-behavior message carries a flag; unknown required messages fail the session with a version error (new rule).
  4. Version negotiation happens before any typed exchange (aligns with LSYN-196 rule 3) (new rule).
- **Data:** Unknown-type counters.
- **API and events:** Version error.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/wire.ts` (`new`).
- **Dependencies:** LSYN-195.
- **Acceptance:**
  - [ ] Mixed-version sessions degrade safely.
- **Test plan:** Mixed-version matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-197 Compression boundary cases

- **Parent / sub-features:** LSYN-068.
- **What it does:** Compression making things bigger or failing.
- **Rules and edge cases:**
  1. Payloads that compress poorly send uncompressed with a flag (aligns with LSYN-068) (new rule).
  2. Decompression failures fail the frame per LSYN-195 corruption rules (new rule).
  3. Decompressed size limits (proposal: 10x compressed size, capped) prevent expansion bombs (new rule).
  4. Compression algorithm is negotiated per session (aligns with LSYN-196 negotiation) (new rule).
- **Data:** Negotiated algorithm.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/wire.ts` (`new`).
- **Dependencies:** LSYN-068, LSYN-195, LSYN-196.
- **Acceptance:**
  - [ ] Compression never expands unboundedly.
- **Test plan:** Expansion-bomb tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-198 Chunk size adaptation on the wire

- **Parent / sub-features:** LSYN-069.
- **What it does:** Picking chunk sizes per link.
- **Rules and edge cases:**
  1. Chunk size starts conservative (proposal: 64KB) and adapts up on success (aligns with LSYN-069) (new rule).
  2. Loss or fragmentation drops the size per LSYN-129 (new rule).
  3. Maximum chunk size is a protocol constant both peers enforce (new rule).
  4. Adaptation decisions log for LSYN-133 metrics (new rule).
- **Data:** Chunk size state.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/transfer.ts` (`new`).
- **Dependencies:** LSYN-069, LSYN-129, LSYN-133.
- **Acceptance:**
  - [ ] Chunk sizing adapts without stalls.
- **Test plan:** Adaptation curve tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-199 Error code stability

- **Parent / sub-features:** LSYN-070.
- **What it does:** Error codes as a compatibility contract.
- **Rules and edge cases:**
  1. Error codes are append-only; meanings never change in place (aligns with LSYN-070) (new rule).
  2. Unknown codes from newer peers map to a generic failure with the raw code preserved in logs (new rule).
  3. Every code documents cause and user-facing behavior in the protocol notes (new rule).
  4. Codes group by class (transport, auth, data, version) for handling rules (new rule).
- **Data:** Error code table.
- **API and events:** Error codes.
- **UI:** Mapped messages.
- **Repo placement:** `packages/core/src/local-sync/wire.ts` (`new`).
- **Dependencies:** LSYN-070.
- **Acceptance:**
  - [ ] Old peers handle new codes gracefully.
- **Test plan:** Unknown-code injection.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Mapped messages localized.

### LSYN-200 Large message framing

- **Parent / sub-features:** LSYN-069.
- **What it does:** Messages larger than one chunk.
- **Rules and edge cases:**
  1. Large payloads frame as ordered chunk sequences with a manifest (aligns with LSYN-069) (new rule).
  2. Manifest loss restarts the sequence from the last checkpoint per LSYN-081 (new rule).
  3. Out-of-order delivery within a sequence buffers up to a bound (proposal: 8 chunks) (new rule).
  4. Buffer overflow ends the sequence with a typed error and resume support (new rule).
- **Data:** Sequence state.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/transfer.ts` (`new`).
- **Dependencies:** LSYN-069, LSYN-081.
- **Acceptance:**
  - [ ] Large messages survive reordering and loss.
- **Test plan:** Reordering injection tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-201 Wire format fuzzing

- **Parent / sub-features:** 20-testing-hooks.
- **What it does:** Hostile and malformed input testing.
- **Rules and edge cases:**
  1. The parser fuzzes with structured mutations of valid frames (aligns with 20-testing-hooks) (new rule).
  2. Parser panics or unbounded allocations are release blockers (new rule).
  3. Fuzz corpora live with the test suite and grow with every found issue (new rule).
  4. Parse errors map to LSYN-070 codes, never crashes (new rule).
- **Data:** Fuzz corpus.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/wire.ts` (`new`).
- **Dependencies:** LSYN-070.
- **Acceptance:**
  - [ ] No malformed input crashes the parser.
- **Test plan:** Fuzz CI runs.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-202 Forward compatibility discipline

- **Parent / sub-features:** 19-protocol-versioning.
- **What it does:** Writing format changes that old peers survive.
- **Rules and edge cases:**
  1. New fields are optional or carry defaults; required additions bump the protocol version (aligns with 19-protocol-versioning) (new rule).
  2. Reserved field ranges stay unused until allocated in the protocol notes (new rule).
  3. Format changes review against the mixed-version matrix before merge (new rule).
  4. Every format change documents upgrade and downgrade behavior (new rule).
- **Data:** Protocol notes.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/wire.ts` (`new`).
- **Dependencies:** LSYN-196.
- **Cross-references:** Overlapping but distinct: LSYN-250 cover the same scenario from their own edge-file angles; this entry is canonical for the general case (recorded in the duplicate-reconciliation pass).
- **Acceptance:**
  - [ ] Format changes never strand old peers.
- **Test plan:** Downgrade matrix tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
