# 13.98 Cache and TTL policies (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: TTL-001, TTL-002, TTL-003, TTL-004, TTL-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### TTL-001 Cache classes and defaults

- **Parent / sub-features:** STG-001.
- **What it does:** every cacheable thing belongs to a documented class (media previews, shared deck snapshots, update metadata) with a default TTL.
- **Rules and edge cases:**
  1. The class table lives in settings with per-class size and TTL shown.
  2. Defaults favor freshness for learning content and economy for media, stated per class.
  3. Classes never cache private content beyond its source's retention.
  4. The table is versioned in the repo; changes note in release notes (UPG-003).
  5. No class caches secrets or keys at any TTL.
- **Data:** Cache class config.
- **API and events:** Cache layer; storage routes.
- **UI:** Cache class table.
- **Repo placement:** Settings; storage.
- **Dependencies:** STG-001, STG-003, UPG-003.
- **Acceptance:**
  - [ ] Class table complete vs code (CI test).
  - [ ] No secret caching (unit test).
- **Test plan:** CI; unit.
- **Sources:** Repo code (update verified); our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### TTL-002 Manual refresh controls

- **Parent / sub-features:** TTL-001.
- **What it does:** each cached surface offers refresh-now, and the settings screen offers per-class purge with size feedback.
- **Rules and edge cases:**
  1. Refresh-now shows last-refresh age beside the action.
  2. Purge reports freed space immediately after running.
  3. Purge never deletes source data, only derived copies; the confirm says so.
  4. Refresh failures show the error and keep the stale copy, marked stale.
  5. Refresh scheduling stays automatic; manual actions only accelerate.
- **Data:** Refresh timestamps per class.
- **API and events:** Cache layer.
- **UI:** Refresh and purge actions.
- **Repo placement:** Settings; storage; per-surface.
- **Dependencies:** STG-001, TTL-001.
- **Acceptance:**
  - [ ] Purge frees reported space (unit test).
  - [ ] Stale marking on failure (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### TTL-003 Metered-connection behavior

- **Parent / sub-features:** TTL-001.
- **What it does:** on connections the OS marks metered, cache refreshes defer and media classes pause, with a per-session override.
- **Rules and edge cases:**
  1. The deferral state shows on the cache screen with an override action.
  2. The override lasts until the network changes or the session ends, stated.
  3. User-initiated refreshes always run, metered or not, with a size note where known.
  4. Update checks follow the update module's own policy (UPG block), linked not duplicated.
  5. The metered signal comes from the OS only; the app never guesses from speed.
- **Data:** Metered state; override flag per session.
- **API and events:** Cache layer; OS network APIs.
- **UI:** Metered notice.
- **Repo placement:** Settings; storage.
- **Dependencies:** TTL-001, UPG-001.
- **Acceptance:**
  - [ ] Deferral on metered (integration test where supported).
  - [ ] Override scoped (unit test).
- **Test plan:** Integration; unit.
- **Sources:** OS network APIs; our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### TTL-004 Shared-content cache honesty

- **Parent / sub-features:** TTL-001.
- **What it does:** cached shared decks and exams (FED, ARE blocks) display their snapshot age and refetch policy where they render.
- **Rules and edge cases:**
  1. The age shows in relative time with the exact instant on long-press or tooltip.
  2. Subscribed content refetches per its channel's cadence (FED-001 rules); the cache never invents fresher state.
  3. A removed upstream item keeps its last snapshot with a clear removed-upstream marker where the channel reports removal.
  4. Cache-only access never implies current availability; copy states it may have changed.
  5. Purge of these caches re-fetches on next view with a loading state.
- **Data:** Snapshot timestamps per item.
- **API and events:** Cache layer; share routes.
- **UI:** Age displays.
- **Repo placement:** Library; shared content surfaces.
- **Dependencies:** FED-001, TTL-001, TTL-002.
- **Acceptance:**
  - [ ] Age rendered (UI test).
  - [ ] Removed marker (unit test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (share verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### TTL-005 Cache eviction and low-storage

- **Parent / sub-features:** TTL-001.
- **What it does:** eviction runs least-recently-used per class when storage pressure hits, protecting anything the learner pinned.
- **Rules and edge cases:**
  1. Pinned items (downloaded packs, saved media) never evict automatically; they are not cache.
  2. Eviction reports in the storage screen's history (STG-002).
  3. Eviction never runs mid-session or mid-exam; it schedules to idle.
  4. The eviction order is documented and test-covered.
  5. After eviction, affected surfaces show refetch affordances, not errors.
- **Data:** Eviction log rows.
- **API and events:** Cache layer; storage routes.
- **UI:** Eviction history lines.
- **Repo placement:** Settings; storage.
- **Dependencies:** ARE-055, STG-002, TTL-001.
- **Acceptance:**
  - [ ] Pinned items survive (unit test).
  - [ ] Idle-only scheduling (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
