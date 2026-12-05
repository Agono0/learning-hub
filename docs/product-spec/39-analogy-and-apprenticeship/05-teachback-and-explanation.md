# 39-05 Teach-back grading, its reward, and explanation inside apprenticeship

**Status:** reachable - `apps/web/app/feynman/page.tsx` exists and the import graph reaches it; `packages/core/tests/cognitive-apprenticeship-engine.test.ts` imports it; not driven in a browser.

Scope: the teach-back (Feynman) grading route and its XP reward, plus the one place the apprenticeship studio asks for the learner's own words. Source files: `apps/web/src/server/handlers/ai/feynman/grade/route.ts`, `packages/core/src/xp.ts`, `packages/db/src/repos/xp.ts`, `packages/core/src/motivation.ts`, `apps/web/app/feynman/page.tsx`, `apps/web/src/components/CognitiveApprenticeshipStudio.tsx`. Entry IDs APT-501 to APT-506. Verified against branch `docs/product-spec-1`.

Boundary: spec 28 owns protege explanation (explaining to the simulated peer in the dialectic arena, `respondAsProtege`). Spec 21 owns tutoring. This file covers only the teach-back grading call and its reward. A learner explaining to a simulated peer is not described here.

### APT-501 Teach-back grading call

- **Parent / sub-features:** APT. Children: APT-502, APT-503, APT-504.
- **What it does:** `POST /api/ai/feynman/grade` takes `{ sessionId, deckId? }` (a positive integer session id, optional positive integer deck id). It loads the chat session, rebuilds a transcript with "Learner:" for user turns and "Student-questioner:" for the rest, and asks the model with the `FEYNMAN_GRADER` system prompt for a structured result shaped by `feynmanGradeSchema`. The session title, or its context type, is given as the concept being taught. The score is saved on the chat session with `gradeChatSession`. The response is `{ ok, score, createdCards, deckId }`.
- **Rules and edge cases:**
  - 1. An unknown session id returns 404 with `session not found`.
  - 2. The transcript is cut with `slice(0, 16000)`, which keeps the start and drops the end. In a long session the learner's last explanation, the part most likely to repair earlier gaps, is the part the grader never sees.
  - 3. A session with no messages sends an empty transcript to the model and still spends a call; no "nothing to grade" check exists in the code read.
  - 4. Provider errors go through `aiErrorResponse`, which keeps upstream details on the server.
  - 5. Grading the same session twice overwrites the saved score but repeats the card and XP steps (see APT-502 and APT-503).
- **Data:** Score JSON stored on the chat session by `gradeChatSession` (fields include `coverage`, `misconceptions`, `gaps`, `suggestedCards`). No new column.
- **API and events:** The route above. No event is emitted; the XP row is the only trace.
- **UI:** Feynman page `apps/web/app/feynman/page.tsx` shows coverage as a count-up number, the misconceptions and gaps, and the new cards.
- **Repo placement:** handler `apps/web/src/server/handlers/ai/feynman/grade/route.ts`; core prompt and schema exported from `@learning-hub/core` (their file was not opened); db `getChatSession`, `gradeChatSession`.
- **Dependencies:** AI provider layer `requireAI`; spec 21 for any tutoring that produces the transcript.
- **Acceptance:**
  - [x] An unknown session id returns 404.
  - [ ] The transcript keeps the last turns when it is shortened, not the first ones.
  - [ ] A session with no learner turns returns 400 without calling the model.
- **Test plan:** handler tests with a stubbed provider: missing session, empty transcript, 20,000-character transcript with the key sentence at the end.
- **Sources:** `apps/web/src/server/handlers/ai/feynman/grade/route.ts` (read); `apps/web/app/feynman/page.tsx` (read, header comment and `GradeResult`).
- **Baseline:** [x] route implemented in `grade/route.ts`; tail-preserving truncation and empty-session guard are [ ].
- **Arabic and RTL:** transcript is passed as typed. The grader prompt language is not verified for Arabic; the page header and cards should mirror in right-to-left locales.

### APT-502 Teach-back XP reward and repeat grading

- **Parent / sub-features:** APT-501. Related: APT-506.
- **What it does:** After a successful grade the route calls `awardXp(db, { source: 'teachback', meta: { sessionId, coverage } })`. The amount is not passed, so `packages/db/src/repos/xp.ts` takes it from `XP_SOURCES.teachback`, which reads `XP_REWARDS.teachback` in `packages/core/src/xp.ts`: 60 points. One `xp_events` row is inserted.
- **Rules and edge cases:**
  - 1. The reward is a flat 60 whatever the coverage, so a score of 5 percent earns the same as 95 percent. The coverage is only written into `meta`.
  - 2. The route has no check for a previous teach-back XP row for the same session. Pressing grade again inserts another 60, so a learner can raise XP by regrading the same transcript.
  - 3. `awardXp` is called with the db handle outside a transaction, after the card inserts. If it throws, the cards exist and the response is an error.
  - 4. The 60 is the app's own tuning number set in `XP_REWARDS`, described in the file as depth over time. It is not evidence about learning.
  - 5. If the model call fails, no XP is awarded; the award sits after the model call and the card step.
- **Data:** `xp_events` row: source `teachback`, amount 60, meta `{ sessionId, coverage }`. Append-only.
- **API and events:** Same route as APT-501. The XP row is the event.
- **UI:** The Feynman page celebrates the grade; whether it shows the XP amount was not verified.
- **Repo placement:** `packages/core/src/xp.ts` (`XP_REWARDS`); `packages/db/src/repos/xp.ts` (`awardXp`, `XP_SOURCES`); handler `grade/route.ts`; tests `packages/db/tests/xp-award.test.ts` (path seen, not opened).
- **Dependencies:** APT-501; motivation rules in `packages/core/src/motivation.ts`.
- **Acceptance:**
  - [x] A graded teach-back inserts one `xp_events` row with source `teachback` and amount 60.
  - [ ] A session already rewarded gives no second teach-back XP row.
  - [ ] Reward scales with coverage, or a minimum coverage is required, and the choice is documented next to `XP_REWARDS`.
- **Test plan:** handler test grading the same session twice and counting `xp_events`; rollback test with a failing `awardXp`.
- **Sources:** `apps/web/src/server/handlers/ai/feynman/grade/route.ts` (read); `packages/db/src/repos/xp.ts` (read); `packages/core/src/xp.ts` (read).
- **Baseline:** [~] reward path works in `grade/route.ts`; once-per-session rule and coverage scaling are [ ].
- **Arabic and RTL:** no direction-specific behavior; point counts follow the locale numeral setting.

### APT-503 Gap-cards created from a teach-back

- **Parent / sub-features:** APT-501.
- **What it does:** For each of the first five `suggestedCards` in the score, the route inserts a basic card (front and back) with tag list `['teachback', 'gap']`, `source: 'ai'` and `due` set to now. The cards go in the deck named by `deckId`, or the deck named "Teach-backs" (created with the description "Cards born from Feynman grading" if absent).
- **Rules and edge cases:**
  - 1. The limit is five cards per call, applied after the model has produced its list.
  - 2. A supplied `deckId` is used without checking the deck exists; a bad id fails at insert time, after the model call is paid for.
  - 3. The deck is found by the name "Teach-backs". If the user renames or deletes it, the route silently creates a new one; two decks can then collect cards over time.
  - 4. Regrading the same session inserts the same gap-cards again, because no content check exists. This overlaps with APT-502 rule 2 and is fixed by the same once-per-session guard.
  - 5. Cards are due immediately, so grading adds to today's review queue.
  - 6. Each insert is a separate statement, so a failure on card three leaves two cards and no response listing them.
- **Data:** `cards` rows with `type: 'basic'`, `content: { basic: { front, back } }`, `tags`, `source: 'ai'`; a `decks` row when created.
- **API and events:** The same route; the response lists `createdCards` (ids) and `deckId`.
- **UI:** Feynman page shows the created cards.
- **Repo placement:** handler `grade/route.ts`; db tables `cards`, `decks`.
- **Dependencies:** card model of spec 10; APT-501.
- **Acceptance:**
  - [x] Five or fewer cards are created with tags `teachback` and `gap`.
  - [ ] A deck id that does not exist returns 404 before the model call.
  - [ ] Inserts run in one transaction.
- **Test plan:** handler test with six suggestions (expects five) and a missing deck id; transaction rollback test.
- **Sources:** `apps/web/src/server/handlers/ai/feynman/grade/route.ts` (read).
- **Baseline:** [x] card creation in `grade/route.ts`; deck check and transaction are [ ].
- **Arabic and RTL:** card text follows the model output language; card templates must handle right-to-left fronts and backs.

### APT-504 Teach-back without an AI provider

- **Parent / sub-features:** APT-501.
- **What it does:** When no provider is configured, `requireAI` throws `AIUnavailableError` and the route returns HTTP 400 with `{ ok: false, error, needsSetup: true, manualHint }`. The hint tells the learner to use the self-assessment rubric on the Feynman page (coverage, misconceptions, gaps) and to save gap-cards themselves. The page then offers manual mode: teach a person or a rubber duck, fill the rubric, and save cards with the regular bulk card endpoint.
- **Rules and edge cases:**
  - 1. The 400 is a planned state, not a fault; the client must read `needsSetup` and show the rubric rather than an error toast.
  - 2. Manual mode has no grader, so no `coverage` is produced by the model and the XP route is not called in that path as far as the grade route shows. Whether a manual teach-back earns XP or counts for the first-teach-back achievement is not verified in the files read.
  - 3. A provider that is configured but fails does not take this path; it goes through `aiErrorResponse` and the learner sees an error, with no manual hint.
  - 4. The manual rubric has the same fields as the AI score, so one display component can show both.
- **Data:** None added for manual mode.
- **API and events:** Same route; also `/api/ai/transport` for the external-chatbot prompt flow named in the page comment.
- **UI:** Feynman page: setup-needed state, manual rubric, saved-cards confirmation.
- **Repo placement:** `grade/route.ts`; `apps/web/app/feynman/page.tsx` (`TransportPanel`, `useManualMode`).
- **Dependencies:** APT-501; AI transport of spec 09.
- **Acceptance:**
  - [x] With no provider the route returns 400 with `needsSetup` and a `manualHint`.
  - [ ] A provider failure also offers the manual rubric.
  - [ ] A manual teach-back is counted for the first-teach-back achievement, or the page says it is not.
- **Test plan:** handler test with provider `none`; UI test that the rubric renders on `needsSetup`.
- **Sources:** `apps/web/src/server/handlers/ai/feynman/grade/route.ts` (read); `apps/web/app/feynman/page.tsx` (read).
- **Baseline:** [x] no-provider path implemented; failure fallback and manual achievement credit are [ ].
- **Arabic and RTL:** manual rubric labels need translation and mirrored layout.

### APT-505 Free-form articulation box that nothing reads

- **Parent / sub-features:** APT-404 (scored options).
- **What it does:** Under each articulation prompt the apprenticeship studio shows a text box labelled "Free-Form Articulation Scaffold" with the prompt's `openArticulationScaffold` as placeholder. What the learner types goes into the component state `openArticulationTexts`, keyed by prompt id. No code reads that state afterwards.
- **Rules and edge cases:**
  - 1. The text is not scored, not sent to `/api/apprenticeship` and not saved, so it is lost on reload.
  - 2. The box shows beside the scored options, so a learner can believe their written answer is graded when only the clicked option is.
  - 3. The text does not feed the metrics, fading index or any card.
  - 4. Grading free text would need a rubric or the teach-back grader in APT-501; none is wired.
- **Data:** `openArticulationTexts: Record<string, string>` in React state.
- **API and events:** None.
- **UI:** Articulation tab, one textarea per prompt.
- **Repo placement:** `apps/web/src/components/CognitiveApprenticeshipStudio.tsx`.
- **Dependencies:** APT-404; APT-501 if graded.
- **Acceptance:**
  - [ ] Copy under the box says it is for the learner's own notes and is not graded, or it is graded.
  - [ ] The text survives a reload.
  - [ ] If graded, the score appears in the articulation metrics.
- **Test plan:** component test that typed text is kept after switching tabs; copy snapshot test.
- **Sources:** `apps/web/src/components/CognitiveApprenticeshipStudio.tsx` (read, textarea and state); `packages/core/src/apprenticeship/cognitive-apprenticeship-engine.ts` (read, `openArticulationScaffold` on the prompt type).
- **Baseline:** [~] input exists in `CognitiveApprenticeshipStudio.tsx`; nothing consumes it.
- **Arabic and RTL:** textarea must take `dir="auto"` so Arabic input aligns right; the placeholder is English.

### APT-506 First teach-back achievement

- **Parent / sub-features:** APT-502.
- **What it does:** `packages/core/src/motivation.ts` defines the achievement `first_teachback`, titled "The Feynman Door", unlocked when the snapshot field `teachbackCount` is at least 1.
- **Rules and edge cases:**
  - 1. The check is on a count in a snapshot object; where the count comes from (for example counting `xp_events` of source `teachback`) was not verified in the files read.
  - 2. If the count comes from XP rows, repeat grading in APT-502 is harmless to this achievement since it needs only one.
  - 3. Manual-mode teach-backs (APT-504) may not move the count.
  - 4. The description says teaching is "the deepest test of knowing", which is a product claim, not a measured one.
- **Data:** `teachbackCount: number` on the motivation snapshot.
- **API and events:** None specific.
- **UI:** Achievements list.
- **Repo placement:** `packages/core/src/motivation.ts`; tests `packages/core/tests/motivation.test.ts` (path seen in search results, not opened).
- **Dependencies:** APT-502.
- **Acceptance:**
  - [x] `first_teachback` is defined with check `teachbackCount >= 1`.
  - [ ] The snapshot builder's source of `teachbackCount` is named in the spec once verified.
  - [ ] The achievement copy avoids claims about depth of knowledge.
- **Test plan:** unit test for the check at counts 0 and 1; snapshot builder test once its file is identified.
- **Sources:** `packages/core/src/motivation.ts` (read, achievement list).
- **Baseline:** [~] achievement defined in `motivation.ts`; count source unverified.
- **Arabic and RTL:** achievement title and description need translation; no direction-specific logic.
