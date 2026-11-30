# 26. Wire format: second-round edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per wire-format failure mode beyond the first round. Basics live in 05-wire-format (LSYN-068, LSYN-069, LSYN-070, LSYN-195..202); these entries cover framing corruption, version negotiation and fuzzing discipline.

### LSYN-243 Frame corruption containment

- **Parent / sub-features:** LSYN-195.
- **What it does:** Corrupt bytes on the wire.
- **Rules and edge cases:**
  1. Corruption detection follows LSYN-195 with per-frame checksums (new rule).
  2. Corrupt frames drop and resync, never partially apply (aligns with LSYN-179 atomicity discipline) (new rule).
  3. Corruption rates feed transport metrics per LSYN-133 (new rule).
  4. Repeated corruption triggers transport fallback per LSYN-127 (new rule).
- **Data:** Frame records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/local-sync/` wire layer (`unknown`).
- **Dependencies:** LSYN-195, LSYN-133, LSYN-127.
- **Acceptance:**
  - [ ] Corrupt frames never apply partial state.
- **Test plan:** Corruption fuzzing per LSYN-201.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-244 Unknown message handling

- **Parent / sub-features:** LSYN-196.
- **What it does:** Messages from newer or older peers.
- **Rules and edge cases:**
  1. Unknown types skip per LSYN-196, never error the session (new rule).
  2. Unknown required fields fail the message, not the session (aligns with LSYN-202 discipline) (new rule).
  3. Skipped messages log with type codes only per LSYN-146 redaction rules (new rule).
  4. Negotiation failures follow DISC-147 (new rule).
- **Data:** Message records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/local-sync/` wire layer (`unknown`).
- **Dependencies:** LSYN-196, LSYN-202, LSYN-146, DISC-147.
- **Acceptance:**
  - [ ] Mixed versions never crash each other.
- **Test plan:** Version matrix per LSYN-046.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-245 Compression boundary discipline

- **Parent / sub-features:** LSYN-197, LSYN-068.
- **What it does:** Compressed frames at their limits.
- **Rules and edge cases:**
  1. Boundary cases follow LSYN-197 with bounded decompression (new rule).
  2. Compression bombs reject at a documented ratio (proposal: 100:1) (aligns with DISC-105 discipline) (new rule).
  3. Codec negotiation follows LSYN-068 with fallback to uncompressed (new rule).
  4. Incompressible payloads detect and send raw (new rule).
- **Data:** Frame records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/local-sync/` wire layer (`unknown`).
- **Dependencies:** LSYN-197, LSYN-068, DISC-105.
- **Acceptance:**
  - [ ] Compression never becomes an attack surface.
- **Test plan:** Compression fuzzing per LSYN-201.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-246 Adaptive chunk sizing

- **Parent / sub-features:** LSYN-198, LSYN-069.
- **What it does:** Chunk size tuning on the wire.
- **Rules and edge cases:**
  1. Adaptation follows LSYN-198 within the bounds of LSYN-069 (new rule).
  2. MTU problems follow LSYN-129 with floor chunk size documented (new rule).
  3. Adaptation changes mid-session never lose checkpoint state per LSYN-081 (new rule).
  4. Adaptation decisions log to metrics per LSYN-133 (new rule).
- **Data:** Chunk records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/local-sync/` wire layer (`unknown`).
- **Dependencies:** LSYN-198, LSYN-069, LSYN-129, LSYN-081, LSYN-133.
- **Acceptance:**
  - [ ] Chunk adaptation never loses data.
- **Test plan:** Network simulation per LSYN-049.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-247 Error code stability guarantees

- **Parent / sub-features:** LSYN-199, LSYN-070.
- **What it does:** Error codes as a contract.
- **Rules and edge cases:**
  1. Error codes never change meaning once shipped per LSYN-199 (new rule).
  2. New codes append, never reuse retired values (aligns with LSYN-070 catalog) (new rule).
  3. Unknown codes map to a generic failure per LSYN-244 rules (new rule).
  4. The error catalog documents user-facing text per code per LSYN-009 (new rule).
- **Data:** Error catalog.
- **API and events:** None.
- **UI:** Error surfaces.
- **Repo placement:** `packages/local-sync/` wire layer (`unknown`).
- **Dependencies:** LSYN-199, LSYN-070, LSYN-244, LSYN-009.
- **Acceptance:**
  - [ ] Error codes are a stable contract.
- **Test plan:** Catalog audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Error text localized.

### LSYN-248 Large message framing rules

- **Parent / sub-features:** LSYN-200.
- **What it does:** Messages that span many frames.
- **Rules and edge cases:**
  1. Framing follows LSYN-200 with explicit length prefixes (new rule).
  2. Partial large messages checkpoint per LSYN-081 (new rule).
  3. Oversized one-shot payloads follow LSYN-159 limits (new rule).
  4. Framing errors abort the message, never the session per LSYN-243 rules (new rule).
- **Data:** Message records.
- **API and events:** None.
- **UI:** Transfer progress.
- **Repo placement:** `packages/local-sync/` wire layer (`unknown`).
- **Dependencies:** LSYN-200, LSYN-081, LSYN-159, LSYN-243.
- **Acceptance:**
  - [ ] Large messages survive interruption.
- **Test plan:** Interruption matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Progress localized.

### LSYN-249 Fuzzing discipline

- **Parent / sub-features:** LSYN-201.
- **What it does:** Continuous hostile-input testing.
- **Rules and edge cases:**
  1. Fuzz corpus covers every message type per LSYN-201 (new rule).
  2. New message types ship with corpus entries (aligns with LSYN-202 discipline) (new rule).
  3. Fuzz crashes block release per the gates in DISC-292-class release testing (new rule).
  4. Corpus regression runs in CI on every wire change (new rule).
- **Data:** Fuzz corpus.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/local-sync/` test layer (`unknown`).
- **Dependencies:** LSYN-201, LSYN-202, DISC-292.
- **Acceptance:**
  - [ ] No wire change ships unfuzzed.
- **Test plan:** CI fuzz gates.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-250 Forward compatibility discipline

- **Parent / sub-features:** LSYN-202.
- **What it does:** Old code reading new data.
- **Rules and edge cases:**
  1. New fields are always optional per LSYN-202 (new rule).
  2. Removed fields deprecate across two releases before removal (proposal) (new rule).
  3. Floor bumps follow DISC-144 with messaging per DISC-149 (new rule).
  4. Compatibility tests run across supported version pairs per LSYN-046 (new rule).
- **Data:** Schema records.
- **API and events:** None.
- **UI:** Upgrade messaging.
- **Repo placement:** `packages/local-sync/` wire layer (`unknown`).
- **Dependencies:** LSYN-202, DISC-144, DISC-149, LSYN-046.
- **Cross-references:** Overlapping but distinct: LSYN-202 is canonical for the general case; this entry records its own edge-file angle.
- **Acceptance:**
  - [ ] Old peers never break on new data.
- **Test plan:** Version-pair matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Messaging localized.
