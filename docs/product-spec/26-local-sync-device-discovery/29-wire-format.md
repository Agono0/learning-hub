# 26. Local sync: wire format details

**Status:** reachable - `packages/core/src/local-sync/chunks.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-chunks.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per wire-format concern. Chunk validation is LSYN-008; these entries define the encoding itself.

### LSYN-068 Encoding and compression

- **Parent / sub-features:** LSYN-008.
- **What it does:** How session payloads are encoded and compressed.
- **Rules and edge cases:**
  1. Session payloads use one documented binary or structured encoding chosen at implementation; the choice is recorded in this entry before any code ships (new rule; both sides must parse identically).
  2. Compression is applied per chunk only when it wins: chunks smaller than proposal 1 KB or already-compressed content (images, archives) are sent raw (new rule).
  3. The compression bit lives in the chunk header; a receiver that sees an unknown encoding or compression marker rejects the chunk per LSYN-008 (new rule).
  4. Encrypted payloads compress before encryption, never after; encrypted data does not compress (aligns with DISC-012).
- **Data:** None new.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/chunks.ts` (`new`).
- **Dependencies:** LSYN-008, DISC-012.
- **Acceptance:**
  - [ ] Compression-after-encryption never happens.
  - [ ] Unknown markers reject per LSYN-008.
- **Test plan:** Round-trip tests per content class.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-069 Chunk size limits

- **Parent / sub-features:** LSYN-068, LSYN-012.
- **What it does:** The size rules for chunks on each transport.
- **Rules and edge cases:**
  1. LAN chunk target proposal 256 KB, hard cap 1 MB; BLE chunks follow the negotiated MTU (LSYN-043) (proposal numbers).
  2. A single record larger than the cap splits across chunks with a reassembly manifest; a record never spans chunks mid-field (new rule).
  3. Receivers enforce the cap before allocation, protecting memory (aligns with LSYN-008 bounded validation).
  4. Chunk size adapts down on loss or failure bursts, never up mid-session (new rule).
- **Data:** Chunk manifest fields (`new`).
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/chunks.ts` (`new`).
- **Dependencies:** LSYN-008, LSYN-043, LSYN-068.
- **Acceptance:**
  - [ ] Oversized chunks are rejected pre-allocation.
  - [ ] Large records reassemble exactly.
- **Test plan:** Boundary-size tests; fuzz per LSYN-008.
- **Sources:** Sizes are proposals; BLE MTU basis `../research/local-discovery-sync-08.md` section 3.2 (unverified until measured).
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-070 Protocol error codes on the wire

- **Parent / sub-features:** LSYN-008, DISC-036.
- **What it does:** The machine-readable error codes a session can send.
- **Rules and edge cases:**
  1. Wire errors use a small closed set (proposal): `bad_chunk`, `bad_auth`, `out_of_scope`, `budget_exceeded`, `version_mismatch`, `busy`, `cancelled`; new codes require a spec change (new rule).
  2. A receiver that sees an unknown code treats it as `bad_chunk` and logs the raw value (new rule).
  3. Wire codes map to user-facing copy only through DISC-036 and LSYN-037; raw codes never reach the UI (aligns with LSYN-037 rule 2).
  4. Error frames carry no payload data beyond the code and the session ID (aligns with DISC-016 redaction).
- **Data:** Code enum in code (`new`).
- **API and events:** Error frames on the session.
- **UI:** None directly.
- **Repo placement:** `packages/core/src/local-sync/protocol.ts` (`new`).
- **Dependencies:** LSYN-008, DISC-036, LSYN-037.
- **Acceptance:**
  - [ ] Unknown codes degrade to `bad_chunk`.
  - [ ] No raw code reaches the UI.
- **Test plan:** Enum drift test; unknown-code injection.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Codes stay English.
