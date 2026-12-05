# 42.1 Free Recall page

**Status:** reachable - `apps/web/app/free-recall/page.tsx` exists and the import graph reaches it; `apps/web/tests/free-recall-passage-gate.test.ts` imports it; not driven in a browser.

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: repo checked at commit 3f69644 of `main`. Template: `../00-entry-template.md`. Grounded in `apps/web/app/free-recall/page.tsx` (222 lines, read in full). The scoring handler is contracted in DISC-967, the core module in DISC-642, and the web integration suite in PLAT-1089; this file covers only the page surface, which no existing entry describes.

### RPR-101 Four-phase recall flow with a minimum passage gate

- **Parent / sub-features:** area 42 retrieval and practice studios. Children RPR-102, RPR-103, RPR-104.
- **What it does:** The Free Recall page walks the learner through exactly four phases in order: `edit` (paste the passage), `study` (read it), `recall` (write everything remembered while the passage is hidden), and `result` (see the scored report). Phase is local React state; nothing persists between visits.
- **Rules and edge cases:**
  1. The Start studying button stays disabled until the trimmed passage is at least 40 characters, so a study session always has real material.
  2. Moving from study to recall clears any earlier recall text, so each attempt starts blank.
  3. The passage is shown verbatim in the study phase with whitespace preserved and is never shown during recall.
  4. The page is a client component and talks to the server only through `@/lib/transport` (`apiSend`), matching the repo transport rule.
  5. An empty passage in the edit phase renders an EmptyState with the Brain icon and the text "Paste a passage to begin" instead of a blank panel.
- **Data:** local state only: `passage`, `recall`, `history: number[]` of per-round scores, `result: ScoreResponse | null`, `sent` and `busy` flags, `error: string | null`.
- **API and events:** none in this entry; the score call is RPR-102.
- **UI:** `/free-recall`, one Panel per phase plus the empty state.
- **Repo placement:** `apps/web/app/free-recall/page.tsx`.
- **Dependencies:** DISC-967 (route contract), TEC-002 (technique framing).
- **Acceptance:**
  - [x] A 39-character passage cannot enter the study phase; a 40-character one can. `apps/web/tests/free-recall-passage-gate.test.ts`; behaviour in `apps/web/src/lib/free-recall-passage.ts:6` (threshold) and `apps/web/app/free-recall/page.tsx:109` (the gate)
  - [ ] Re-entering recall clears the previous recall text.
  - [ ] No network call fires before the learner submits a recall.
- **Test plan:** manual script: paste 39 characters and confirm the gate, add one character, proceed, confirm the passage hides in the recall phase.
- **Sources:** repo verified at 3f69644: `apps/web/app/free-recall/page.tsx`.
- **Baseline:** [x] implemented: the four-phase flow ships in `apps/web/app/free-recall/page.tsx`.
- **Arabic and RTL:** the passage textarea inherits page direction; scoring is language-agnostic core logic. No direction-specific behavior.

### RPR-102 Scoring request and round bookkeeping

- **Parent / sub-features:** RPR-101.
- **What it does:** When the learner taps "Check my recall", the page POSTs to `/api/free-recall` with `action: 'score'`, the passage as `{ text }`, the recall text, and the local score history. On success it stores the whole `ScoreResponse`, appends `report.recallScore` to the history, switches to the result phase, and resets the gap-sent flag.
- **Rules and edge cases:**
  1. The request body is exactly `{ action, passage: { text: passage }, recall, history }`; the handler (DISC-967) is stateless, so the page's history array is the only memory between rounds.
  2. The typed response is `{ report: RecallReport, gaps: UnitResult[], eiFacts: EiFact[], next: { action: 'retry' | 'explain' | 'done', reason: string }, delayMinutes: number, round: number }`.
  3. While a request is in flight the submit button is disabled via `busy`, so a double tap cannot double-score.
  4. A failed request sets an error string shown in a `role="alert"` paragraph; the learner stays in the recall phase with their text intact.
  5. `EiFact` is imported as a type from `@learning-hub/core/elaborative-interrogation` and `RecallReport`/`UnitResult` from `@learning-hub/core/free-recall`; the page holds no scoring logic of its own.
- **Data:** `ScoreResponse` as above; `history` grows by one score per successful round.
- **API and events:** `POST /api/free-recall` (score action).
- **UI:** the recall panel's submit button and the alert line.
- **Repo placement:** `apps/web/app/free-recall/page.tsx`; handler `apps/web/src/server/handlers/free-recall/route.ts` (DISC-967).
- **Dependencies:** DISC-967, DISC-642 (core free-recall module).
- **Acceptance:**
  - [x] The request body carries the current history array on every round. `apps/web/tests/free-recall-round.test.ts`; behaviour in `apps/web/src/lib/free-recall-round.ts:18` and `apps/web/app/free-recall/page.tsx:43`
  - [x] A failed score leaves the recall text and phase unchanged and shows the alert. `apps/web/tests/dom/free-recall-failed-score.test.tsx`
- **Test plan:** handler integration exists as PLAT-1089; manual: throttle the network, submit, confirm the busy state and the error path.
- **Sources:** repo verified at 3f69644: `apps/web/app/free-recall/page.tsx`.
- **Baseline:** [x] implemented: the score wiring ships in `apps/web/app/free-recall/page.tsx`.
- **Arabic and RTL:** no direction-specific behavior.

### RPR-103 Result panel: units, intrusions, feedback and the honest next step

- **Parent / sub-features:** RPR-101.
- **What it does:** The result phase renders the round number, the score out of 100 with its band, the recalled/partial/missed counts, every idea unit with its per-unit status, any intrusion sentences under "Check these sentences", the core feedback bullets, and the core-chosen next action with its reason and a suggested wait.
- **Rules and edge cases:**
  1. Each idea unit renders as `[status] text` with the status in a monospace span, so recalled, partial and missed ideas are distinguishable at a glance.
  2. The intrusions block appears only when `report.intrusions` is non-empty; an intrusion is something the learner wrote that the passage does not support.
  3. The next step is whatever core returns in `next` (`retry`, `explain` or `done`) with its `reason`; the page displays it verbatim and never overrides it.
  4. The suggested wait renders in minutes, switching to whole hours (`Math.round(delayMinutes / 60)` with an "h" suffix) at 60 minutes and up.
  5. "Re-read and try again" returns to the study phase, keeping the passage, so the next round starts from reading, not from editing.
  6. The whole result region is `aria-live="polite"` so a screen reader announces the new report.
- **Data:** renders `result.report` (`units`, `intrusions`, `feedback`, `recallScore`, `band`, `recalled`, `partial`, `missed`), `result.next`, `result.delayMinutes`, `result.round`.
- **API and events:** none directly.
- **UI:** result Panel with the counts line, unit list, intrusions block, feedback list, next-step line and two buttons.
- **Repo placement:** `apps/web/app/free-recall/page.tsx`.
- **Dependencies:** RPR-102; core report shapes in DISC-642.
- **Acceptance:**
  - [ ] A report with zero intrusions renders no intrusions block.
  - [x] A 90-minute suggestion renders as "2 h" (rounded), a 45-minute one as "45 min". `apps/web/tests/free-recall-round.test.ts`; behaviour in `apps/web/src/lib/free-recall-round.ts:26` and `apps/web/app/free-recall/page.tsx:184`
  - [ ] The displayed next action and reason equal the core response fields.
- **Test plan:** manual or component test with a canned ScoreResponse: verify the counts line, unit statuses, and the minute/hour switch.
- **Sources:** repo verified at 3f69644: `apps/web/app/free-recall/page.tsx`.
- **Baseline:** [x] implemented: the result panel ships in `apps/web/app/free-recall/page.tsx`.
- **Arabic and RTL:** the status brackets are punctuation-stable; unit text inherits direction. No direction-specific behavior.

### RPR-104 Missed ideas hand off to the Elaborative Interrogation bank

- **Parent / sub-features:** RPR-101.
- **What it does:** When core returns gap facts, the result panel offers "Explain the N gap(s) (add to Elaborative Interrogation)". Tapping it POSTs every returned `eiFact` to `/api/elaborative-interrogation/bank` with `action: 'add'`, passing `statement`, `keyTerms` and `priorKnowledge`, then marks the handoff as sent.
- **Rules and edge cases:**
  1. The button exists only when `result.eiFacts.length > 0`; a clean round with no gaps offers no handoff.
  2. Facts are sent sequentially, one POST per fact, so one failure aborts the loop and surfaces its message in the shared error line instead of half-succeeding silently.
  3. After a successful send the button disables and its label becomes "Added to Elaborative Interrogation"; the `sent` flag resets on the next scoring round (RPR-102).
  4. The button is also disabled while `busy`, so a slow network cannot enqueue the same facts twice.
  5. The page sends exactly the core-produced fields and adds nothing of its own, keeping the bank free of page-invented facts.
- **Data:** `result.eiFacts: EiFact[]` (`statement`, `keyTerms`, `priorKnowledge`); `sent: boolean`.
- **API and events:** `POST /api/elaborative-interrogation/bank` (add action), one call per gap fact.
- **UI:** the secondary button in the result panel with its two label states.
- **Repo placement:** `apps/web/app/free-recall/page.tsx`; bank handler under `apps/web/src/server/handlers/elaborative-interrogation/`.
- **Dependencies:** RPR-103; the EI bank is the elaborative-interrogation surface (ELB-001 frames the gap-to-question idea).
- **Acceptance:**
  - [x] With zero gap facts the handoff button does not render. `apps/web/tests/free-recall-round.test.ts`; behaviour in `apps/web/src/lib/free-recall-round.ts:42` and `apps/web/app/free-recall/page.tsx:194`
  - [x] After a successful send the button reads "Added to Elaborative Interrogation" and is disabled. `apps/web/tests/free-recall-round.test.ts`; behaviour in `apps/web/src/lib/free-recall-round.ts:42` and `apps/web/app/free-recall/page.tsx:198`
  - [x] Scoring a new round re-enables the handoff for the new gaps. `apps/web/tests/free-recall-round.test.ts`; behaviour in `apps/web/app/free-recall/page.tsx:47` (sent reset after a score)
- **Test plan:** manual script: run a round with known gaps, send them, verify the bank lists the new facts and the button state flips.
- **Sources:** repo verified at 3f69644: `apps/web/app/free-recall/page.tsx`.
- **Baseline:** [x] implemented: the gap handoff ships in `apps/web/app/free-recall/page.tsx`.
- **Arabic and RTL:** no direction-specific behavior.
