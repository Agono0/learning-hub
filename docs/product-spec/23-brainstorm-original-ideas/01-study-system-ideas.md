# 23.1 Study-system original ideas

All entries: **original idea**. Template: `../00-entry-template.md`. Repo checked at commit 37105ab. Competitor absence is `[unverified]`.

### IDEA-001 Arabic root and pattern card linker

- **Label:** original idea.
- **What it does:** when a vocabulary card has an Arabic word, the user can tag its root (for example ك ت ب) and pattern. Cards sharing a root link together. A review session can group a root family and show the pattern table.
- **Rules:** root is user-entered or suggested, never forced. A root family view lists cards, due state and weakest member. Suggestions come from a local word list, not an online service.
- **Data:** `card_roots` table (`new`): cardId, root, pattern, source (user or suggested). Migration number 040 or later.
- **API:** `GET /api/cards/roots/:root`, `PUT /api/cards/:id/root` (`new`, under `apps/web/src/server/handlers`).
- **UI:** root chip on the card editor, family drawer, optional family review queue.
- **Repo placement:** `packages/core/src/cards/` (`unknown`: confirm folder), tests `packages/core/tests/card-roots.test.ts` (new).
- **Dependencies:** I18N-007 normalization, LAN-003.
- **Acceptance:**
  - [ ] A root can be set, changed and cleared, and the undo restores it.
  - [ ] Family view lists only cards with the exact normalized root.
  - [ ] Arabic text renders with correct joining in the chip.
- **Test plan:** unit for grouping; visual in RTL; manual with 20 cards.
- **Sources:** none. Not found in the researched products, `[unverified]`.
- **Baseline:** [ ] not present.
- **Arabic and RTL:** the feature is Arabic-specific; the UI stays usable in English.

### IDEA-002 Exam-day rehearsal mode

- **Label:** original idea.
- **What it does:** a mode that mimics an exam: fixed time, no hints, no back navigation if the exam rules say so, a paper-style layout, and a wrap-up that lists weak topics. Works offline.
- **Rules:** rules come from an exam profile (time, sections, calculator allowed). The mode records pacing per question. Nothing leaves the device until the user ends the session.
- **Data:** reuse `courseExamAttempts` (schema.ts:551); add `pacing_json` (`new`, migration 040 or later).
- **API:** extend `apps/web/src/server/handlers/exam-prep` (existing folder).
- **UI:** `apps/web/app/exam-sim` (existing): add profile picker, clock, pacing strip.
- **Repo placement:** `packages/core/src/exam-prep/` (existing), tests `packages/core/tests/exam-prep.test.ts` (`unknown`: confirm name).
- **Dependencies:** PLN-103, offline entries in area 12.
- **Acceptance:**
  - [ ] Time runs from a monotonic clock and survives a page reload.
  - [ ] Pacing per question is saved and shown after.
  - [ ] Works with the network off.
- **Test plan:** unit with fake clock; e2e offline.
- **Sources:** none. `[unverified]` novelty.
- **Baseline:** [~] `exam-sim` page exists; rehearsal rules unverified.
- **Arabic and RTL:** timer digits follow the numeral setting; layout mirrors.

### IDEA-003 Low-battery offline review

- **Label:** original idea.
- **What it does:** under a battery threshold or on a data saver, the app trims review to text-only cards, turns off animation and audio prefetch, and queues sync for later.
- **Rules:** thresholds are user settings. A visible banner says the mode is on. Nothing is lost, only deferred.
- **Data:** settings fields only.
- **UI:** banner and a toggle in settings.
- **Repo placement:** `apps/web/src/platform/` (existing, near `pwa.ts`), `unknown`: Battery API is not available in all browsers, so it needs a fallback.
- **Dependencies:** PWA entries in area 16.
- **Acceptance:**
  - [ ] With the mode on, no image or audio request starts during review.
  - [ ] Queued sync runs after charging or by user choice.
  - [ ] A browser without the API shows a manual toggle only.
- **Test plan:** unit with mocked battery; manual on a phone.
- **Sources:** none.
- **Baseline:** [ ] not present.
- **Arabic and RTL:** banner text and mirrored layout.

### IDEA-004 Past-paper blueprint mapping

- **Label:** original idea.
- **What it does:** the user tags questions from past papers by topic and year. The app builds a blueprint: how often each topic appeared, and which topics the user's cards cover.
- **Rules:** tagging is manual or assisted. The blueprint shows counts, never predictions presented as facts. Coverage gaps become suggested study tasks.
- **Data:** `paper_questions` and `paper_topic_map` tables (`new`).
- **UI:** a blueprint table with a coverage bar; link to existing `apps/web/src/components/blueprints/BlueprintStudio.tsx`, which exists, `unknown` how it relates.
- **Repo placement:** `packages/core/src/exam-prep/` (extend), handlers under `exam-prep`.
- **Dependencies:** course and exam entries in area 10, the recurrence and dates entries in area 19 (PLN-101).
- **Acceptance:**
  - [ ] Counts by topic and year match the tagged rows.
  - [ ] Gap list excludes topics with enough due-and-learned cards (threshold is a setting).
  - [ ] Copyrighted paper text is not stored without the user's own import.
- **Test plan:** unit; manual with 30 questions.
- **Sources:** none.
- **Baseline:** [~] blueprint studio exists, behavior unverified.
- **Arabic and RTL:** topic names in either language; tables mirror.
