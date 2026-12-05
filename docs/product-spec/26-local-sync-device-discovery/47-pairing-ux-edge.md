# 26. Local sync: pairing UX failure modes

**Status:** reachable - `packages/core/src/local-sync/pairing.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-pairing-qr.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per pairing interaction failure. The happy-path pairing UX lives in 13-pairing-ux and 33-pairing-link; trust mechanics in 06-pairing-trust. These entries cover everything that goes wrong between two people and two screens.

### DISC-120 QR scan failure recovery

- **Parent / sub-features:** 33-pairing-link.
- **What it does:** When the camera cannot read the pairing code.
- **Rules and edge cases:**
  1. Scan failure (blur, glare, damage) offers manual code entry immediately, without dead-ending (new rule).
  2. The scanner tolerates low light by enabling torch where the platform allows, as a user-controlled toggle (new rule).
  3. A scanned code that decodes but is expired follows the DISC-092 expiry messaging (new rule).
  4. A scanned code for a different product or feature is rejected with a plain wrong-code message, never a crash (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Scanner, manual entry fallback, error toasts.
- **Repo placement:** `apps/native/` pairing UI (`unknown`).
- **Dependencies:** DISC-092.
- **Acceptance:**
  - [ ] Every scan failure path offers manual entry.
- **Test plan:** Blurred, dim and wrong code scans.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** UI strings localized; code entry is digits-only.

### DISC-121 Manual code entry errors

- **Parent / sub-features:** DISC-120.
- **What it does:** Typing the pairing code by hand.
- **Rules and edge cases:**
  1. Manual codes use an unambiguous alphabet (no 0/O, 1/I) and group into short blocks (aligns with 33-pairing-link) (new rule).
  2. Entry validates checksum per block before the ceremony starts; typos fail fast (new rule).
  3. Five failed entries (proposal) pause entry for 60 seconds (proposal) to resist guessing (new rule).
  4. Paste is supported; pasted whitespace and separators are stripped (new rule).
- **Data:** Failure counter.
- **API and events:** None.
- **UI:** Code entry field with validation.
- **Repo placement:** `apps/native/` pairing UI (`unknown`).
- **Dependencies:** DISC-120.
- **Acceptance:**
  - [ ] Typos fail at checksum, never mid-ceremony.
- **Test plan:** Typo injection per block.
- **Sources:** Thresholds are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Entry UI localized; codes stay Latin digits.

### DISC-122 Pairing ceremony timeout

- **Parent / sub-features:** 06-pairing-trust.
- **What it does:** Pairing that stalls.
- **Rules and edge cases:**
  1. Each ceremony step has a timeout (proposal 60 seconds); expiry aborts cleanly per DISC-102 (new rule).
  2. Timeouts show which step stalled in plain words, so support can route (new rule).
  3. Retrying after timeout always starts a fresh ceremony (new rule).
  4. Timeout counters feed observability with step names only (new rule).
- **Data:** Step timer.
- **API and events:** Observability event.
- **UI:** Timeout message with step name.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts` (`new`).
- **Dependencies:** DISC-102.
- **Acceptance:**
  - [ ] Every step times out cleanly and names itself.
- **Test plan:** Stall injection per step.
- **Sources:** Timeout is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Timeout copy localized.

### DISC-123 Simultaneous pairing attempts

- **Parent / sub-features:** DISC-122.
- **What it does:** Two ceremonies starting at once.
- **Rules and edge cases:**
  1. A device runs at most one ceremony at a time; a second attempt queues or declines with a clear message (new rule).
  2. Both devices starting ceremonies simultaneously resolve by deterministic tiebreak (lower device ID yields) (proposal) (new rule).
  3. A queued ceremony expires after 2 minutes (proposal) if the first does not finish (new rule).
  4. Cross-device simultaneous pairing of three devices completes pairwise, never as a group ceremony (new rule).
- **Data:** Ceremony queue in memory.
- **API and events:** None.
- **UI:** Queue or decline message.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts` (`new`).
- **Dependencies:** DISC-122.
- **Acceptance:**
  - [ ] Simultaneous starts resolve deterministically.
- **Test plan:** Dual-start race rig.
- **Sources:** Tiebreak is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Messages localized.

### DISC-124 Pairing a device with itself

- **Parent / sub-features:** DISC-123.
- **What it does:** Scanning your own code.
- **Rules and edge cases:**
  1. A device scanning its own pairing code is detected by identity match and refused with a plain explanation (new rule).
  2. Refusal happens before any trust material is written (new rule).
  3. The explanation suggests what the user probably meant (pair the other device) (new rule).
  4. Two app instances on one machine (dual app, work profile) count as distinct devices per DISC-095 identity rules (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Explanation message.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts` (`new`).
- **Dependencies:** DISC-095, DISC-123.
- **Acceptance:**
  - [ ] Self-pairing refuses cleanly.
- **Test plan:** Self-scan attempt.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Explanation localized.

### DISC-125 Duplicate pairing requests

- **Parent / sub-features:** DISC-123.
- **What it does:** Pairing two devices that are already paired.
- **Rules and edge cases:**
  1. A ceremony between already-paired devices short-circuits with an already-paired message (new rule).
  2. Re-pairing on purpose (key refresh) is a distinct flow with explicit confirmation, per 06-pairing-trust (new rule).
  3. Accidental duplicate requests never create duplicate device records (new rule).
  4. The already-paired message offers the device list as the next step (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Already-paired message.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts` (`new`).
- **Dependencies:** DISC-123.
- **Acceptance:**
  - [ ] Duplicates never create second records.
- **Test plan:** Pair the same two devices twice.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Message localized.

### DISC-126 Pairing while the vault is locked

- **Parent / sub-features:** folder 25, 17-app-lock-and-protection.
- **What it does:** Pairing on a locked device.
- **Rules and edge cases:**
  1. Starting a ceremony requires an unlocked vault on both devices (new rule).
  2. A lock engaging mid-ceremony aborts per DISC-102 (new rule).
  3. The pairing entry point on a locked device routes through unlock first (new rule).
  4. Trust material never writes while locked, even partially (new rule).
- **Data:** None.
- **API and events:** Lock events.
- **UI:** Unlock-first routing.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts` (`new`).
- **Dependencies:** DISC-102.
- **Acceptance:**
  - [ ] Locked devices cannot pair or half-pair.
- **Test plan:** Lock mid-ceremony.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Unlock routing strings localized.

### DISC-127 Accessible pairing flow

- **Parent / sub-features:** DISC-120, PLAT-484.
- **What it does:** Pairing for users of assistive technology.
- **Rules and edge cases:**
  1. Every ceremony step is fully operable by screen reader and keyboard, per PLAT-484 through PLAT-489 (new rule).
  2. QR scanning is never the only path; manual entry is always available and equally prominent (new rule).
  3. Codes read aloud by screen readers group as displayed (new rule).
  4. Ceremony progress announces per step transition (aligns with PLAT-494) (new rule).
- **Data:** None.
- **API and events:** Accessibility announcements.
- **UI:** Whole ceremony.
- **Repo placement:** `apps/native/` pairing UI (`unknown`).
- **Dependencies:** DISC-120, PLAT-484.
- **Acceptance:**
  - [ ] Full ceremony completes with screen reader only.
- **Test plan:** Screen-reader ceremony run per platform.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** All ceremony strings localized; RTL verified.
