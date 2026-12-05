# 36.7 Notification gaps

**Status:** reachable - `apps/web/src/components/NotificationBell.tsx` exists and the import graph reaches it; `packages/core/tests/notifications.test.ts` imports it; not driven in a browser.

Header: collects what the shipped derivation does not cover, found by reading `packages/core/src/notifications.ts`, `packages/core/tests/notifications.test.ts` and `apps/web/src/components/NotificationBell.tsx` on branch docs/product-spec-1. Topics already carried by NTI-132, NTI-141 and NTI-142 are not repeated.

### NTI-161 Missing test cases for the derivation

- **Parent / sub-features:** NTI-101. Children: none.
- **What it does:** the existing test file has five cases. This entry lists the behaviours that ship without a test, so a later change cannot break them unnoticed.
- **Rules and edge cases:**
  1. Tone boundary: `daysLeft` 3 is danger and 4 is warning. Only 1 and 10 are tested.
  2. Exam cap: three exams in input produce two items. Not tested.
  3. Due title: exactly one card gives the singular form. Not tested.
  4. Streak edge: `current` 0 with a non-null `lastActiveDate` gives no item. `lastActiveDate` null with `current` above 0 gives no item. Neither tested.
  5. Order: all facts present give ids in the order exam, due, streak, lesson. Not tested.
  6. Zero days: `daysLeft` 0 gives the "exam is today" detail. Not tested.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/notifications.test.ts`.
- **Dependencies:** NTI-101, NTI-121, NTI-122.
- **Acceptance:**
  - [ ] Each of the six behaviours above has a named test.
  - [ ] The suite still passes with the existing five cases unchanged.
- **Test plan:** add cases in the existing `describe('buildNotifications')` block using the `base` fixture.
- **Sources:** `packages/core/tests/notifications.test.ts` and `packages/core/src/notifications.ts` (read).
- **Baseline:** [x] all six behaviours have named cases in `notifications.test.ts`: `tone boundary: 3 days is danger, 4 is warning`, `caps exams at two`, `uses the singular title for exactly one due card`, `streak edge cases give no item`, `orders items exam, due, streak, lesson` and `says the exam is today at zero days`. The "five cases exist" line this entry was written against is stale: the suite has grown to 35 cases across seven describe blocks.
- **Arabic and RTL:** no direction-specific behavior.

### NTI-162 English-only strings and plural forms (gap)

- **Parent / sub-features:** NTI-101. Children: none.
- **What it does:** all titles and detail lines are English literals built inside `buildNotifications`, with plural handled by appending "s" or writing "day(s)". An Arabic or other non-English interface shows English notifications.
- **Rules and edge cases:**
  1. Strings are produced in core, which has no locale input, so translation cannot happen in the component without parsing text.
  2. Proposal: return a message key and numeric parameters from core and let the web layer format them. Existing ids and hrefs stay unchanged.
  3. Arabic plural categories differ from English, so "N cards due" needs a formatter that handles count 1, 2, 3 to 10 and larger.
  4. User text (exam and lesson titles) is inserted into the message and needs bidi isolation, because an Arabic title inside an English sentence, or the reverse, can reorder punctuation.
  5. The OS reminder text in `NotificationBell.tsx` is a separate literal and must use the same keys.
  6. Numerals follow the user's numeral setting from folder 13, not the code's default digits.
- **Data:** message catalog keys; the file location is for the i18n owner to set (unknown).
- **API and events:** `NotificationItem` would gain `messageKey` and `params` fields beside `title` and `detail` for a transition period.
- **UI:** bell panel and the OS reminder; direction follows the document.
- **Repo placement:** `packages/core/src/notifications.ts`, `apps/web/src/components/NotificationBell.tsx`.
- **Dependencies:** folder 13 language and numeral settings, NTI-111, NTI-121.
- **Acceptance:**
  - [ ] With the interface set to Arabic, the bell shows Arabic titles and plural-correct counts.
  - [ ] An Arabic exam title inside the sentence keeps punctuation in the right place.
  - [ ] English output is byte-identical to today.
- **Test plan:** unit tests per locale and count; visual check in RTL.
- **Sources:** `packages/core/src/notifications.ts` and `apps/web/src/components/NotificationBell.tsx` (read; both hold English literals).
- **Baseline:** [x] built: items carry `titleKey`/`detailKey` with `titleParams`/`detailParams`, and the bell renders them through `createTranslator(locale)`; the message keys live in core and the EN/AR catalog (`l10b-inbox-insights.ts`, including the Arabic zero/one/two/few/many/other plural forms), and `NotificationBell` translates every key through `t()`. The "no locale handling in either file" line this entry was written against is stale. Rule 4 (bidi isolation) shipped in `isolateBidi` in `notifications.ts` with five tests. Still open: rule 5, the OS reminder string is still an English literal in `NotificationBell.tsx`, and rule 6, numerals do not yet follow the folder 13 setting.
- **Arabic and RTL:** this entry is the Arabic and RTL work for the folder: bidi isolation (built, `isolateBidi`), plural categories (built, all six Arabic categories in the catalog), numerals (open) and the physical `right-0` panel anchor from NTI-101 (open).
