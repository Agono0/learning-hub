# 35-08 Agenda gaps

**Status:** reachable - `apps/web/src/components/dashboard/NextUpCard.tsx` exists and the import graph reaches it; `packages/core/tests/agenda.test.ts` imports it; not driven in a browser.

Two themes are not built and do not fit the earlier files: learner control over rows, and the language of the rows. The agenda area is otherwise small, so no further entries are written.

### AGD-114 Skip and snooze for agenda rows

- **Parent / sub-features:** Parent: area 35. Children: none.
- **What it does:** Today a row disappears only when its fact is satisfied. A learner who will not do the journal today still sees "Log a small win" at the end of the list all day, and a learner who cannot sit an exam prep session still sees the exam first. This entry adds a skip for the rest of the day on soft rows (focus, quest, journal) and a snooze for lessons. Due cards and exams cannot be skipped, because hiding them would hide a deadline.
- **Rules and edge cases:**
  1. A skip lasts until the agenda day key changes (see AGD-107). It then resets by itself.
  2. Skipping the first row promotes the next row and updates the "more after this" count.
  3. A skipped row returns at once if its fact changes in a way that matters, such as a quest reset the next day.
  4. Skipping must be undoable for a few seconds, since the row is gone from view.
  5. Skips are per device unless stored. Storing them needs a sync decision; the sync area (owned elsewhere) decides.
  6. A skip never changes the bell, which has its own list.
- **Data:** Proposal: table or settings key `agenda_skips` with `dayKey` and `kind` (new, migration number 040 or later, `unknown` which is free). Not built.
- **API and events:** Proposal: `POST /api/dashboard/agenda-skip` with `kind`; the dashboard handler filters skipped kinds. Event: none yet.
- **UI:** A secondary "Not today" control on the Next up card for skippable kinds. Denied: absent for exam and review. Error: toast with retry.
- **Repo placement:** `apps/web/src/server/handlers/dashboard/route.ts`, `apps/web/src/components/dashboard/NextUpCard.tsx`, `packages/db/src/schema.ts` (new table), `packages/core/src/agenda.ts` (accept a `skippedKinds` input).
- **Dependencies:** AGD-105, AGD-107.
- **Acceptance:**
  - [ ] Skipping the journal row removes it for the rest of the UTC day and restores it the next day.
  - [ ] A skip request for the review kind is rejected.
  - [ ] The "more after this" count drops by one after a skip.
- **Test plan:** Unit test for `skippedKinds`; handler test for the reject rule; manual: skip, reload, confirm persistence.
- **Sources:** `packages/core/src/agenda.ts` (read, no skip input exists), `apps/web/src/components/dashboard/NextUpCard.tsx` (read, no skip control), `apps/web/src/server/handlers/dashboard/route.ts` (read).
- **Baseline:** [x] `isSkippableAgendaKind` and `skippedKinds` in core, `/api/dashboard/agenda-skip`, the skip control and undo in `NextUpCard.tsx`, migration 119 and `agenda-skips.test.ts`.
- **Arabic and RTL:** The control sits at the inline end of the card, so it flips under RTL.

### AGD-115 Row text, numbers and direction

- **Parent / sub-features:** Parent: area 35. Children: none.
- **What it does:** Every agenda string is an English literal in `agenda.ts`: "Review N due cards", "Continue: <title>", "One focus block (25 min)", "N min done today", "in N day(s)", "Log a small win". The Next up card adds its own English verbs and greeting. Numbers are Western digits from template strings. There is no translation call in the module. This entry moves the strings behind keys so an Arabic interface shows Arabic rows.
- **Rules and edge cases:**
  1. The core module stays pure, so it returns keys and parameters, and the web layer translates. The shape `{ key, params }` is a proposal.
  2. Arabic plurals have six forms (zero, one, two, few, many, other). "card(s)" and "day(s)" need a plural rule per form, not an appended "s".
  3. Course and lesson titles may be Arabic or mixed. Titles render with `dir="auto"` and the surrounding English or Arabic text keeps its own direction.
  4. Digits follow the user's numeral setting. The default is the current Western digits until the setting says otherwise.
  5. "Continue: <title>" mixes a label and user text; in RTL the colon and title can swap places visually, so build the line with isolated spans rather than one string.
  6. The directional arrow in the Next up button (`ArrowRight`) must mirror in RTL.
  7. The greeting thresholds (5, 12 and 18 hours) are in `greetingFor` and must keep working per locale.
- **Data:** Translation keys in the i18n area's resource files (location `unknown`, not read).
- **API and events:** Payload `agenda[].title` stays for old clients and gains key and params fields (proposal).
- **UI:** Next up card, hero tile and any list view show localized rows; digits per setting.
- **Repo placement:** `packages/core/src/agenda.ts`, `apps/web/src/components/dashboard/NextUpCard.tsx`, `apps/web/src/components/dashboard/TodayHero.tsx`, settings and i18n resources (owned elsewhere).
- **Dependencies:** AGD-103; the settings and i18n folder (13) entries, not compared by ID.
- **Acceptance:**
  - [ ] With the interface in Arabic, the review row title is Arabic with the right plural for 1, 2, 5 and 12 cards.
  - [ ] An Arabic lesson title displays correctly inside "Continue: <title>".
  - [ ] The Next up arrow points left in RTL.
- **Test plan:** Unit tests on the key builder; component test under `dir="rtl"`; visual check with an Arabic title.
- **Sources:** `packages/core/src/agenda.ts` (read, literals), `apps/web/src/components/dashboard/NextUpCard.tsx` (read, `VERBS`, `greetingFor`, `ArrowRight`), `packages/core/tests/agenda.test.ts` (read, English assertions).
- **Baseline:** [x] rows carry `titleKey` and `detailKey`; `NextUpCard.tsx` translates them and `next-up-card.test.ts` checks English and Arabic.
- **Arabic and RTL:** This entry is the Arabic and RTL treatment for the area. Plural forms, numerals, mirrored arrow and `dir="auto"` titles are the rules.
