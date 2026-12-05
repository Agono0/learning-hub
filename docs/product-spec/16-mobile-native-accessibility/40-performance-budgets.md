# 16.40 Performance budgets

**Status:** reachable - `apps/web/public/sw.js` exists and the import graph reaches it; `packages/core/tests/perf-record.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover startup, memory, bundle, battery, network, smoothness, low end devices and records. Core native work is 16.3.

### SPD-001 Startup time budget

- **Parent / sub-features:** SPD-000 speed. Children SPD-002 to SPD-008.
- **What it does:** Cold start reaches an interactive home in a budget on a mid range device, measured not guessed.
- **Rules and edge cases:**
  1. Budget: 2 seconds mid range mobile, 1 second desktop (proposal, unmeasured).
  2. Work after first paint is deferred.
  3. Measurements run on a fixed device list.
  4. Regressions beyond 10 percent fail CI once a baseline exists.
  5. Results are stored per release.
  6. Unmeasured values are labeled.
- **Data:** perf files.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/perf/startup.ts` (new), tests `packages/core/tests/startup.test.ts` (new)
- **Dependencies:** IRQ-001, HLT-001
- **Acceptance:**
  - [ ] Budget stated.
  - [ ] Deferred work.
  - [ ] Baseline then gate.
  - [ ] Labeled unmeasured.
- **Test plan:** benchmark.
- **Sources:** no measurements exist yet (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SPD-002 Memory budget

- **Parent / sub-features:** SPD-001.
- **What it does:** Memory stays under a stated limit with large documents and long ink sessions.
- **Rules and edge cases:**
  1. Budget: 300 MB mobile (proposal).
  2. Large lists virtualize.
  3. Images decode at display size.
  4. Caches are capped and evictable.
  5. Low memory warnings free caches.
  6. Leaks are checked in a soak test.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/perf/memory.ts` (new), tests `packages/core/tests/memory.test.ts` (new)
- **Dependencies:** DCT-003, UND-006
- **Acceptance:**
  - [ ] Budget stated.
  - [ ] Virtualized.
  - [ ] Cache caps.
  - [ ] Soak test.
- **Test plan:** soak test.
- **Sources:** unmeasured (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SPD-003 Bundle size budget for web

- **Parent / sub-features:** SPD-001.
- **What it does:** The web bundle has a size budget and large features load on demand.
- **Rules and edge cases:**
  1. Initial JS budget 250 KB compressed (proposal).
  2. Ink and reader load lazily.
  3. A size report runs in CI.
  4. Third party libraries need a size note.
  5. No unused polyfills.
  6. Service worker caches by version.
- **Data:** report.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/perf/bundle.ts` (new), tests `packages/core/tests/bundle.test.ts` (new)
- **Dependencies:** SYS-005
- **Acceptance:**
  - [ ] Budget stated.
  - [ ] Lazy features.
  - [ ] CI report.
  - [ ] Library notes.
- **Test plan:** CI.
- **Sources:** `apps/web/public/sw.js` (verified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SPD-004 Battery budget

- **Parent / sub-features:** SPD-001.
- **What it does:** Background work and ink rendering stay within a stated battery budget, tested on real devices.
- **Rules and edge cases:**
  1. Budget per hour of drawing and reading (values open).
  2. Background sync batches.
  3. No wake locks without a visible state.
  4. Audio and timers noted.
  5. Results recorded from real devices only.
  6. Heavy features show a battery note.
- **Data:** records.
- **API and events:** none.
- **UI:** a battery note.
- **Repo placement:** `packages/core/src/perf/battery.ts` (new), tests `packages/core/tests/battery.test.ts` (new)
- **Dependencies:** BTH-001
- **Acceptance:**
  - [ ] Batched sync.
  - [ ] No silent locks.
  - [ ] Real device results.
  - [ ] Notes.
- **Test plan:** device test (unverified until run).
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SPD-005 Network use budget

- **Parent / sub-features:** SPD-001.
- **What it does:** Sync and downloads send only changes and compress payloads.
- **Rules and edge cases:**
  1. Delta sync.
  2. Image sizes limited.
  3. Retry with backoff.
  4. Metered rules from ONM-005.
  5. Payload size logged without content.
  6. A test checks a day of use totals.
- **Data:** counters.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/perf/network.ts` (new), tests `packages/core/tests/network.test.ts` (new)
- **Dependencies:** ONM-005, LOG-001
- **Acceptance:**
  - [ ] Delta sync.
  - [ ] Backoff.
  - [ ] Totals test.
  - [ ] No content logged.
- **Test plan:** test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SPD-006 Scroll and input smoothness

- **Parent / sub-features:** SPD-001.
- **What it does:** Lists and readers keep a frame budget and respond to input within a limit.
- **Rules and edge cases:**
  1. Input response under 100 ms (proposal).
  2. Long tasks are split.
  3. Frame drops are counted in traces.
  4. Virtualization used.
  5. Animations use transform and opacity.
  6. A trace test runs on a large library.
- **Data:** traces.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/perf/smooth.ts` (new), tests `packages/core/tests/smooth.test.ts` (new)
- **Dependencies:** LOG-004
- **Acceptance:**
  - [ ] Input limit.
  - [ ] Split tasks.
  - [ ] Frame counts.
  - [ ] Large library test.
- **Test plan:** trace.
- **Sources:** unmeasured (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SPD-007 Performance on low end devices

- **Parent / sub-features:** SPD-001.
- **What it does:** A low end profile reduces effects and keeps core flows usable.
- **Rules and edge cases:**
  1. Detect low memory devices.
  2. Disable blur and heavy animation.
  3. Lower thumbnail sizes.
  4. Reader and capture stay fully usable.
  5. Profile is overridable.
  6. Tested on one low end device (unverified until run).
- **Data:** prefs.
- **API and events:** none.
- **UI:** a performance mode setting.
- **Repo placement:** `packages/core/src/perf/low-end.ts` (new), tests `packages/core/tests/low-end.test.ts` (new)
- **Dependencies:** MAG-006
- **Acceptance:**
  - [ ] Detection.
  - [ ] Effects off.
  - [ ] Core usable.
  - [ ] Override.
- **Test plan:** device test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SPD-008 Performance evidence record

- **Parent / sub-features:** SPD-001.
- **What it does:** A file per release stores measured numbers with devices and dates.
- **Rules and edge cases:**
  1. Only measured numbers.
  2. Device list recorded.
  3. Compared with budget.
  4. Failures flagged.
  5. Stored under `docs/perf/`.
  6. Unmeasured rows say not measured.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/perf/record.ts` (new), tests `packages/core/tests/record.test.ts` (new)
- **Dependencies:** HLT-001
- **Acceptance:**
  - [ ] Measured only.
  - [ ] Devices recorded.
  - [ ] Failures flagged.
  - [ ] Not measured stated.
- **Test plan:** process.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
