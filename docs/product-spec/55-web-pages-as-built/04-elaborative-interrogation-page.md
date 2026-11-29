# 55.4 The elaborative interrogation page

Header: repo checked at commit ada9df660bd5523b1b1ab20bf23e788acc38651b of `main` (the spec branch tip is 192ce38cd3b77dec2de552a7c3e86206d047998e). Template: `../00-entry-template.md`. Grounded in `apps/web/app/elaborative-interrogation/page.tsx` (335 lines, read in full) and `apps/web/src/server/handlers/elaborative-interrogation/route.ts` (99 lines, read in full). The persistent bank route, the core engine and the three test suites already have contracts at PLAT-1478 (`25-platform-specific/213-api-handlers-f.md`), PLAT-1622 (`25-platform-specific/242-core-modules-h.md`) and PLAT-1087 (`25-platform-specific/134-web-test-cross-studio-ei-focus.md`); PLAT-1087 says only that "handler, page, and nav entry are wired". This file records what the page itself does, which is the whole client of the stateless route.

Reading, not running: every claim in this file comes from reading the code. Anything that only a run can settle, and every bug candidate, is marked `[unverified]` and is a note for review, not a finding.

### EIP-101 The device-local bank and its three calls on every change

- **Parent / sub-features:** area 55 as-built web pages. Children EIP-102 (extract and queue), EIP-103 (grading and export).
- **What it does:** The page keeps its facts and their per-fact state in the browser and sends them to the stateless handler on each call. Nothing is stored on the server, and no card is created.
- **Rules and edge cases:**
  1. The bank lives in `localStorage` under `lh.ei.v1` as `{ facts, states, points? }`. A read failure or invalid JSON reads as an empty bank with no message, so a corrupt value silently discards the learner's facts on the next write. `[unverified]` until the corrupt-value case is run.
  2. The first effect loads the bank and sets `ready`; the second effect depends on `[saved, ready]`, so every change to the bank runs it again.
  3. When the bank has facts, that effect makes up to three `POST /api/elaborative-interrogation` calls in sequence: `action: 'lint'` with the facts, `action: 'calibration'` with `saved.points` when that array is non-empty, and `action: 'queue'` with the facts, the states and `today`.
  4. `today` is `Math.floor(Date.now() / 86_400_000)`, a day number, not a date string; the route requires an integer of at least 0 for every action that schedules.
  5. When the bank is empty the effect clears the queue, the summary and the issue list and returns, so an empty bank makes no request at all.
  6. A failed queue call sets the single page error to its message; a failed lint or calibration call is swallowed and clears its own panel instead. A failure therefore looks different depending on which call broke.
  7. The `points` array is declared, read and sent, and nothing on the page ever writes it: no `setSaved` call carries `points`. The calibration panel therefore cannot appear from this page, whatever the learner predicts (EIP-103). `[unverified]` until a graded attempt is inspected in storage.
  8. Facts are appended, never edited or deleted, and their ids are `f1`, `f2` and so on by position. A learner who pastes the same text twice gets two sets of facts with different ids.
  9. The route caps the bank at 200 facts; once the bank holds 200, the next extract call answers 400 because the facts field fails validation, and the page shows that error text.
- **Data:** `Saved { facts: EiFact[], states: EiFactState[], points?: CalibrationPoint[] }`; `EiFact`, `EiFactState`, `EiQueueItem`, `EiSummary`, `EiGrade`, `EiPrompt`, `FactIssue`, `CalibrationReport` from `@learning-hub/core/elaborative-interrogation`.
- **API and events:** `POST /api/elaborative-interrogation` with `action` `lint`, `calibration` or `queue`; `GET` on the same route describes the action list and the limits `{ facts: 200, answerChars: 4000, queue: 50 }`. No events, no storage on the server.
- **UI:** the summary panel, the calibration panel and the fact-bank checks panel, each rendered only when it has content.
- **Repo placement:** `apps/web/app/elaborative-interrogation/page.tsx` (`load`, `KEY`, `dayNumber`, the two effects); `apps/web/src/server/handlers/elaborative-interrogation/route.ts` (schemas and the `lint`, `calibration`, `queue` branches).
- **Dependencies:** PLAT-1478, PLAT-1622, `@learning-hub/core` EI engine, the transport seam.
- **Acceptance:**
  - [ ] A corrupt `lh.ei.v1` value reads as an empty bank without throwing.
  - [ ] An empty bank issues no request.
  - [ ] Every bank change re-runs the lint and queue calls exactly once.
  - [ ] The 200-fact cap surfaces as a visible error, not a silent loss.
- **Test plan:** component test with a stubbed localStorage and transport: empty bank, one fact, corrupt JSON, and a rejected queue call; assert the request count per change.
- **Sources:** repo verified at ada9df66: `apps/web/app/elaborative-interrogation/page.tsx` (lines 24 to 91), `apps/web/src/server/handlers/elaborative-interrogation/route.ts` (lines 26 to 48).
- **Baseline:** `[x]` implemented: the local bank, the three calls and the caps ship. `[ ]` for any way to delete or edit a fact.
- **Arabic and RTL:** the pasted text, the facts and the explanations accept any script, but no field sets `dir="auto"` or a language, so a line that starts with a Latin word renders left to right inside an Arabic explanation. All chrome is English literals.

### EIP-102 Extract, the queue and the prompt loop

- **Parent / sub-features:** EIP-101. Children: none.
- **What it does:** The learner pastes study text, turns it into facts, and then answers one "why" prompt at a time from a due queue.
- **Rules and edge cases:**
  1. "Turn into facts" is disabled while the trimmed textarea is empty and while a request runs. It posts `{ action: 'extract', text }`; the route caps the text at 60 000 characters and returns at most 30 facts by default.
  2. Zero extracted facts is not an error status: the page sets the message "No sentence-length facts found. Use full sentences of 8 to 40 words." and leaves the bank untouched. The textarea is cleared only on success.
  3. Extracted facts are appended with ids continuing the bank's length, and the textarea is cleared, which triggers the queue rebuild through EIP-101's effect.
  4. The queue call sends the states as stored and no explicit limit, so the route's default of 10 due items applies; the route's own maximum is 50.
  5. The current item is always `queue[0]`. The panel shows `Level <n> · <style>` above the prompt text, both taken from the prompt object the queue returned.
  6. The prompt panel has two empty states: "Add some study text to begin" when the bank is empty, and "Nothing due. Come back later." when the bank has facts and the queue is empty.
  7. There is no way to skip a due item, no way to see how many items remain, and no way to reorder the queue; the summary line (facts, attempted, due, mean best, deep) is the only count on the page.
  8. The fact-bank checks panel lists at most the first 8 issues as `<factId>: <message>` and is titled with the total count, so a bank with more than 8 problems shows a count it does not list.
- **Data:** `text`, `queue`, `summary`, `issues`, `busy`, `error`.
- **API and events:** `POST` with `action: 'extract'`, `action: 'queue'` and `action: 'lint'`; the queue call also returns the summary in the same response.
- **UI:** the paste panel with its `textarea` and button, the summary panel, the issue panel and the prompt panel with its two empty states.
- **Repo placement:** `apps/web/app/elaborative-interrogation/page.tsx` (`extract`, `current`, the prompt panel); `packages/core/src/elaborative-interrogation/` for `extractFacts`, `buildQueue`, `summarize`, `lintFacts`.
- **Dependencies:** EIP-101, PLAT-1622.
- **Acceptance:**
  - [ ] Empty text keeps the button disabled.
  - [ ] Zero facts shows the sentence-length message and does not clear the text.
  - [ ] The prompt shows its level and style.
  - [ ] Both empty states appear under their own condition.
- **Test plan:** component test with canned extract and queue responses for the zero-fact case, the empty bank and an empty queue; unit on `extractFacts` boundaries already exists in core.
- **Sources:** repo verified at ada9df66: `apps/web/app/elaborative-interrogation/page.tsx` (`extract` lines 100 to 122, prompt panel lines 209 to 260), `apps/web/src/server/handlers/elaborative-interrogation/route.ts` (`extract` and `queue` branches, lines 76 to 84).
- **Baseline:** `[x]` implemented: extract, the queue and the prompt loop ship.
- **Arabic and RTL:** the prompt text comes from core, which builds it in English; pasted Arabic facts are stored and graded as given, and the explanation textarea has no direction attribute.

### EIP-103 Grading, the confidence slider, the export and the two gaps

- **Parent / sub-features:** EIP-102. Children: none.
- **What it does:** The learner rates how well they expect to explain, writes the explanation, gets a rubric score with feedback, and can export the whole bank as Markdown.
- **Rules and edge cases:**
  1. The confidence slider starts at 60, moves in steps of 5 between 0 and 100, is labelled "How well do you think you will explain it? 60/100", and is disabled once a result exists.
  2. The predicted value is never sent: the grade body is `{ action: 'grade', fact, state, style, answer, today }`, with no prediction field. The route returns no calibration point, and the page never appends one, so the prediction is collected and discarded. `[unverified]` until a graded attempt is inspected.
  3. "Check my explanation" is disabled while the trimmed answer is empty and while a request runs. The route caps the answer at 4000 characters.
  4. The grade response carries `grade`, `state`, `fsrsRating` and `nextPrompt`. The page uses the grade and the state, and ignores `fsrsRating` and `nextPrompt`: the next prompt is rebuilt from the new queue instead, so the core's own style progression for this fact is not what the learner sees next.
  5. The result block is `aria-live="polite"` and shows `Score <total>/<sum of maxima> (<band>)`, then one line per rubric row as `label: score/max (note)`, then the feedback bullets, then a "Next" button.
  6. "Next" clears the result and the answer but leaves the slider where it was, so the next fact inherits the previous fact's predicted confidence.
  7. The result block renders inside the prompt panel, which is keyed on the current queue item. Grading rewrites the state and so rebuilds the queue, and if the graded fact leaves the due queue the prompt becomes a different fact while the result of the previous one is still shown under it. When the queue empties entirely the panel switches to "Nothing due. Come back later." and the rubric is lost. `[unverified]` until a two fact queue is driven through a grade.
  8. The export button appears only when the bank has facts. It posts `{ action: 'export', facts, states }` and renders the returned Markdown in a read-only textarea of 8 rows labelled "Exported Markdown". There is no download, no copy button and no file name.
  9. No card is ever created from a graded explanation: the page does not call the cards API, and `gradeToFsrsRating` is exposed by the route but unused here.
- **Data:** `answer`, `result: { grade, nextPrompt }`, `predicted`, `markdown`.
- **API and events:** `POST` with `action: 'grade'` and `action: 'export'`.
- **UI:** the slider, the answer `textarea`, the result block, the Next button and the export panel.
- **Repo placement:** `apps/web/app/elaborative-interrogation/page.tsx` (`submit`, `rubricTotal`, the result block, the export panel); `@learning-hub/core` `gradeExplanation`, `updateState`, `buildPrompt`, `toMarkdown`, `gradeToFsrsRating`.
- **Dependencies:** EIP-101, EIP-102, PLAT-1622.
- **Acceptance:**
  - [ ] An empty answer keeps the check button disabled.
  - [ ] The result shows the total, the band, every rubric row and the feedback.
  - [ ] The prediction reaches calibration and the calibration panel can appear. (Fails today.)
  - [ ] The rubric stays attached to the fact it graded. (Fails today.)
  - [ ] Export renders Markdown for the current bank.
- **Test plan:** component test with a canned grade response for the result rendering and the Next reset; a two-fact queue case that shows the result under the wrong prompt (fails today); a calibration case asserting a `points` write (fails today).
- **Sources:** repo verified at ada9df66: `apps/web/app/elaborative-interrogation/page.tsx` (`submit` lines 123 to 160, result block lines 231 to 258, export panel lines 296 to 331), `apps/web/src/server/handlers/elaborative-interrogation/route.ts` (`grade` branch lines 85 to 97, `export` branch line 82).
- **Baseline:** `[x]` implemented: grading, the rubric, the feedback and the Markdown export ship. `[ ]` for the confidence path, the result-to-fact binding and any card creation.
- **Arabic and RTL:** the rubric labels, band names and feedback come from core in English; the explanation is stored as typed; the export renders the facts' own script with no direction markup.
