# 26. Pairing: second-round edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per pairing failure mode beyond the first round. Basics live in 02-pairing (DISC-031, DISC-032, DISC-033, DISC-040, DISC-041, DISC-043); these entries cover ceremony races, abuse resistance, accessibility and recovery paths.

### DISC-324 Ceremony race resolution

- **Parent / sub-features:** DISC-123, DISC-125.
- **What it does:** Two ceremonies colliding.
- **Rules and edge cases:**
  1. Simultaneous attempts resolve per DISC-123 with a deterministic winner (new rule).
  2. Duplicate requests dedupe per DISC-125, never double-prompt (new rule).
  3. Losing ceremonies cancel with a clear reason, never hang (aligns with DISC-036 failure states) (new rule).
  4. Race outcomes log per LSYN-039 (new rule).
- **Data:** Ceremony records.
- **API and events:** None.
- **UI:** Pairing sheet.
- **Repo placement:** `packages/local-sync/` pairing layer (`unknown`).
- **Dependencies:** DISC-123, DISC-125, DISC-036, LSYN-039.
- **Acceptance:**
  - [ ] Colliding ceremonies resolve cleanly.
- **Test plan:** Race simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Sheet localized.

### DISC-325 Pairing abuse resistance

- **Parent / sub-features:** DISC-079, DISC-140.
- **What it does:** Strangers attempting to pair.
- **Rules and edge cases:**
  1. Unsolicited requests follow DISC-140 with per-source budgets per DISC-063 (new rule).
  2. Link abuse resistance follows DISC-079 (new rule).
  3. Attempt abuse follows LSYN-221 rate limits (new rule).
  4. Physical-access risk during pairing follows DISC-141 guidance (new rule).
- **Data:** Attempt records.
- **API and events:** None.
- **UI:** Pairing prompts.
- **Repo placement:** `packages/local-sync/` pairing layer (`unknown`).
- **Dependencies:** DISC-079, DISC-140, DISC-063, LSYN-221, DISC-141.
- **Acceptance:**
  - [ ] Attackers cannot spam pairing.
- **Test plan:** Abuse simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Prompts localized.

### DISC-326 Manual code entry hardening

- **Parent / sub-features:** DISC-121, DISC-032.
- **What it does:** Humans typing codes wrong.
- **Rules and edge cases:**
  1. Entry errors follow DISC-121 with attempts bounded per DISC-032 (new rule).
  2. Ambiguous characters never appear in codes (aligns with DISC-032 format) (new rule).
  3. Entry timeout follows DISC-122 ceremony timeout rules (new rule).
  4. Failed entries never leak which part was wrong (aligns with LSYN-014 privacy floor) (new rule).
- **Data:** Code records.
- **API and events:** None.
- **UI:** Code entry.
- **Repo placement:** `packages/local-sync/` pairing layer (`unknown`).
- **Dependencies:** DISC-121, DISC-032, DISC-122, LSYN-014.
- **Acceptance:**
  - [ ] Code entry is forgiving but bounded.
- **Test plan:** Entry matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Entry UI localized.

### DISC-327 Accessible pairing deep rules

- **Parent / sub-features:** DISC-127.
- **What it does:** Pairing without sight or fine motor control.
- **Rules and edge cases:**
  1. Every pairing step works by screen reader per DISC-127 (new rule).
  2. QR alternatives (code entry, link) always exist per DISC-078 (new rule).
  3. Timeouts extend under accessibility settings (proposal: 2x) (aligns with PLAT-495-class rules) (new rule).
  4. Pairing confirmations never rely on color alone (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Pairing flow.
- **Repo placement:** `packages/local-sync/` pairing layer (`unknown`).
- **Dependencies:** DISC-127, DISC-078, PLAT-495.
- **Acceptance:**
  - [ ] Pairing is fully accessible.
- **Test plan:** Screen-reader matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Flow localized, mirrors RTL.

### DISC-328 Pairing under clock skew

- **Parent / sub-features:** DISC-090, DISC-092.
- **What it does:** Devices disagreeing about time.
- **Rules and edge cases:**
  1. Skew detection follows DISC-090 during every ceremony (new rule).
  2. Token expiry under skew follows DISC-092 (new rule).
  3. Skewed devices get user-facing guidance per LSYN-088 (new rule).
  4. Skew anomalies feed the signal rules in DISC-107 (new rule).
- **Data:** Skew records.
- **API and events:** None.
- **UI:** Skew messaging.
- **Repo placement:** `packages/local-sync/` pairing layer (`unknown`).
- **Dependencies:** DISC-090, DISC-092, LSYN-088, DISC-107.
- **Acceptance:**
  - [ ] Skew never causes silent pairing failure.
- **Test plan:** Skew simulation per LSYN-048.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Messaging localized.

### DISC-329 Locked-vault pairing rules

- **Parent / sub-features:** DISC-126.
- **What it does:** Pairing while the vault is locked.
- **Rules and edge cases:**
  1. Pairing while locked follows DISC-126: identity exchange allowed, data exchange never (new rule).
  2. Post-unlock completion resumes the ceremony per LSYN-099-class catch-up rules (new rule).
  3. Locked-pairing attempts time out per DISC-122 (new rule).
  4. Key rotation during pairing follows LSYN-107 (new rule).
- **Data:** Ceremony records.
- **API and events:** None.
- **UI:** Lock states.
- **Repo placement:** `packages/local-sync/` pairing layer (`unknown`).
- **Dependencies:** DISC-126, LSYN-099, DISC-122, LSYN-107.
- **Acceptance:**
  - [ ] Locked vaults never block identity setup unsafely.
- **Test plan:** Lock-state matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** States localized.

### DISC-330 Peer crash recovery during pairing

- **Parent / sub-features:** DISC-102.
- **What it does:** The other device dying mid-ceremony.
- **Rules and edge cases:**
  1. Peer crashes detect within a bound per DISC-102 (proposal: 10s) (new rule).
  2. Partial ceremonies roll back cleanly, never leave half-paired state (aligns with LSYN-179 atomicity rules) (new rule).
  3. Retry offers with the same or a fresh code per DISC-032 expiry rules (new rule).
  4. Crash frequency feeds support diagnostics per LSYN-174 (new rule).
- **Data:** Ceremony records.
- **API and events:** None.
- **UI:** Failure states.
- **Repo placement:** `packages/local-sync/` pairing layer (`unknown`).
- **Dependencies:** DISC-102, LSYN-179, DISC-032, LSYN-174.
- **Acceptance:**
  - [ ] Crashes never leave half-paired devices.
- **Test plan:** Crash injection per LSYN-046.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Failure copy localized.

### DISC-331 Unpairing edge cases

- **Parent / sub-features:** DISC-043.
- **What it does:** Revocation under bad conditions.
- **Rules and edge cases:**
  1. Unpairing an offline peer completes locally and propagates per DISC-043 (new rule).
  2. Unpair during active sync follows LSYN-045 mid-session drop rules (new rule).
  3. Revoked peers re-appearing on the network never auto-reconnect (new rule).
  4. Unpair records persist per LSYN-031 tombstone rules (new rule).
- **Data:** Pairing records.
- **API and events:** None.
- **UI:** Device list.
- **Repo placement:** `packages/local-sync/` pairing layer (`unknown`).
- **Dependencies:** DISC-043, LSYN-045, LSYN-031.
- **Acceptance:**
  - [ ] Unpairing is immediate and irreversible without a new ceremony.
- **Test plan:** Revocation matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** List localized.
