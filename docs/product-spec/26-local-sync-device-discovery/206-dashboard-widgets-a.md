# Device sync: dashboard widgets A (next up, timer, daily loop, analytics glimpse, today hero)

Grounded in `apps/web/src/components/dashboard/{NextUpCard,TimerWidget,DailyLoopWidget,AnalyticsGlimpseWidget,TodayHero}.tsx` (read this session).

### DISC-901 Next up card contract

- **What it does:** NextUpCard.tsx (90 lines) gives one calm, obvious answer to what to do now.
- **Repo placement:** `apps/web/src/components/dashboard/NextUpCard.tsx`.
- **Rules:**
  - Takes the top item of the prioritized agenda and shows it as a single focal card with a one-tap action, plus a three-dot glance at today's rings (reviews, focus, XP).
  - Renders nothing when the agenda is empty.
  - Pure CSS with no animation library, so it does not overlap the motion work.
  - Agenda item kinds (exam, review, lesson, focus, quest, journal) map through `ICONS` and `VERBS` Records keyed on the `AgendaItem['kind']` union from `@learning-hub/core/agenda`.
- **Acceptance:**
  - [ ] The top agenda item renders as one focal card with its action.
  - [ ] An empty agenda renders nothing.
- **Baseline:** [x] Implemented: `apps/web/src/components/dashboard/NextUpCard.tsx` shipped.
- **Dependencies:** `@learning-hub/core/agenda`; the dashboard route's `DashboardData`.
- **Notes:** Record-keyed-on-union config per the family pattern (PLAT-1375).

### DISC-902 Dashboard timer widget contract

- **What it does:** TimerWidget.tsx (189 lines) surfaces the global focus timer on the home page.
- **Repo placement:** `apps/web/src/components/dashboard/TimerWidget.tsx`.
- **Rules:**
  - When a timer is running it leads with the live clock and one primary control; when idle it offers calm quick-starts of 15, 25, 45, or 60 minutes.
  - Everything renders from the pure engine state (`useGlobalTimer`), so it always agrees with the nav chip (PLAT-1408) and the focus page.
  - The widget carries its own panel card; the header records audit note G2 (it was the only full-width row without one), recorded descriptively.
- **Acceptance:**
  - [ ] Running state shows the live clock matching the nav chip.
  - [ ] Idle state shows the four quick-start durations.
- **Baseline:** [x] Implemented: `apps/web/src/components/dashboard/TimerWidget.tsx` shipped.
- **Dependencies:** `@/lib/use-global-timer`; ProgressRing, Button, Badge from the ui kit.
- **Notes:** Uses framer-motion springs under the repo's motion helpers.

### DISC-903 Daily loop widget contract

- **What it does:** DailyLoopWidget.tsx (171 lines) shows the review loop: two progress rings for the due queue and reviews logged today against a soft target.
- **Repo placement:** `apps/web/src/components/dashboard/DailyLoopWidget.tsx`.
- **Rules:**
  - Pure display: everything comes from the dashboard payload with no fetches of its own, refreshing whenever `queryKeys.dashboard` invalidates, including on focus completion.
  - Focus minutes, level, and streak live in the Today hero stat tiles, so this widget never repeats them: each number on Today has exactly one home.
  - Display-only by design: no CTAs here; the page's primary action stays in the header.
- **Acceptance:**
  - [ ] Both rings render from the dashboard payload.
  - [ ] No focus-minutes, level, or streak numbers appear in this widget.
- **Baseline:** [x] Implemented: `apps/web/src/components/dashboard/DailyLoopWidget.tsx` shipped.
- **Dependencies:** dashboard payload; `@/lib/query-keys`; SectionHeader (DISC-906 folder sibling in components/ui).
- **Notes:** The one-home-per-number rule is stated in the header.

### DISC-904 Analytics glimpse widget contract

- **What it does:** AnalyticsGlimpseWidget.tsx (220 lines) is a half-span preview of the analytics page: a 30-day review heatmap plus a next-7-days due forecast.
- **Repo placement:** `apps/web/src/components/dashboard/AnalyticsGlimpseWidget.tsx`.
- **Rules:**
  - Runs its own query against `GET /api/analytics` (same endpoint and field shapes as the analytics page: `heatmap` and `forecast`) with a 5-minute staleTime.
  - Hand-rolled rendering (tinted spans and flex bars) in the analytics page's house style; no chart library.
  - Honest states: Skeleton while loading, Callout on failure, an honest line when there is no data.
  - Motion is transform/opacity only, client-side only when `motionOK()`; reduced-motion, e-ink, and no-JS users get the static render and SSR HTML always shows the final state.
  - Accessibility (header audit note G4, recorded descriptively): heatmap squares and forecast bars expose data as `role="img"` plus `aria-label`; hover titles remain for sighted users.
- **Acceptance:**
  - [ ] Heatmap and forecast render from `/api/analytics`.
  - [ ] With reduced motion, the static render shows immediately.
- **Baseline:** [x] Implemented: `apps/web/src/components/dashboard/AnalyticsGlimpseWidget.tsx` shipped.
- **Dependencies:** `/api/analytics` route; `@/lib/motion`; apiGet transport seam (PLAT-1375).
- **Notes:** One motion mechanism per container, per the header.

### DISC-905 Today hero contract

- **What it does:** TodayHero.tsx (161 lines) picks and presents what the learner should do right now.
- **Repo placement:** `apps/web/src/components/dashboard/TodayHero.tsx`.
- **Rules:**
  - `nextAction` chooses from data the dashboard already has, in this order: due cards, then the most pressing agenda item, then an open loop, then a calm default; one answer, one action, the rest of the page recedes.
  - Uses `FOCUS_TARGET_MINUTES` from `@learning-hub/core/agenda` and `levelFromXp` / `levelProgress` from `@learning-hub/core/xp`.
  - The action shape is a discriminated union of kind review, agenda, loop, or start, with title, detail, href, and cta.
- **Acceptance:**
  - [ ] `nextAction` returns the due-cards action whenever cards are due.
  - [ ] With nothing due and no agenda, it returns the calm default.
- **Baseline:** [x] Implemented: `apps/web/src/components/dashboard/TodayHero.tsx` shipped.
- **Dependencies:** `@learning-hub/core/agenda`; `@learning-hub/core/xp`; BentoTile from the ui kit.
- **Notes:** The priority order is fixed in `nextAction` and unit-testable.
