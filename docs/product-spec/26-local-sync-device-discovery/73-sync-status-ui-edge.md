# 26. Local sync: sync status UI edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per sync-status failure mode. Basics live in 14-sync-status-ui (LSYN-035..038); these entries cover stale indicators, toast floods, settings accuracy and nearby-sheet races.

### DISC-236 Stale sync indicators

- **Parent / sub-features:** 14-sync-status-ui.
- **What it does:** Indicators claiming sync when it is stuck.
- **Rules and edge cases:**
  1. The in-progress indicator requires live progress signals; no heartbeat within a bound (proposal: 30s) degrades it to a stalled state (aligns with LSYN-036) (new rule).
  2. Stalled state names the peer and offers a retry (new rule).
  3. The indicator never shows success until the completion event fires (aligns with LSYN-037) (new rule).
  4. Indicator state derives from the sync engine, never from timers alone (new rule).
- **Data:** None.
- **API and events:** Progress events.
- **UI:** Indicator states.
- **Repo placement:** `apps/native/` sync UI (`unknown`).
- **Dependencies:** LSYN-036, LSYN-037.
- **Acceptance:**
  - [ ] Indicators never claim false progress.
- **Test plan:** Stall injection tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** States localized.

### DISC-237 Toast flood control

- **Parent / sub-features:** LSYN-037.
- **What it does:** Many completions and failures at once.
- **Rules and edge cases:**
  1. Completion toasts coalesce per peer within a window (proposal: 10s) (aligns with LSYN-037) (new rule).
  2. Failure toasts never coalesce away distinct failures; they summarize with a count (new rule).
  3. A session with many peers shows one summary toast (new rule).
  4. Toast history is visible in the sync settings section (aligns with LSYN-038) (new rule).
- **Data:** Toast queue.
- **API and events:** None.
- **UI:** Toasts and history.
- **Repo placement:** `apps/native/` sync UI (`unknown`).
- **Dependencies:** LSYN-037, LSYN-038.
- **Acceptance:**
  - [ ] Bursts never flood the screen.
- **Test plan:** Burst tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Toasts localized.

### DISC-238 Nearby sheet races

- **Parent / sub-features:** LSYN-035.
- **What it does:** Peers appearing and vanishing during selection.
- **Rules and edge cases:**
  1. A peer vanishing between display and tap resolves to an explanatory state, not an error (aligns with LSYN-035) (new rule).
  2. A peer reappearing with a new address updates the row in place (new rule).
  3. Duplicate rows for one device merge by stable device id (aligns with DISC-095) (new rule).
  4. Sheet ordering is stable while open; new arrivals append (new rule).
- **Data:** None.
- **API and events:** Presence events.
- **UI:** Nearby sheet.
- **Repo placement:** `apps/native/` sync UI (`unknown`).
- **Dependencies:** LSYN-035, DISC-095.
- **Acceptance:**
  - [ ] Races never produce duplicate or dead rows.
- **Test plan:** Presence churn tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Sheet localized.

### DISC-239 Settings accuracy under failure

- **Parent / sub-features:** LSYN-038.
- **What it does:** The settings section reflecting real state.
- **Rules and edge cases:**
  1. Last-sync times come from engine records, not UI state (aligns with LSYN-038) (new rule).
  2. Failed peers show the failure reason class (unreachable, auth, version) not raw errors (new rule).
  3. Disabled sync states distinguish user-disabled from policy-disabled (new rule).
  4. Settings state updates live while visible (new rule).
- **Data:** None.
- **API and events:** State events.
- **UI:** Settings section.
- **Repo placement:** `apps/native/` sync UI (`unknown`).
- **Dependencies:** LSYN-038.
- **Acceptance:**
  - [ ] Settings never show stale state.
- **Test plan:** Failure-state matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Settings localized.

### DISC-240 Empty and first-run states

- **Parent / sub-features:** LSYN-035.
- **What it does:** No peers, no syncs yet.
- **Rules and edge cases:**
  1. Empty nearby sheet shows discovery status and the education link (aligns with 18-first-run-education) (new rule).
  2. Zero-peers on an isolated network shows the isolation guidance (aligns with DISC-114) (new rule).
  3. First successful sync marks the education milestone per LSYN-164 metrics honesty (new rule).
  4. Empty states never imply an error (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Empty states.
- **Repo placement:** `apps/native/` sync UI (`unknown`).
- **Dependencies:** LSYN-035, LSYN-164, DISC-114.
- **Acceptance:**
  - [ ] Empty states guide without alarming.
- **Test plan:** Empty-state review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Empty states localized.

### DISC-241 Progress detail accuracy

- **Parent / sub-features:** LSYN-036.
- **What it does:** Counts, bytes and percentages shown.
- **Rules and edge cases:**
  1. Percentages derive from byte counts when known, item counts otherwise (aligns with LSYN-036) (new rule).
  2. Indeterminate phases show activity without fake percentages (new rule).
  3. Large transfers show throughput and ETA with smoothing (proposal: 5s window) (new rule).
  4. Numbers format per locale (aligns with PLAT-523 in folder 25) (new rule).
- **Data:** None.
- **API and events:** Progress events.
- **UI:** Progress detail.
- **Repo placement:** `apps/native/` sync UI (`unknown`).
- **Dependencies:** LSYN-036, PLAT-523.
- **Acceptance:**
  - [ ] Numbers never mislead.
- **Test plan:** Progress accuracy tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Locale-formatted.

### DISC-242 Status UI accessibility

- **Parent / sub-features:** 14-sync-status-ui.
- **What it does:** Screen readers and status changes.
- **Rules and edge cases:**
  1. State changes announce politely, not assertively (aligns with PLAT-494 in folder 25) (new rule).
  2. Progress announcements throttle (proposal: at most one per 5s) (new rule).
  3. All status is reachable by keyboard navigation (aligns with PLAT-493) (new rule).
  4. Color is never the only status signal (aligns with PLAT-491) (new rule).
- **Data:** None.
- **API and events:** Announcements.
- **UI:** Status UI.
- **Repo placement:** `apps/native/` sync UI (`unknown`).
- **Dependencies:** PLAT-491, PLAT-493, PLAT-494.
- **Acceptance:**
  - [ ] Status is fully accessible.
- **Test plan:** Screen reader pass.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Announcements localized.

### DISC-243 Status UI under long sessions

- **Parent / sub-features:** LSYN-036.
- **What it does:** Hours-long syncs on screen.
- **Rules and edge cases:**
  1. Long sessions summarize phase history (discovery, transfer, merge) (new rule).
  2. The UI survives app backgrounding and restores from engine state (aligns with DISC-236 rule 4) (new rule).
  3. Pauses (thermal, battery) show the pause reason (aligns with LSYN-066) (new rule).
  4. Completion after hours shows the full duration and byte totals (new rule).
- **Data:** Phase history.
- **API and events:** None.
- **UI:** Session summary.
- **Repo placement:** `apps/native/` sync UI (`unknown`).
- **Dependencies:** LSYN-036, LSYN-066, DISC-236.
- **Acceptance:**
  - [ ] Long sessions stay comprehensible.
- **Test plan:** Extended session tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Summary localized.
