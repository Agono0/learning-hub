# 47.1 Debate Arena page

**Status:** reachable - `apps/web/app/debate/page.tsx` exists and the import graph reaches it; `apps/web/tests/debate-page.test.ts` imports it; not driven in a browser.

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: repo checked at commit 3f69644 of `main`. Template: `../00-entry-template.md`. Grounded in `apps/web/app/debate/page.tsx` (460 lines, read in full). Folder 28 owns the debate domain: the stored model (DIA-101..109), the fallacy catalogue and grading (DIA-301..309), the case library (DIA-401..408), the arena route and its five actions (DIA-601..608), ruling persistence and reward rules (DIA-701..708), and the scoring formula (DIA-801..808). This file covers only the page surface, which no existing entry describes, and cites those ids instead of restating them.

### DBA-101 Studio and Classic Courtroom view modes with the verdict bridge

- **Parent / sub-features:** area 47 debate and arena experiences. Children DBA-102..106.
- **What it does:** The page offers two views of the same debate arena. The default is the Socratic Dialectic Studio; a ghost button in the header switches to the Classic Courtroom, the list-driven flow of DBA-102..106. The button label always names the other mode ("Classic Courtroom" while in studio, "Socratic Studio" while in classic).
- **Rules and edge cases:**
  1. `viewMode` is local state starting at `'studio'`; only the studio renders until the learner asks for the classic view.
  2. The studio receives `initialCaseSlug`, the current picker value or the fallback `ai-alignment-orthogonality`.
  3. The studio's `onSaveVerdict(_slug, text)` copies the text into the classic ruling box and, when a debate is already open, calls the same `submit_verdict` mutation as the classic composer, so both views write to the same record. The text travels with the request: the callback calls `setVerdict(text)` and `submitVerdict.mutate(text)`, and the mutation function builds its body from that argument through `verdictBody` in `apps/web/src/lib/debate-verdict.ts`, never from the render closure. The classic button passes its own state the same way. Covered by `apps/web/tests/debate-verdict-body.test.ts`.
  4. With no open debate, a studio verdict only fills the text area; it is submitted later from the classic view.
  5. The studio itself is pinned by its integration contract (PLAT-1215); this entry covers only the toggle and the bridge.
- **Data:** `viewMode: 'studio' | 'classic'`; the shared `verdict` string.
- **API and events:** none directly; the bridge reuses the mutation in DBA-105.
- **UI:** `/debate` header action button; studio container or classic flow.
- **Repo placement:** `apps/web/app/debate/page.tsx`; studio `apps/web/src/components/SocraticDialecticStudio.tsx`.
- **Dependencies:** PLAT-1215 (studio contract); DIA-601 (arena route).
- **Acceptance:**
  - [ ] The toggle flips between the two views and always labels the destination mode.
  - [ ] A verdict saved in the studio lands in the classic text area unchanged (as built this holds for the text area only; see rule 3 for the submitted value).
  - [ ] With a debate open, a studio save triggers the same submit_verdict call as the classic button, and the request body carries the text just saved, not the previous state.
- **Test plan:** component test: toggle views, save a studio verdict with and without an open debate, assert the mutation calls.
- **Sources:** repo verified at 3f69644: `apps/web/app/debate/page.tsx` (viewMode state line 104, mode toggle line 233, studio verdict save lines 241 to 244).
- **Baseline:** [x] implemented: the two modes and bridge ship in `apps/web/app/debate/page.tsx`.
- **Arabic and RTL:** Mode toggle labels, header copy and every studio string (tabs, fallacy radar, Toulmin form, Lakatos lab, protégé, verdict, deck-bridge notice) come from lane `l47-debate-page` in both locales, with six-category Arabic plurals for the counted strings; argument text keeps the direction of its own script. The fallacy and tactic wording is translated per catalog key, and the studio's verdict, Lakatos and Alex sentences are phrased from the lane using the structured `feedbackCodes` / `feedbackCode` / `replyCode` the core now returns beside the English prose; the case library text is content and still English (it needs an editorial pass, not a translation pass).

### DBA-102 Classic mode data wiring: list, detail, resume and per-debate reset

- **Parent / sub-features:** DBA-101.
- **What it does:** Classic mode loads the debate list, the case list and the six-fallacy catalogue with one query, then loads the open debate's detail (debate, case metadata, catalogue) with a second query keyed by the debate id. On first load it resumes the most recent stored debate and preselects the first case. Switching debates resets every per-debate input.
- **Rules and edge cases:**
  1. The list query runs under the key `dialectic-debates` against `GET /api/dialectic/arena`; the detail query runs under `['dialectic-debate', debateId]` with the `id` query parameter and is disabled while no debate is open.
  2. Resume picks `debates[0]`, the newest stored debate per the server list order (DIA-704); it only fires while no debate id is set, so a learner's explicit choice is never overridden.
  3. The preselected case is `cases[0]`, and only while no slug is chosen.
  4. On a debate id change the page resets the selected turn to the transcript's first turn, clears the flag result, the ruling draft and the explanation draft, and resets both mutations, so no stale state leaks across debates.
  5. The catalogue used for chip labels comes from the detail response, falling back to the list response while the detail loads.
  6. List loading shows a tall Skeleton; a list error shows a danger Callout titled "Could not load the arena" with a Try again button that refetches.
- **Data:** `ListResponse { debates, cases, fallacyCatalog }`, `DetailResponse { debate, case, fallacyCatalog }`; `debateId`, `caseSlug` state.
- **API and events:** `GET /api/dialectic/arena` (list and `?id=` detail; DIA-601..603, DIA-108).
- **UI:** the classic mode container with its loading and error states.
- **Repo placement:** `apps/web/app/debate/page.tsx`.
- **Dependencies:** DIA-601, DIA-604, DIA-704; DIA-309 (catalogue travels with the payload).
- **Acceptance:**
  - [ ] With a stored debate the page opens it without any click.
  - [ ] Switching debates clears the flag result and both drafts.
  - [ ] The detail query never fires without a debate id.
- **Test plan:** component test with mocked transport: first load resumes debates[0]; switching ids clears `flagResult` and drafts.
- **Sources:** repo verified at 3f69644: `apps/web/app/debate/page.tsx` (debate list and detail queries, flag mutation line 144, reset effect lines 186 to 194).
- **Baseline:** [x] implemented: the wiring ships in `apps/web/app/debate/page.tsx`.
- **Arabic and RTL:** The wiring moves ids and flags only; the resume and reset controls are English-labeled buttons with no mirrored variant.

### DBA-103 Case picker and opening a case

- **Parent / sub-features:** DBA-102.
- **What it does:** A Panel at the top of classic mode holds the case picker: a select listing every library case as "topic (domain)" and a button that opens it. With no debate open the button is primary and reads "Open case"; with one open it is a ghost "Start new case".
- **Rules and edge cases:**
  1. The button is disabled until a slug is selected and shows a loading state while the start mutation runs.
  2. Starting a case POSTs `{ action: 'start_case', slug }`; on success the returned stored debate becomes the open debate and the list query is invalidated so the new debate appears in history (DIA-603 owns the server behavior).
  3. A failed start shows a danger Callout titled "Could not open the case" with the error message; the previous debate stays open.
  4. With no open debate and the detail not loading, an EmptyState with the Scale icon reads "No case open" and points at the picker.
  5. Cases come only from the server list; the picker never offers a slug the library does not ship (DIA-405 owns the shipped set).
- **Data:** `caseSlug: string`; the `startCase` mutation state.
- **API and events:** `POST /api/dialectic/arena` with action `start_case`.
- **UI:** the picker Panel with its select and button; the EmptyState.
- **Repo placement:** `apps/web/app/debate/page.tsx`.
- **Dependencies:** DIA-104, DIA-603; DIA-401..408 (library).
- **Acceptance:**
  - [ ] The button wording and variant switch on whether a debate is open.
  - [ ] A failed start keeps the current debate and shows the callout.
- **Test plan:** component test: start a case, assert the POST body and the list invalidation; fail once and assert the callout.
- **Sources:** repo verified at 3f69644: `apps/web/app/debate/page.tsx` (caseSlug state lines 107 and 123, case meta line 132, start_case call line 137).
- **Baseline:** [x] implemented: the picker ships in `apps/web/app/debate/page.tsx`.
- **Arabic and RTL:** The picker label, button wording, callout titles and empty state come from lane `l47-debate-page`; case topics and domains render in their own script.

### DBA-104 Courtroom transcript and the six-chip fallacy flag flow

- **Parent / sub-features:** DBA-102.
- **What it does:** The Courtroom tab renders the stored transcript, one bordered block per turn with its number and speaker name, thesis turns tinted sky and all others tinted indigo. Below it, the "Flag a fallacy" Panel lets the learner pick a turn and tap one of six fallacy chips; the server's verdict shows as a status panel with the explanation.
- **Rules and edge cases:**
  1. The chip set is the page-fixed six arena fallacies: false dichotomy, ad hominem, straw man, circular reasoning, slippery slope, appeal to authority; DIA-306 owns why the arena grades six with labels only.
  2. Chip labels come from the catalogue in the payload, falling back to the raw key when the catalogue lacks an entry.
  3. Chips are disabled until a turn is selected and while a flag request runs; choosing a different turn clears the previous result before the next flag.
  4. Flagging POSTs `{ action: 'evaluate_fallacy', id, turnId, fallacy }`; the response is `{ correct, explanation }` and the grading itself is DIA-307.
  5. The result panel is `role="status"`, success-toned with a check icon when correct and warning-toned with a cross icon when not, and it always shows the server's explanation verbatim.
  6. A failed request shows a danger Callout titled "Flag not recorded" and keeps the turn selection; flags are free to retry (DIA-308).
- **Data:** `turnId: string`; `flagResult: { correct, explanation } | null`.
- **API and events:** `POST /api/dialectic/arena` with action `evaluate_fallacy`.
- **UI:** transcript Panel, flag Panel with turn select, chip grid and status panel.
- **Repo placement:** `apps/web/app/debate/page.tsx`.
- **Dependencies:** DIA-306, DIA-307, DIA-308; DIA-102 (turn identity).
- **Acceptance:**
  - [ ] Exactly six chips render, labelled from the catalogue.
  - [ ] Changing the turn clears the previous result.
  - [ ] The result panel tone matches `correct` and shows the explanation.
- **Test plan:** component test: flag a turn, assert the POST body, the status panel and the reset on turn change.
- **Sources:** repo verified at 3f69644: `apps/web/app/debate/page.tsx` (flag button and flag result lines 335 to 357).
- **Baseline:** [x] implemented: the courtroom and flag flow ship in `apps/web/app/debate/page.tsx`.
- **Arabic and RTL:** turn blocks inherit page direction. No direction-specific behavior.

### DBA-105 Ruling composer: gate, submit, revise and the scored result

- **Parent / sub-features:** DBA-102.
- **What it does:** The "Your ruling" Panel holds the synthesis text area and its submit button. A stored ruling is quoted in a neutral Callout with its score; a fresh submission's result appears as a Callout with the score, the XP award when any, and the feedback.
- **Rules and edge cases:**
  1. The text area is labelled "Synthesis" with a hint asking for conditions, not just a winner, and caps at 5000 characters; the button stays disabled until the trimmed draft reaches 15 characters.
  2. The button reads "Submit ruling", or "Revise ruling" once a ruling is on record; both POST `{ action: 'submit_verdict', id, verdict }`.
  3. The on-record Callout quotes the stored verdict in italics with its score out of 100, and hides once a fresh result is showing.
  4. The result Callout is success-toned at a score of 40 or more and warning-toned below, titled "Score N/100" with a "· +X XP" suffix only when `xpAwarded` is positive; DIA-801 owns the formula, DIA-803 the threshold, DIA-703 the once-per-debate reward.
  5. On success the detail cache is updated in place with the returned debate; no refetch is triggered.
  6. A failed submission shows a danger Callout titled "Ruling not saved" and keeps the draft.
- **Data:** `verdict: string`; the `submitVerdict` mutation result `{ debate, assessment: { score, feedback }, xpAwarded }`.
- **API and events:** `POST /api/dialectic/arena` with action `submit_verdict`.
- **UI:** the ruling Panel with its text area, button and two Callout states.
- **Repo placement:** `apps/web/app/debate/page.tsx`.
- **Dependencies:** DIA-605, DIA-701, DIA-703, DIA-801, DIA-803.
- **Acceptance:**
  - [ ] A 14-character trimmed draft cannot be submitted; 15 can.
  - [ ] A stored ruling renders the on-record callout until a new result replaces it.
  - [ ] The XP suffix appears only when XP was actually awarded.
- **Test plan:** component test: submit a ruling, assert the cache update and the tone switch at the 40 boundary.
- **Sources:** repo verified at 3f69644: `apps/web/app/debate/page.tsx` (verdict state line 112, submitVerdict mutation lines 155 to 160).
- **Baseline:** [x] implemented: the composer ships in `apps/web/app/debate/page.tsx`.
- **Arabic and RTL:** the quoted verdict inherits page direction. No direction-specific behavior.

### DBA-106 Teach Alex: the protege tab and its honest grading note

- **Parent / sub-features:** DBA-102.
- **What it does:** The second tab, "Teach Alex", asks the learner to explain the case's protege concept to a fellow learner. Alex's question quotes from the case metadata, the learner writes an explanation, and Alex's reply renders in a Callout with a fixed note that the check is rule-based, not AI grading.
- **Rules and edge cases:**
  1. With no case metadata (a custom debate, DIA-105), the tab shows an EmptyState titled "No protégé question for this debate" and no composer.
  2. The question renders as a quoted paragraph from `case.protegeQuestion`; the concept itself is DIA-404.
  3. The explanation text area caps at 5000 characters and the "Explain to Alex" button stays disabled on a blank draft.
  4. Explaining POSTs `{ action: 'protege_explain', slug, explanation }`; the reply is `{ reply, understood, missingConcepts }` and the understanding rule is DIA-804, the action DIA-606.
  5. The reply Callout is success-toned when Alex understood and accent-toned otherwise, titled "Alex says", and always appends the line "Rule-based check of key ideas, not AI grading."
  6. A failed request shows a danger Callout titled "Alex is unreachable"; `missingConcepts` rides the payload but the page shows only the reply text.
- **Data:** `explanation: string`; the `protege` mutation result `ProtegeReply`.
- **API and events:** `POST /api/dialectic/arena` with action `protege_explain`.
- **UI:** the protege Panel with its quote, text area, button and reply Callout; the EmptyState.
- **Repo placement:** `apps/web/app/debate/page.tsx`.
- **Dependencies:** DIA-404, DIA-606, DIA-804.
- **Acceptance:**
  - [ ] A debate without case metadata shows the EmptyState instead of the composer.
  - [ ] The reply always carries the rule-based note.
  - [ ] The tone switches on `understood`.
- **Test plan:** component test: render both tab states, submit an explanation, assert the POST body and the reply rendering.
- **Sources:** repo verified at 3f69644: `apps/web/app/debate/page.tsx` (Teach Alex tab label line 283, protege reset line 194).
- **Baseline:** [x] implemented: the tab ships in `apps/web/app/debate/page.tsx`.
- **Arabic and RTL:** The tab, prompts, button, callout titles and the rule-based note come from lane `l47-debate-page`; Alex's reply and the ruling feedback are phrased from the lane via the `replyCode` / `feedbackCodes` the server now returns beside its English prose (an older response without them falls back to the prose); the learner's typed explanation keeps the direction of its own script.
