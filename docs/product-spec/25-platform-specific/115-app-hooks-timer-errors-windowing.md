# App-wide hooks: global timer, focus notifier, API errors, id params and windowing

Grounded in `apps/web/src/lib/{use-global-timer,use-max-focus-notifier,use-api-error,use-id-param,use-windowed-list}.tsx/ts` (headers and bodies read this session).

### PLAT-991 Global focus timer provider

- **What it does:** lib/use-global-timer.tsx owns the one focus timer for the whole app: mounted once in `Providers`, consumed by pages through `useGlobalTimer`, with no page owning timer state.
- **Repo placement:** `apps/web/src/lib/use-global-timer.tsx`.
- **Rules:**
  - One timer, app-wide: pages consume the provider; a page-local timer that survives navigation is a defect.
  - Engine state persists to localStorage with a wall-clock `endsAt`, so a reload or app restart resumes the exact same session, drift-free; elapsed-time storage would drift by the time spent closed.
  - The provider reconciles on `visibilitychange`, so returning to a backgrounded tab corrects the display immediately.
  - Completion produces exactly three effects: a canonical focus-session PATCH (XP flows through the one grading path), a notification through the Notification Center gate (channels `focus_complete` / `break_complete`), and a toast for the foreground case.
  - Completion events are derived, not stored: the engine state plus the clock decides what completed.
- **Acceptance:**
  - [ ] Reloading mid-session resumes with the correct remaining time.
  - [ ] Completing a session issues one PATCH, one gated notification, and one toast, never two PATCHes.
  - [ ] Backgrounding for the full session length still completes exactly once on return.
- **Baseline:** [x] Implemented: `apps/web/src/lib/use-global-timer.tsx` shipped.
- **Dependencies:** PLAT-965 (notification gate), DISC-393, DISC-379.
- **Notes:** The wall-clock `endsAt` design is what makes the timer survive restarts without a server.

### PLAT-992 Max Focus session notifier

- **What it does:** lib/use-max-focus-notifier.tsx is one app-wide watcher (M2-31) routing the lock's engaged/unlocked transitions through the Notification Center gate on the `max_focus` channel.
- **Repo placement:** `apps/web/src/lib/use-max-focus-notifier.tsx`.
- **Rules:**
  - Engaged produces a persistent "session running" toast: on web hosts it is delivered with `requireInteraction` and a shared `tag`, so it stays on screen and replaces itself instead of stacking; native hosts send their plain equivalent.
  - Unlocked replaces the toast (same tag) with the lock-lifted message; the exact ending (timer, PIN, battery, tamper) is narrated by the post-session report card (M2-34), so the toast copy stays honest without extra fetches.
  - The watcher is mounted once in `Providers`; pages never subscribe to lock transitions themselves.
  - Notification delivery always passes through the center gate; a direct Notification API call bypasses user mute settings and is a defect.
- **Acceptance:**
  - [ ] Two engage events in a row leave exactly one persistent toast.
  - [ ] Unlock replaces the running toast rather than stacking a second one.
  - [ ] With the `max_focus` channel muted, no toast appears.
- **Baseline:** [x] Implemented: `apps/web/src/lib/use-max-focus-notifier.tsx` shipped.
- **Dependencies:** PLAT-934, PLAT-965.
- **Notes:** The shared-tag pattern is the web-standard way to replace notifications; the native equivalent is the platform's own replace-by-id.

### PLAT-993 API error presentation hook

- **What it does:** lib/use-api-error.ts is the one hook for presenting request failures: it bridges core's error classification to the kit's Toast and Callout.
- **Repo placement:** `apps/web/src/lib/use-api-error.ts`.
- **Rules:**
  - Hand the hook any thrown value (a react-query `error`, a caught fetch failure) and get a classified `AppError` back plus an optional toast; pages stop hand-rolling "Something went wrong" strings.
  - Classification is core's `classifyError`; the hook adds presentation only, so every surface describes the same failure the same way.
  - The hook exposes the most recent classified error (null when none) for inline callouts alongside the toast path.
  - One voice for every failure: new pages use this hook rather than inventing copy.
- **Acceptance:**
  - [ ] The same network failure renders identical copy on two different pages.
  - [ ] A non-Error thrown value still classifies and presents.
  - [ ] Clearing state returns the hook to the null-error state.
- **Baseline:** [x] Implemented: `apps/web/src/lib/use-api-error.ts` shipped.
- **Dependencies:** PLAT-941 (the failing requests), DISC-370 (core errors).
- **Notes:** Centralizing the voice matters for support: users screenshot one phrasing, and it maps to one classification.

### PLAT-994 Positive-integer id query param

- **What it does:** lib/use-id-param.ts reads the positive-integer `?id=` of the current page, returning null when the parameter is absent or invalid.
- **Repo placement:** `apps/web/src/lib/use-id-param.ts`.
- **Rules:**
  - Course and lesson pages use query params instead of `[id]` route segments because the native apps ship a static export, which cannot pre-render pages for ids that only exist at runtime.
  - The hook accepts only positive integers: zero, negatives, decimals, and non-numeric values all return null.
  - Components using the hook must render inside a `<Suspense>` boundary, a Next.js static-export requirement for `useSearchParams`.
  - Null means "no valid selection": pages render their picker state, never a guessed id.
- **Acceptance:**
  - [ ] `?id=0`, `?id=-3`, and `?id=abc` all behave as no selection.
  - [ ] The static export builds with the page under Suspense.
  - [ ] `?id=42` selects entity 42.
- **Baseline:** [x] Implemented: `apps/web/src/lib/use-id-param.ts` shipped.
- **Dependencies:** PLAT-930 (the static-export constraint driving the pattern).
- **Notes:** This is the canonical example of the static-export constraint shaping URL design across the app.

### PLAT-995 Dependency-free windowed list

- **What it does:** lib/use-windowed-list.ts is fixed-row windowing with no dependency: one scroll listener and one state slot render only the visible slice of a long list.
- **Repo placement:** `apps/web/src/lib/use-windowed-list.ts`.
- **Rules:**
  - The pure `windowRange` math decides visible rows from scroll position, plus `overscan` rows above and below so fast scrolling never shows blank space.
  - The consumer renders three parts: an outer scroll container, an inner spacer with the full virtual height, and only the visible slice; 1,200 rows cost about 15 DOM nodes.
  - Rows must be uniform height (`rowHeight`); the fixed-height assumption is what keeps the math O(1), and variable-height lists need measurement machinery that is not worth a dependency here.
  - The hook adds no library to the bundle; virtualization stays dependency-free by design.
  - Row identity in the slice must key by stable id, not index within the window, so edits do not scramble rows.
- **Acceptance:**
  - [ ] A 1,200-row list mounts only the visible rows plus overscan.
  - [ ] Fast scrolling to the bottom shows no blank gap.
  - [ ] Editing a row in place keeps scroll position and row identity.
- **Baseline:** [x] Implemented: `apps/web/src/lib/use-windowed-list.ts` shipped.
- **Dependencies:** none beyond React.
- **Notes:** If a list ever needs variable heights, the choice is a measured-rows variant, not a heavier dependency, per the header's own rationale.
