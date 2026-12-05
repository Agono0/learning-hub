# 24.71 Exam mobile-taking UX depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Anchors: taking UX ARE-247, timing ARE-450, accessibility ARE-242, ergonomics EGN block.

### ARE-534 One-handed exam navigation

- **Parent / sub-features:** ARE-247.
- **What it does:** on handhelds, question navigation (next, previous, flag) sits in reach zones with the EGN-002 compact-reach toggle honored.
- **Rules and edge cases:**
  1. Primary navigation stays reachable one-handed at default and large text sizes (EGN-003).
  2. The question map collapses to a bottom sheet, never a side panel, on narrow screens.
  3. Hand preference (EGN-001) mirrors navigation clusters.
  4. The layout passes the RTL-005 screenshot suite in both locales at 200 percent text.
  5. Gesture alternatives (EGN-004) never replace visible buttons in exams.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Mobile exam layout.
- **Repo placement:** Exam player.
- **Dependencies:** ARE-247, EGN-001, EGN-002, EGN-003, RTL-005.
- **Acceptance:**
  - [ ] Reach at 200 percent text (UI test).
  - [ ] Map sheet behavior (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** RTL layouts tested.

### ARE-535 Small-screen question rendering

- **Parent / sub-features:** ARE-534.
- **What it does:** long stems, tables and code blocks adapt to narrow screens with horizontal scroll contained per block, never page-level.
- **Rules and edge cases:**
  1. Tables offer a card-mode reflow option per question where authored.
  2. Media keeps aspect ratio with the ARE-445 zoom available.
  3. No horizontal page scroll ever appears; violations fail UI tests.
  4. The rendering keeps the question number and timer visible while scrolling.
  5. Line lengths for Arabic stems follow the readability presets (FNT-004).
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Question rendering.
- **Repo placement:** Exam player.
- **Dependencies:** ARE-445, ARE-534, FNT-004.
- **Acceptance:**
  - [ ] No page-level h-scroll (UI test).
  - [ ] Sticky header behavior (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic line-length presets applied.

### ARE-536 Mobile keyboard interplay

- **Parent / sub-features:** ARE-534.
- **What it does:** the on-screen keyboard never hides the active answer field or the timer; layout resizes with the keyboard.
- **Rules and edge cases:**
  1. The active field scrolls into view above the keyboard automatically.
  2. The timer compresses to a chip while the keyboard is open.
  3. Input aids (ACR block) remain reachable above the keyboard.
  4. Dictation entry where available follows the platform flow, stated per platform (DEV-005).
  5. Keyboard-dismiss returns layout exactly, tested with Arabic and Latin input.
- **Data:** None.
- **API and events:** OS keyboard APIs.
- **UI:** Keyboard-aware layout.
- **Repo placement:** Exam player.
- **Dependencies:** ACR-001, ARE-534, DEV-005.
- **Acceptance:**
  - [ ] Field visible with keyboard (UI test).
  - [ ] Layout restore exact (UI test).
- **Test plan:** UI.
- **Sources:** OS documentation.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic keyboard tested.

### ARE-537 Interruption handling on mobile

- **Parent / sub-features:** ARE-141.
- **What it does:** calls, notifications and app switches during mobile exams follow the exam's pause policy with clear return states.
- **Rules and edge cases:**
  1. The return screen states what happened (time elapsed, auto-pause applied) in plain words.
  2. Where the exam forbids pause, the timer kept running and the screen says so honestly.
  3. Media resumes per ARE-444 state rules.
  4. Rapid repeated interruptions log for the attempt record (ARE-468).
  5. The behavior matches the documented sleep rules (SLP-003).
- **Data:** Interruption event rows per attempt.
- **API and events:** Exam routes; OS lifecycle.
- **UI:** Return screens.
- **Repo placement:** Exam player.
- **Dependencies:** ARE-141, ARE-444, ARE-451, ARE-468, SLP-003.
- **Acceptance:**
  - [ ] Return state accurate (integration test).
  - [ ] Interruptions logged (handler test).
- **Test plan:** Integration; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-538 Low-end device exam mode

- **Parent / sub-features:** ARE-534.
- **What it does:** on low-memory devices (HDW-004 profile), the exam player sheds non-essential decoration and preloads only adjacent questions.
- **Rules and edge cases:**
  1. The mode states what it changes (animations off, limited preload) and what it never changes (content, timing).
  2. The mode activates by profile recommendation or manually, stated.
  3. Media questions still function; quality follows OFF-001 constraints.
  4. The mode composes with BRW-004-style memory care inside the player.
  5. Session recovery (ARE-141) is unaffected, tested.
- **Data:** Mode flag on device.
- **API and events:** Exam routes.
- **UI:** Mode notice.
- **Repo placement:** Exam player; settings.
- **Dependencies:** ARE-141, BRW-004, HDW-004, OFF-001.
- **Acceptance:**
  - [ ] Content unchanged (unit test).
  - [ ] Recovery intact (integration test).
- **Test plan:** Unit; integration.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-539 Mobile submission confidence

- **Parent / sub-features:** ARE-247.
- **What it does:** final submission on mobile adds a review sheet: answered counts per section, flagged list, and explicit confirm placement away from navigation.
- **Rules and edge cases:**
  1. The sheet lists unanswered questions by number with jump-back actions.
  2. The confirm control sits outside the navigation cluster to prevent mistaps.
  3. Post-submit, the receipt (ARE-247 pattern) shows with sync state.
  4. Offline submits queue with the pending state (QUE-001) shown on the receipt.
  5. The sheet renders in both locales.
- **Data:** None beyond attempt rows.
- **API and events:** Exam routes.
- **UI:** Submission sheet.
- **Repo placement:** Exam player.
- **Dependencies:** ARE-247, ARE-534, QUE-001.
- **Acceptance:**
  - [ ] Jump-back works (UI test).
  - [ ] Queued receipt honest (integration test).
- **Test plan:** UI; integration.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.
