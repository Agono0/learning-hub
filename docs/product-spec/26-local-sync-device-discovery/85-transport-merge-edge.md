# 26. Local sync: transport and merge deep edge cases

**Status:** reachable - `packages/core/src/local-sync/power.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-power-thermal.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per transport-merge failure mode. Basics live in 07-sync-transport-merge (LSYN-001..016); these entries cover session lifecycle corners, TLS specifics, dedupe boundaries and the never-move list.

### LSYN-235 Session lifecycle corner cases

- **Parent / sub-features:** 07-sync-transport-merge.
- **What it does:** Sessions starting and ending oddly.
- **Rules and edge cases:**
  1. Simultaneous session starts from both peers resolve to one session deterministically (aligns with LSYN-002) (new rule).
  2. Half-open sessions (one side thinks it ended) reconcile on next contact (new rule).
  3. Session ids are unique per pair per epoch (new rule).
  4. Orphaned server-side sessions expire (proposal: 10 minutes idle) (new rule).
- **Data:** Session records.
- **API and events:** Session events.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/transport.ts` (`new`).
- **Dependencies:** LSYN-002.
- **Acceptance:**
  - [ ] Sessions never double or wedge.
- **Test plan:** Simultaneous-start tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-236 Local TLS certificate lifecycle

- **Parent / sub-features:** LSYN-001, LSYN-003.
- **What it does:** Certificates for LAN transport.
- **Rules and edge cases:**
  1. Per-device certificates issue at pairing and rotate per the trust layer (aligns with LSYN-003) (new rule).
  2. Expiry near sessions follows DISC-214 rules (new rule).
  3. Revocation propagates to paired devices per 06-pairing-trust (new rule).
  4. Certificate pinning between peers is by device identity, not CA (aligns with LSYN-134) (new rule).
- **Data:** Certificate records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/trust.ts` (`new`).
- **Dependencies:** LSYN-001, LSYN-003, LSYN-134, DISC-214.
- **Acceptance:**
  - [ ] Certificates never lapse mid-relationship.
- **Test plan:** Rotation tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-237 Natural key and dedupe boundaries

- **Parent / sub-features:** LSYN-006.
- **What it does:** What dedupes and what must not.
- **Rules and edge cases:**
  1. Natural keys derive from content where defined, else from creation identity (aligns with LSYN-006) (new rule).
  2. Deliberate duplicates (copy actions) never dedupe away (new rule).
  3. Dedupe decisions log for dispute resolution (new rule).
  4. Key rule changes version per LSYN-202 discipline (new rule).
- **Data:** Key records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** LSYN-006, LSYN-202.
- **Acceptance:**
  - [ ] Dedupe never eats real items.
- **Test plan:** Duplicate-content matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-238 Last-writer-wins boundary cases

- **Parent / sub-features:** LSYN-008.
- **What it does:** Where LWW is wrong.
- **Rules and edge cases:**
  1. Fields with causal metadata never resolve by wall clock alone (aligns with LSYN-008, LSYN-084) (new rule).
  2. FSRS replay fields follow their own merge rule per LSYN-008 (new rule).
  3. LWW losers surface per LSYN-033 when data loss is user-meaningful (new rule).
  4. Field-level merge policies document per entity type (new rule).
- **Data:** Merge policies.
- **API and events:** None.
- **UI:** Conflict surface.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** LSYN-008, LSYN-033, LSYN-084.
- **Acceptance:**
  - [ ] LWW never silently eats meaningful edits.
- **Test plan:** Field-policy matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Conflict UI localized.

### LSYN-239 Error catalog completeness

- **Parent / sub-features:** LSYN-009.
- **What it does:** Every failure having a home.
- **Rules and edge cases:**
  1. New failure modes must add a catalog entry before merge (aligns with LSYN-009) (new rule).
  2. Catalog entries name class, cause, user behavior and retryability (new rule).
  3. Wire codes map to catalog entries per LSYN-199 (new rule).
  4. Catalog drift checks run in CI against the code (new rule).
- **Data:** Error catalog.
- **API and events:** None.
- **UI:** Error messages.
- **Repo placement:** `packages/core/src/local-sync/wire.ts` (`new`).
- **Dependencies:** LSYN-009, LSYN-199.
- **Acceptance:**
  - [ ] No unnamed failures ship.
- **Test plan:** Catalog audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Messages localized.

### LSYN-240 The never-move list

- **Parent / sub-features:** LSYN-011.
- **What it does:** Data classes local sync never carries.
- **Rules and edge cases:**
  1. The never-move list is schema-enforced per LSYN-207 (aligns with LSYN-011) (new rule).
  2. List membership reviews per release with security sign-off (aligns with DISC-294) (new rule).
  3. Attempts to sync listed data fail closed with a log (new rule).
  4. The list documents with rationale per entry (new rule).
- **Data:** Never-move list.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** LSYN-011, LSYN-207, DISC-294.
- **Acceptance:**
  - [ ] Listed data never crosses the wire.
- **Test plan:** Schema enforcement tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-241 Transfer limit transparency

- **Parent / sub-features:** LSYN-012.
- **What it does:** Size and rate limits users hit.
- **Rules and edge cases:**
  1. Transfer limits document with current values (aligns with LSYN-012) (new rule).
  2. Limit-hit errors name the limit and the path around it (new rule).
  3. Large-item handling follows LSYN-109 (new rule).
  4. Limit changes log per LSYN-226 discipline (new rule).
- **Data:** Limit values.
- **API and events:** None.
- **UI:** Limit errors.
- **Repo placement:** `packages/core/src/local-sync/transfer.ts` (`new`).
- **Dependencies:** LSYN-012, LSYN-109, LSYN-226.
- **Acceptance:**
  - [ ] Limits never surprise silently.
- **Test plan:** Limit boundary tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Errors localized.

### LSYN-242 Session battery and thermal rules

- **Parent / sub-features:** LSYN-013.
- **What it does:** Sessions respecting power state.
- **Rules and edge cases:**
  1. Session-level power rules compose with device rules per LSYN-013 and DISC-252 (new rule).
  2. Thermal pauses follow DISC-253 (new rule).
  3. Charging boosts follow DISC-254 (new rule).
  4. Rule interactions document in the power notes (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/power.ts` (`new`).
- **Dependencies:** LSYN-013, DISC-252, DISC-253, DISC-254.
- **Acceptance:**
  - [ ] Sessions never fight power rules.
- **Test plan:** Power-state matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
