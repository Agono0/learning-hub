# 13.165 Data saver and bandwidth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: BND-001, BND-002, BND-003, BND-004, BND-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the BND block: data-saver choices for media, sync and downloads on metered connections. Sync mechanics live in `crypto-sync.ts`; this file covers learner-facing policy. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### BND-001 Data saver master switch

- **Parent / sub-features:** Parent surface: Settings -> Sync -> Data saver.
- **What it does:** a master data-saver switch gates heavy transfers: media downloads, pack downloads, and non-essential prefetch defer until unmetered.
- **Rules and edge cases:**
  1. The default follows the platform's metered-connection signal where available; otherwise off, documented.
  2. The switch states what it defers in a plain list.
  3. Manual downloads always work; data saver defers automatic transfers only, stated.
  4. The switch persists per device.
  5. The state shows in the sync surface (SYN block).
- **Data:** Per-device switch.
- **API and events:** Sync scheduling under crypto-sync transport.
- **UI:** Master switch.
- **Repo placement:** Settings -> Sync -> Data saver.
- **Dependencies:** OFF-001, SYN-002.
- **Acceptance:**
  - [ ] Defer list accuracy (code review check).
  - [ ] Manual override (unit test).
- **Test plan:** Code review; unit.
- **Sources:** crypto-sync.ts anchor.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### BND-002 Media quality on metered connections

- **Parent / sub-features:** Parent surface: Settings -> Sync -> Data saver.
- **What it does:** media surfaces (images in decks, audio) offer lower-bandwidth variants on metered connections; the learner chooses the policy.
- **Rules and edge cases:**
  1. Choices: always original, adaptive (lower variant when metered), always lower; default adaptive.
  2. Lower variants state their tradeoff (resolution, bitrate) in the media surface info.
  3. Exam media follows ARE-679 rules; data saver never compromises exam delivery, stated.
  4. Original-quality download per item remains available as a manual action.
  5. The choice persists per device.
- **Data:** Per-device media policy.
- **API and events:** Media pipeline per media.ts.
- **UI:** Media policy chooser.
- **Repo placement:** Settings -> Sync -> Data saver; media surfaces.
- **Dependencies:** ARE-679, BND-001, MED-001.
- **Acceptance:**
  - [ ] Exam exemption (code review check).
  - [ ] Manual original (unit test).
- **Test plan:** Code review; unit.
- **Sources:** media.ts anchor.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### BND-003 Sync cadence under data saver

- **Parent / sub-features:** Parent surface: Settings -> Sync -> Data saver.
- **What it does:** under data saver, background sync shifts to a documented cadence (on open plus hourly) with manual sync always available.
- **Rules and edge cases:**
  1. The cadence states on the sync surface while data saver is on.
  2. Outbox sends (shares, workspace posts) are never delayed by data saver; only background pulls defer, stated.
  3. The learner triggers sync manually from the sync surface at any time.
  4. Conflicts surface normally; cadence never hides them (SYN rules).
  5. The behavior documents in help.
- **Data:** None beyond the master switch.
- **API and events:** Sync scheduling.
- **UI:** Sync surface cadence note.
- **Repo placement:** Settings -> Sync -> Data saver; Settings -> Sync.
- **Dependencies:** BND-001, SYN-001.
- **Acceptance:**
  - [ ] Outbox immediacy (code review check).
  - [ ] Cadence note rendering (UI test).
- **Test plan:** Code review; UI.
- **Sources:** crypto-sync.ts anchor.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### BND-004 Download queue transparency

- **Parent / sub-features:** Parent surface: Settings -> Sync -> Data saver.
- **What it does:** deferred downloads list in a queue view with sizes and a per-item download-now action; the queue clears on unmetered connection.
- **Rules and edge cases:**
  1. Each item shows name, size and source surface.
  2. The queue persists across restarts (JRN pattern).
  3. Queue notifications follow NTF rules; no per-item notifications, one summary at most, documented.
  4. The queue states the current connection status as the app detects it, with a refresh action.
  5. Failed items stay listed with their error (ERR rules) until resolved or dismissed.
- **Data:** Queue rows.
- **API and events:** Download scheduling.
- **UI:** Queue view.
- **Repo placement:** Settings -> Sync -> Data saver.
- **Dependencies:** BND-001, JRN-001, NTF-002.
- **Acceptance:**
  - [ ] Queue persistence (unit test).
  - [ ] Summary notification cap (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### BND-005 Usage estimates

- **Parent / sub-features:** Parent surface: Settings -> Sync -> Data saver.
- **What it does:** the surface shows app transfer estimates (last 30 days, split by category) computed locally from transfer logs.
- **Rules and edge cases:**
  1. Estimates label as app-measured approximations, never billing data, stated.
  2. Categories are sync, media, packs, other; the split lists with sizes.
  3. No transfer content logs, only sizes and categories (DGN rules).
  4. The estimate resets monthly; history is not kept, stated.
  5. The surface links platform data-usage tools where the platform offers them.
- **Data:** Local transfer counters.
- **API and events:** Local logs.
- **UI:** Usage surface.
- **Repo placement:** Settings -> Sync -> Data saver.
- **Dependencies:** BND-001, DGN-002.
- **Acceptance:**
  - [ ] Approximation labeling (copy check).
  - [ ] Size-only logging (code review check).
- **Test plan:** Copy check; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Sizes render per FMT rules.
