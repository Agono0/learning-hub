# Device sync: retention planner and study session (retention curve, retention planner studio, interleaving scheduler, workload balancer, study session studio)

Grounded in `apps/web/src/components/{retention-planner/RetentionCurve,retention-planner/RetentionPlannerStudio,InterleavingSchedulerModal,WorkloadBalancerModal,study-session/StudySessionStudio}.tsx` (read this session).

### DISC-916 Retention curve contract

- **What it does:** RetentionCurve.tsx (67 lines) plots modeled mean daily review minutes per tested retention as plain SVG.
- **Repo placement:** `apps/web/src/components/retention-planner/RetentionCurve.tsx`.
- **Rules:**
  - Plain SVG with no animation; renders null for an empty point set.
  - The y scale covers the budget and the largest modeled value plus 10% headroom.
  - The figure carries `role="img"` with an aria-label summarizing every point (retention: minutes) plus the budget line, so the chart is readable without sight.
  - Points are `GridPoint` from `@learning-hub/core`.
- **Acceptance:**
  - [ ] The aria-label lists every modeled point and the budget.
  - [ ] An empty points array renders nothing.
- **Baseline:** [x] Implemented: `apps/web/src/components/retention-planner/RetentionCurve.tsx` shipped.
- **Dependencies:** `@learning-hub/core` grid types; planner shared types.
- **Notes:** Consumed by the retention planner studio (DISC-917).

### DISC-917 Retention planner studio contract

- **What it does:** RetentionPlannerStudio.tsx (171 lines) models what a daily review budget buys at different target retentions.
- **Repo placement:** `apps/web/src/components/retention-planner/RetentionPlannerStudio.tsx`.
- **Rules:**
  - Inputs: a budget in minutes (valid 1 to 600) and a horizon picked from 30, 60, 90, or 180 days.
  - The planner runs through `POST /api/retention-planner` via the apiSend transport seam (PLAT-1375) as a react-query mutation.
  - Results render through RetentionCurve (DISC-916), AssumptionsBlock, and ApplyPanel (DISC-913), so the modeled numbers sit next to their assumptions and any apply step stays explicit.
- **Acceptance:**
  - [ ] An out-of-range budget disables the run.
  - [ ] Results render with the assumptions block visible.
- **Baseline:** [x] Implemented: `apps/web/src/components/retention-planner/RetentionPlannerStudio.tsx` shipped.
- **Dependencies:** `/api/retention-planner` route; DISC-913, DISC-916.
- **Notes:** Modeling only; applying a value stays with the apply panel.

### DISC-918 Interleaving scheduler modal contract

- **What it does:** InterleavingSchedulerModal.tsx (440 lines) is the interleaving practice scheduler and category discrimination studio.
- **Repo placement:** `apps/web/src/components/InterleavingSchedulerModal.tsx`.
- **Rules:**
  - Resolves blocked massed practice by shuffling cross-domain candidate items, maximizing category entropy, and injecting contrastive discrimination cues, per the header.
  - Scheduling computes through `computeInterleavingSchedule` from `@learning-hub/core/interleaving`, typed across `InterleavingItem` and `InterleavingResult`.
  - The header cites Rohrer and Taylor 2007 (shuffling mathematics problems improves learning) and Carvalho and Goldstone 2014 (category learning order effects) as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] A candidate set produces an interleaved schedule from the core engine.
  - [ ] Starting a schedule navigates into practice.
- **Baseline:** [x] Implemented: `apps/web/src/components/InterleavingSchedulerModal.tsx` shipped.
- **Dependencies:** `@learning-hub/core/interleaving`.
- **Notes:** Distinct from the interleaving studio covered in PLAT-1397; this is the scheduler modal.

### DISC-919 Workload balancer modal contract

- **What it does:** WorkloadBalancerModal.tsx (297 lines) visualizes 30-day upcoming review load, smooths peaks, sets easy days, and recovers overdue backlogs.
- **Repo placement:** `apps/web/src/components/WorkloadBalancerModal.tsx`.
- **Rules:**
  - Peak smoothing uses safe interval fuzz of plus or minus 5 percent; easy days can be set such as low-load weekends.
  - The header cites the repo's own rules: transport only through apiGet/apiSend, only card due dates are modified, and mobile-first layout working at 360px, all recorded descriptively.
  - Forecast data and mutations go through the apiGet/apiSend transport seam (PLAT-1375) with `queryKeys` invalidation.
- **Acceptance:**
  - [ ] Smoothing changes only due dates, within the 5 percent fuzz.
  - [ ] The layout works at 360px width.
- **Baseline:** [x] Implemented: `apps/web/src/components/WorkloadBalancerModal.tsx` shipped.
- **Dependencies:** workload API routes; `@/lib/query-keys`; transport seam (PLAT-1375).
- **Notes:** Card scheduling state lives in the cards repo (DISC-797).

### DISC-920 Study session studio contract

- **What it does:** StudySessionStudio.tsx (309 lines) builds targeted study sessions filtered by deck, tag, state, lapses, due window, and estimated recall.
- **Repo placement:** `apps/web/src/components/study-session/StudySessionStudio.tsx`.
- **Rules:**
  - Read-only until the user answers a card in the review queue themselves.
  - Start re-runs the same filters first; if the set changed since the preview, the studio shows the new list and waits instead of opening a different set than the one checked.
  - Filter constants (`DUE_WINDOWS`, `EMPTY_FORM`, `MAX_SESSION_CARDS`, `SORTS`, `STATE_NAMES`) and the query builder live in the study-session shared module; cards render through `SessionCard`.
  - Data comes through the apiGet transport seam (PLAT-1375).
- **Acceptance:**
  - [ ] A changed filter set blocks opening until the new preview is shown.
  - [ ] Sessions never exceed `MAX_SESSION_CARDS`.
- **Baseline:** [x] Implemented: `apps/web/src/components/study-session/StudySessionStudio.tsx` shipped.
- **Dependencies:** study-session shared module; `/api` session routes; transport seam (PLAT-1375).
- **Notes:** The re-check-on-start rule is the main honesty guarantee.
