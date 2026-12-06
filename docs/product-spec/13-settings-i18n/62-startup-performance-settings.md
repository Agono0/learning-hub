# 13.62 Startup and performance settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: STR-001, STR-002, STR-003, STR-004, STR-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### STR-001 Startup screen choice

- **Parent / sub-features:** SET-001.
- **What it does:** the app opens on home, review queue, or last screen, per learner choice.
- **Rules and edge cases:**
  1. Last screen restores only when the session was clean; a crash always opens home.
  2. Review queue opens to a fresh session setup, never mid-card from before.
  3. The choice applies after login and after backgrounding beyond 30 minutes (`proposal`).
  4. The choice syncs per account.
  5. Deep links always override the startup choice; the screen states this.
- **Data:** Startup enum in settings store.
- **API and events:** Local.
- **UI:** Startup picker.
- **Repo placement:** Settings.
- **Dependencies:** DSH-001, SET-001.
- **Acceptance:**
  - [ ] Deep link overrides startup choice (UI test).
  - [ ] Crash restart opens home (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### STR-002 Background refresh policy

- **Parent / sub-features:** OFF-005.
- **What it does:** background sync follows a policy: normal, reduced (hourly), or off, with the battery tradeoff stated per option.
- **Rules and edge cases:**
  1. Reduced mode batches syncs to the top of the hour.
  2. Off means sync happens only on foreground; the sync status (OFF-003) shows this plainly.
  3. The policy never delays exam countdown notifications beyond their stated times (ARE-158).
  4. The OS-level background permission state shows here with a link when denied.
  5. The policy syncs per account.
- **Data:** Policy enum in settings store.
- **API and events:** Sync engine; platform bridge.
- **UI:** Policy picker.
- **Repo placement:** Settings; sync.
- **Dependencies:** ARE-158, OFF-003, OFF-005, SYN-001.
- **Acceptance:**
  - [ ] Reduced mode batches within the hour (handler test).
  - [ ] Denied OS permission surfaces here (manual check).
- **Test plan:** Handler; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### STR-003 Memory pressure behavior

- **Parent / sub-features:** DSH-005.
- **What it does:** under memory pressure the app sheds image caches and background tabs first, never unsaved edits.
- **Rules and edge cases:**
  1. Unsaved editor content checkpoints to disk before any shedding.
  2. Shedding order is fixed: image cache, pre-rendered screens, then paused media.
  3. A shed screen restores its state on return, including scroll position.
  4. The behavior needs no setting; diagnostics (STG-005) record shed events.
  5. Active review sessions are never shed.
- **Data:** Checkpoint rows.
- **API and events:** Local stores.
- **UI:** None visible.
- **Repo placement:** Global.
- **Dependencies:** DSH-005, STG-005.
- **Acceptance:**
  - [ ] Unsaved edit survives a forced shed (unit test).
  - [ ] Shed screen restores scroll (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Not locale-visible.

### STR-004 Image loading quality on slow networks

- **Parent / sub-features:** OFF-005.
- **What it does:** on detected slow networks, card images load in a compressed preview first with tap-for-full, per the OFF-002 policy.
- **Rules and edge cases:**
  1. Preview quality uses the media module's thumbnail pipeline (verified `media.ts`).
  2. The behavior triggers on measured speed, not the connection type label.
  3. Full images already cached always show full; nothing downgrades cached content.
  4. A persistent low-data mode toggle forces the behavior regardless of network.
  5. The setting states its effect on data usage in plain numbers where measurable.
- **Data:** Low-data flag in settings store.
- **API and events:** Media module.
- **UI:** Toggle; behavior note.
- **Repo placement:** Settings; media; network.
- **Dependencies:** MED-001, OFF-002, OFF-005.
- **Acceptance:**
  - [ ] Cached content never downgrades (unit test).
  - [ ] Low-data mode forces previews (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (media verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### STR-005 Performance diagnostics view

- **Parent / sub-features:** DSH-005.
- **What it does:** an advanced screen shows the app's own performance numbers: cold start, home render, search latency, against their budgets.
- **Rules and edge cases:**
  1. Numbers come from local instrumentation only, per ANL-001, and never leave the device.
  2. Budgets show as lines on the same view so regressions are visible to the learner.
  3. The view copies a text report for support with one action.
  4. Numbers reset per app version; the view says which version they cover.
  5. No micro-optimizations settings exist; this view is informational.
- **Data:** Instrumentation rows.
- **API and events:** Local.
- **UI:** Diagnostics view.
- **Repo placement:** Settings; advanced.
- **Dependencies:** ANL-001, DSH-005, STG-005.
- **Acceptance:**
  - [ ] Report contains version and numbers (unit test).
  - [ ] No network call from this view (manual check).
- **Test plan:** Unit; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
