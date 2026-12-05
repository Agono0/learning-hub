# 26. Local sync: one-shot receive without pairing

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per one-shot receive concern: letting a non-paired device send a single item, the way AirDrop receiving works, under much tighter rules than paired sync.

### DISC-081 One-shot receive mode

- **Parent / sub-features:** DISC-011, LSYN-053.
- **What it does:** A time-boxed mode where this device accepts one item from a non-paired nearby device.
- **Rules and edge cases:**
  1. Receive mode is armed explicitly from the Nearby sheet for proposal 2 minutes at a time; it never stays on (new rule).
  2. While armed, the device advertises a receive-only subtype flag (feature bitfield, DISC-056); it accepts exactly one incoming item, then disarms (new rule).
  3. The incoming item lands in a quarantine inbox, never directly in the library; the user reviews and accepts or deletes it (new rule).
  4. One-shot receive moves one item with its metadata and attachments under the same budgets (LSYN-012); it is not a sync session and creates no merge state (new rule).
- **Data:** Quarantine inbox entries (new migration, number assigned at implementation).
- **API and events:** Receive-armed and received events.
- **UI:** Arm action, inbox.
- **Repo placement:** `packages/core/src/local-sync/one-shot.ts` (`new`).
- **Dependencies:** DISC-011, DISC-056, LSYN-012, LSYN-053.
- **Acceptance:**
  - [ ] Mode disarms after one item or the timer.
  - [ ] Items land in quarantine only.
- **Test plan:** Two-device walkthrough; timer tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Sheet and inbox localized.

### DISC-082 One-shot sender consent and identity

- **Parent / sub-features:** DISC-081.
- **What it does:** What the sender and receiver see before the item moves.
- **Rules and edge cases:**
  1. The sender picks a device advertising receive mode and sees its instance name; the receiver sees the sender's instance name and the item's title and size before accepting (new rule).
  2. No identity is claimed beyond the instance name; the consent copy says plainly that names are self-asserted (aligns with DISC-073 rule 3) (new rule).
  3. Either side can cancel before the transfer completes; a canceled send leaves nothing in the inbox (new rule).
  4. The transfer is encrypted with a per-transfer key exchanged in the consent handshake; receive mode never reuses pairing keys (new rule).
- **Data:** Per-transfer session state only.
- **API and events:** Consent events.
- **UI:** Consent sheets on both sides.
- **Repo placement:** `packages/core/src/local-sync/one-shot.ts` (`new`).
- **Dependencies:** DISC-081, DISC-012.
- **Acceptance:**
  - [ ] Both sides see names and item details first.
  - [ ] Cancel leaves nothing behind.
- **Test plan:** Consent walkthroughs.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Consent copy reviewed in Arabic.

### DISC-083 One-shot abuse resistance

- **Parent / sub-features:** DISC-081, DISC-063.
- **What it does:** Keeping receive mode from becoming a harassment or attack path.
- **Rules and edge cases:**
  1. A device in receive mode accepts attempts only from one sender at a time; concurrent senders get `busy` (LSYN-070) (new rule).
  2. Repeated declined sends from one sender (proposal 3) hide that sender for the rest of the armed window (new rule).
  3. Quarantine inbox items never execute, auto-open or preview beyond a static thumbnail; opening is an explicit user act after accept (new rule).
  4. All one-shot traffic obeys the same redaction in logs (DISC-016) and the same wire codes (LSYN-070).
- **Data:** Decline counters per armed window.
- **API and events:** `busy` per LSYN-070.
- **UI:** None new.
- **Repo placement:** `packages/core/src/local-sync/one-shot.ts` (`new`).
- **Dependencies:** DISC-063, DISC-081, DISC-016, LSYN-070.
- **Acceptance:**
  - [ ] Declined senders cannot spam the window.
  - [ ] Quarantined items never auto-open.
- **Test plan:** Abuse simulations with the harness.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
