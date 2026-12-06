# 13.188 Nearby device sharing sheet (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: NRB-001, NRB-002, NRB-003, NRB-004, NRB-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the NRB block: the nearby-share sheet for sending a record to a nearby device, its discovery display, consent flow and fallback behavior. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### NRB-001 Nearby share entry and scope

- **Parent / sub-features:** Parent surface: Settings -> Sharing -> Nearby share.
- **What it does:** a record's share menu offers nearby share for one-off transfers to a physically nearby device; the scope states what can and cannot move this way.
- **Rules and edge cases:**
  1. Nearby share sends a copy of one record or one export file; it never grants ongoing access, documented.
  2. Locked records cannot nearby-share at all (LCK rules), enforced.
  3. The entry appears in the share menu beside other share options with a distinct label, tested.
  4. The sender sees the exact item summary (title, type, size) before choosing a target device.
  5. The feature states that both devices need the share sheet open; no background discovery runs.
- **Data:** None.
- **API and events:** Platform nearby transport.
- **UI:** Share menu entry.
- **Repo placement:** Share menus.
- **Dependencies:** LCK-001, SHS-001.
- **Acceptance:**
  - [ ] Entry rendering (UI test).
  - [ ] Locked exclusion (unit test).
- **Test plan:** UI; unit.
- **Sources:** Platform sharing knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Share labels localize.

### NRB-002 Discovery display

- **Parent / sub-features:** Parent surface: Settings -> Sharing -> Nearby share.
- **What it does:** while the sheet is open, discovered nearby devices list by their self-declared names; the display states discovery is active and stops when the sheet closes.
- **Rules and edge cases:**
  1. The sheet shows a scanning state and lists devices as they appear, with signal-strength-free wording (no invented precision), documented.
  2. Device names come from the devices themselves; the docs state names are self-declared and to verify with the recipient.
  3. Discovery stops the moment the sheet closes or the transfer completes, enforced.
  4. An empty state explains what to check on the other device, localized.
  5. The sheet never shows devices from past sessions, tested.
- **Data:** None (transient).
- **API and events:** Platform nearby transport.
- **UI:** Discovery list.
- **Repo placement:** Share sheet.
- **Dependencies:** NRB-001.
- **Acceptance:**
  - [ ] Discovery lifecycle (integration test).
  - [ ] Empty state (UI test).
- **Test plan:** Integration; UI.
- **Sources:** Platform sharing knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Empty-state text localizes.

### NRB-003 Consent and confirmation flow

- **Parent / sub-features:** Parent surface: Settings -> Sharing -> Nearby share.
- **What it does:** the receiving device must accept each transfer; both sides see a confirmation code to match before anything moves.
- **Rules and edge cases:**
  1. The receiver sees the sender's device name, the item summary and an accept or decline choice, tested.
  2. Both sides show the same short confirmation code; the flow tells the users to compare codes out loud, documented.
  3. Declining or timeout cancels cleanly with a neutral message on both sides, tested.
  4. No transfer starts before acceptance, enforced at the transport layer.
  5. The flow states nothing transfers until both devices confirm; retries start over.
- **Data:** None (transient).
- **API and events:** Platform nearby transport.
- **UI:** Consent dialogs.
- **Repo placement:** Share sheet; receiving prompt.
- **Dependencies:** NRB-001, NRB-002.
- **Acceptance:**
  - [ ] Accept-required (integration test).
  - [ ] Code match display (UI test).
- **Test plan:** Integration; UI.
- **Sources:** Platform sharing knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Consent strings localize; code display direction-neutral.

### NRB-004 Received content handling

- **Parent / sub-features:** Parent surface: Settings -> Sharing -> Nearby share.
- **What it does:** received records land in an inbox area for review before the learner files them; nothing auto-files into the library.
- **Rules and edge cases:**
  1. Received items sit in a receive inbox with sender device name, time and item summary.
  2. The learner files an item to a chosen location or deletes it; the inbox never auto-files, enforced.
  3. Received content carries no link back to the sender; it is a copy, documented.
  4. The inbox clears with data-clearing rules (RCL) and shows its storage use honestly.
  5. Items that fail integrity checks mark as failed and never open, tested.
- **Data:** Receive inbox rows.
- **API and events:** Platform nearby transport; local persistence.
- **UI:** Receive inbox.
- **Repo placement:** Library receive inbox.
- **Dependencies:** NRB-001, RCL-002.
- **Acceptance:**
  - [ ] Manual filing (UI test).
  - [ ] Integrity failure handling (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design; platform knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Inbox labels localize; timestamps follow locale formats.

### NRB-005 Fallbacks and failure display

- **Parent / sub-features:** Parent surface: Settings -> Sharing -> Nearby share.
- **What it does:** when nearby transport is unavailable or fails, the sheet says why in plain terms and offers the standard share export as fallback.
- **Rules and edge cases:**
  1. Unavailable cases (radio off, unsupported device, permission denied) each get a specific plain-language line, tested.
  2. Mid-transfer failure reports on both sides and never leaves partial content in the receive inbox, enforced.
  3. The fallback offers the record's normal export share (SHS rules) without re-selecting the item.
  4. The sheet never retries in a loop; one retry offers after a failure, then the fallback, documented.
  5. Help lists the per-platform requirements and known constraints.
- **Data:** None.
- **API and events:** Platform nearby transport.
- **UI:** Failure states.
- **Repo placement:** Share sheet; receive inbox.
- **Dependencies:** NRB-001, NRB-004, SHS-001.
- **Acceptance:**
  - [ ] Failure messaging (UI tests).
  - [ ] No partial content (integration test).
- **Test plan:** UI; integration.
- **Sources:** Platform sharing knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Failure lines localize.
