# 36.1 Attention model and tones

**Status:** reachable - `apps/web/src/components/AppShell.tsx` exists and the import graph reaches it; `packages/core/tests/agenda.test.ts` imports it; not driven in a browser.

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: derived from `packages/core/src/notifications.ts`, `apps/web/src/server/handlers/dashboard/route.ts` and `apps/web/src/components/NotificationBell.tsx` on branch docs/product-spec-1. Template: `../00-entry-template.md`. Prefix NTI is used because NTF is already taken by folder 13 (settings and notification delivery policy).

### NTI-101 Three tones and the bell badge count

- **Parent / sub-features:** NTI (attention model). Children: none. Sibling entries NTI-102, NTI-121, NTI-122.
- **What it does:** every needs-attention item carries one of three tones: `info`, `warning` or `danger`. The tone sets the text colour of the item in the bell panel and decides whether the item adds to the red badge on the bell. Info items appear in the list but never in the badge, so a pile of due cards alone does not make the bell look urgent.
- **Rules and edge cases:**
  1. The tone type is the closed union `NotificationTone` in `notifications.ts`. A new tone needs a matching entry in `TONE_STYLE` in `NotificationBell.tsx`.
  2. An unknown tone string falls back to the `text-secondary` class, so a future tone renders as an info item and not as an unstyled row.
  3. The badge count is `items.filter(n => n.tone !== 'info').length`. With only a due-cards item and unfinished lessons, the count is 0 and no badge shows.
  4. The accessible label adds "(N need attention)" only when the count is above zero, so a screen reader hears nothing extra on a calm day.
  5. The badge counts items, not underlying facts. Two exam items count as 2 even when both are for the same course.
- **Data:** no stored data. Items are derived on each `GET /api/dashboard` call and are not persisted.
- **API and events:** `notifications: NotificationItem[]` in the `DashboardData` payload of `apps/web/src/server/handlers/dashboard/route.ts`. No events.
- **UI:** bell icon button in `AppShell.tsx` (sidebar on wide screens, top bar on phones). Panel states: closed, open with items, open and empty, loading (no items yet, since the query has no data).
- **Repo placement:** core `packages/core/src/notifications.ts`; web `apps/web/src/components/NotificationBell.tsx`; tests `packages/core/tests/notifications.test.ts`, `apps/web/tests/ui/notification-bell.spec.ts` (Playwright, read: one bell at 390, 800 and 1280 px, panel inside the viewport).
- **Dependencies:** NTI-102, NTI-111, NTI-121, NTI-122.
- **Acceptance:**
  - [x] Three tones exist and the bell colours each one.
  - [x] Info items are excluded from the badge count.
  - [ ] A component test asserts the badge is hidden for an info-only list and shows the right number for a mixed list.
- **Test plan:** component test with a mocked dashboard payload; manual: seed 5 due cards only, confirm the bell has no badge, then add an exam inside 3 days and confirm the badge reads 1.
- **Sources:** `packages/core/src/notifications.ts` (read), `apps/web/src/components/NotificationBell.tsx` (read).
- **Baseline:** [x] tones and badge rule shipped in `NotificationBell.tsx`; no component test found.
- **Arabic and RTL:** the panel is anchored with `right-0`, a physical property, so it opens toward the wrong edge in RTL. It needs `end-0`. Badge digits follow the numeral setting.

### NTI-102 Needs attention is not the agenda

- **Parent / sub-features:** NTI-101. Children: none.
- **What it does:** the bell answers "what would I miss if I did nothing", while the Today agenda answers "what could I do next". Both are built from the same dashboard facts, but they are separate pure functions with different rules, and the product keeps them separate so the bell stays short.
- **Rules and edge cases:**
  1. `buildNotifications` includes a streak-at-risk item. `buildAgenda` in `packages/core/src/agenda.ts` has no streak item.
  2. The agenda includes every exam with `daysLeft >= 0`. The bell takes at most two exams and has no day filter.
  3. The agenda adds focus block, daily quest and journal rows. The bell never does, because none of them is a thing that is lost if skipped.
  4. Item order in the bell is fixed: exams, due cards, streak, unfinished lessons. It does not sort by tone, so a warning streak item can sit above nothing but an info lesson, and a danger exam always leads.
  5. The most items one call can return is six: two exams, one due, one streak, two lessons.
  6. When no fact qualifies the list is empty and the panel says all is quiet.
- **Data:** none stored. Both lists are built in the same handler call from `dueCount`, `upcomingExams`, `inProgress` and the streak row.
- **API and events:** both lists travel in `DashboardData` as `agenda` and `notifications`.
- **UI:** bell panel titled "Needs attention", Today page agenda. The two never share a component.
- **Repo placement:** `packages/core/src/notifications.ts`, `packages/core/src/agenda.ts`, dashboard handler.
- **Dependencies:** NTI-101, NTI-121, NTI-131.
- **Acceptance:**
  - [x] The bell and the agenda are built by separate functions with different inputs.
  - [x] Empty facts return an empty list (`notifications.test.ts`, first case).
  - [ ] A test asserts the six-item upper bound and the fixed order with all facts present.
- **Test plan:** unit test with maximum facts; manual: compare the bell and the agenda for the same day and confirm the streak appears only in the bell.
- **Sources:** `packages/core/src/notifications.ts`, `packages/core/src/agenda.ts`, `apps/web/src/server/handlers/dashboard/route.ts` (all read).
- **Baseline:** [~] behaviour shipped; the six-item bound and ordering are not asserted by a test.
- **Arabic and RTL:** no direction-specific behavior in the derivation. List order is logical, not visual.

### NTI-103 Bell panel states and silent fetch failure

- **Parent / sub-features:** NTI-101. Children: none.
- **What it does:** the bell panel opens on click, closes on an outside click or on choosing an item, and shows either the item list or an all-quiet message. It has no loading or error state, so a failed or pending dashboard request looks the same as a calm day.
- **Rules and edge cases:**
  1. AS-BUILT: items are `data?.notifications ?? []`. While the query is pending, or after it fails, `items` is empty and the panel says "Nothing needs attention, all quiet". That is false if the request failed.
  2. The outside-click listener is added only while the panel is open and is removed on close or unmount.
  3. Choosing an item closes the panel before navigation.
  4. The panel width is 20rem, capped to the viewport width minus 2rem, so it fits a phone.
  5. The button label gains a count only when the badge count is above zero.
  6. Proposal: a pending state shows a quiet placeholder and an error state shows "could not load" with a retry, so silence is never read as safety.
- **Data:** none; uses the dashboard query under `queryKeys.dashboard`.
- **API and events:** `GET /api/dashboard`.
- **UI:** states today: closed, open with items, open empty. Missing: loading, error, offline.
- **Repo placement:** `apps/web/src/components/NotificationBell.tsx`; PROPOSED test: new `apps/web/tests/ui/notification-bell-panel.spec.ts` (Playwright; apps/web vitest is node-only, so a `.test.tsx` cannot render the bell). The existing `apps/web/tests/ui/notification-bell.spec.ts` answers every API call with 200 and does not cover pending, error or retry.
- **Dependencies:** NTI-101.
- **Acceptance:**
  - [ ] A failed request shows an error line, not the all-quiet text.
  - [ ] A pending request does not show the all-quiet text.
  - [x] An outside click closes the open panel.
- **Test plan:** component test with a rejected and a pending query; manual: stop the server and open the bell.
- **Sources:** `apps/web/src/components/NotificationBell.tsx` (read).
- **Baseline:** [~] open, close and empty states shipped; loading and error states missing.
- **Arabic and RTL:** the panel opens with `right-0`; see NTI-101. The all-quiet message needs translation.

### NTI-105 No bell on the tablet rail

- **Parent / sub-features:** NTI-101. Children: none.
- **What it does:** AppShell renders three navigation layouts: the sidebar from the large breakpoint up, a narrow rail for tablets, and a phone top bar. The bell is mounted in the sidebar and in the phone top bar, and not in the rail, so at tablet widths the learner has no bell at all.
- **Rules and edge cases:**
  1. AS-BUILT: `NotificationBell` is referenced twice in `AppShell.tsx`, once inside `Sidebar` and once inside `PhoneChrome`. `Rail` has no reference.
  2. The sidebar is shown at `lg` and above, the rail at `md` up to below `lg`, and the phone bar below `md`. Widths in the tablet band therefore show no attention list and no reminder switch.
  3. Both the sidebar and the phone bar are in the DOM at the same time, with CSS hiding one. Two bell instances run together (see NTI-104).
  4. Fix options: add the bell to `Rail`, or keep one bell in a shared header. The second option also removes the double instance.
  5. The rail is narrow, so a bell with a panel needs the panel anchored to open inward.
- **Data:** none.
- **API and events:** none.
- **UI:** rail gains a bell button with the same badge.
- **Repo placement:** `apps/web/src/components/AppShell.tsx` (`Rail`).
- **Dependencies:** NTI-101, NTI-104.
- **Acceptance:**
  - [ ] A tablet-width viewport shows the bell with its badge.
  - [ ] The panel stays inside the viewport on the rail.
- **Test plan:** visual check at the three breakpoints; manual resize.
- **Sources:** `apps/web/src/components/AppShell.tsx` (`Sidebar`, `Rail`, `PhoneChrome`, `AppShell`, read).
- **Baseline:** [x] built: `AppShell.tsx` renders the bell in the tablet rail with `align="start"`; no rail-specific viewport test found.
- **Arabic and RTL:** the rail sits at the left edge in LTR and must move to the right edge in RTL; the panel anchor flips with it.
