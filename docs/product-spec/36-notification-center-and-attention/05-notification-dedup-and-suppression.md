# 36.5 Notification dedup and suppression

**Status:** reachable - `apps/web/src/components/NotificationBell.tsx` exists and the import graph reaches it; `packages/core/tests/notifications.test.ts` imports it; not driven in a browser.

Header: derived from `packages/core/src/notifications.ts`, `packages/core/tests/notifications.test.ts` and `apps/web/src/components/NotificationBell.tsx` on branch docs/product-spec-1. Delivery suppression (quiet hours, caps, DND) is folder 13 and is not restated here.

### NTI-141 Id-based dedup and duplicate ids

- **Parent / sub-features:** NTI-101. Children: none.
- **What it does:** each item has a stable id built from its kind and subject: `due`, `streak`, `exam:<title>`, `lesson:<lessonId>`. The module comment promises a deduped list, but the only mechanism is the id convention. The code never removes an item with an id it has already emitted.
- **Rules and edge cases:**
  1. Two exams with the same title no longer collide: `buildNotifications` builds `exam:<row id>` when the fact carries an id, and the dashboard handler passes `examDates.id` (both of its `buildNotifications` call sites). A fact that arrives without an id still gets a unique id through `uniqueId`, which suffixes a repeat with `#2`, so the bell never receives a duplicate React key.
  2. Exam titles are user text, so a title with punctuation or Arabic characters is used raw in the id. That is fine for equality but unsuitable as a storage key without normalisation.
  3. Lesson ids use the numeric lesson id and cannot collide with each other.
  4. The fixed ids `due` and `streak` are emitted once each by construction.
  5. A renamed exam gets a new id, so any future per-item state keyed by id (such as hidden or seen) would be lost on rename.
  6. Built: ids come from `exam:<examDates.id>`, and the title is display text only. The handler passes `id` and `courseId`, so the href can name the exact exam.
- **Data:** `examDates.id` is selected by the handler already but is not passed to `buildNotifications` today.
- **API and events:** the `id` field of each `NotificationItem`.
- **UI:** bell rows keyed by id; a duplicate shows as a console warning and possible missing row.
- **Repo placement:** `packages/core/src/notifications.ts`, dashboard handler exam mapping, tests `notifications.test.ts`.
- **Dependencies:** NTI-121, NTI-142.
- **Acceptance:**
  - [x] Lesson items use unique ids (existing cap test checks the prefix and count).
  - [x] A test with two same-title exams asserts two distinct ids: `exam:<id>` per row, and `exam:<title>#2` for the title-only fallback.
  - [x] Every id in the list is unique by construction through `uniqueId`.
- **Test plan:** unit tests; manual: add two exams with one title and open the bell.
- **Sources:** `packages/core/src/notifications.ts`, `apps/web/src/components/NotificationBell.tsx`, `apps/web/src/server/handlers/dashboard/route.ts` (read).
- **Baseline:** [x] `packages/core/src/notifications.ts` builds `exam:<row id>` and `uniqueId` enforces uniqueness; `apps/web/src/server/handlers/dashboard/route.ts` passes the exam row id. The spec's rule 6 proposal is what the code does, so the earlier AS-BUILT note described the handler's omission, not a missing feature.
- **Arabic and RTL:** ids are internal and direction-neutral. Titles shown beside them need bidi isolation.

### NTI-142 No dismiss and no seen state (gap)

- **Parent / sub-features:** NTI-141. Children: none.
- **What it does:** this entry states what is missing. The list is recomputed from facts on every fetch, so an item leaves only when its underlying fact changes: cards reviewed, a lesson finished, a streak day counted, an exam passed. The learner cannot dismiss an item, mark it read, or snooze it.
- **Rules and edge cases:**
  1. Today an item the learner does not intend to act on stays in the panel and, for warning and danger items, in the badge count until the fact clears.
  2. Proposal: a dismiss keeps a per-day record keyed by item id, and the item returns the next day only if its fact still holds.
  3. A danger exam item should not be dismissible for the final day, since silent loss is the failure the module exists to prevent.
  4. Dismiss state must be local to the profile and reset on date change; it never alters the underlying card, lesson or streak data.
  5. Dismissing an item must lower the badge count immediately without a refetch.
  6. Snooze would interact with the delivery gate and the daily cap, which folder 13 entry NTF-009 owns. The bell dismiss state is a separate, in-app concept.
- **Data:** none exists. A localStorage key or a settings JSON entry would hold dismissed ids with the day they were dismissed.
- **API and events:** none today; a dismiss would be client-only unless sync is wanted.
- **UI:** a small dismiss control per row and a "show dismissed" link; both new.
- **Repo placement:** `apps/web/src/components/NotificationBell.tsx`; optional core helper in `packages/core/src/notifications.ts`.
- **Dependencies:** NTI-141, NTI-101.
- **Acceptance:**
  - [ ] Dismissing a warning item lowers the badge and survives a refetch the same day.
  - [ ] The item returns the next day while its fact still holds.
  - [ ] A danger exam item inside one day cannot be dismissed.
- **Test plan:** component test with a fixed clock across two days; manual dismiss and reload.
- **Sources:** `apps/web/src/components/NotificationBell.tsx` and `packages/core/src/notifications.ts` (no dismiss state found when read).
- **Baseline:** [x] built: dismiss and seen state in the bell (`readDismissed`, `writeDismissed`, `applyDismissed`), and an exam due today or tomorrow carries `dismissible: false` so it cannot be hidden.
- **Arabic and RTL:** the dismiss control sits at the logical end of the row, which flips in RTL.
