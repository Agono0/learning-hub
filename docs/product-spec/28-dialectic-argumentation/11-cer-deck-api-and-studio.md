# 28.11 CER deck, surfaces and studio

**Status:** reachable - `apps/web/app/argumentation/page.tsx` exists and the import graph reaches it; `packages/core/tests/cer-engine.test.ts` imports it; not driven in a browser.

Header: read at head of `docs/product-spec-1` (spec head 28182a68 for the overlap check). Template: `../00-entry-template.md`. This file covers the Claim-Evidence-Reasoning (CER) argumentation studio at `/argumentation`, which sits next to the dialectic studio of 28.01 to 28.08 and shares no entry with it. Overlap, read by content at head 11d37a8a: 25/194 PLAT-1382 (studio contract), 25/240 PLAT-1611 (engine barrel), 26/204 DISC-895 (HUD contract), 26/216 DISC-953 (route contract), 25/137 and 26/143 (test pins) and 20/01 (names cer-engine only as unknown-reuse rubric code). Those entries state that the pieces exist and name the exports. None states a formula, threshold, default, fallback or defect, so this file records only the as-built mechanics and cites them as dependencies. Note: DISC-953 and its baseline line give the path `argumentation/argumentation/route.ts`, which is not the path I fetched (`apps/web/src/server/handlers/argumentation/route.ts`); the owner of 26 may want to check.

### DIA-917 The review deck has four cards whose stability follows the rigor score

- **Parent / sub-features:** area 28. Parent DIA-915.
- **What it does:** `generateCERFSRSDeck` turns a case and a scored answer into four spaced repetition cards with starting stability and difficulty set from ERS.
- **Rules and edge cases:**
  - 1. Base stability is 2.0 + ERS/100 times 3.5 (days), from 2.0 to 5.5. Base difficulty is 7.5 - ERS/100 times 4.5, from 7.5 down to 3.0. A stronger answer starts the cards more stable and easier.
  - 2. Card types and their multipliers: claim retrieval stability x1.1 and base difficulty, evidence audit x1.0 and +0.8, causal reasoning x1.2 and -0.4, rebuttal defense x0.9 and +1.2. Values are rounded to one decimal.
  - 3. Card ids are `card-<debateId>-claim`, `-evidence-audit`, `-reasoning` and `-rebuttal`, so generating twice gives the same ids. Each card has tags for argumentation, the card kind, the domain and the debate id.
  - 4. The evidence audit card uses the first genuine and the first not-genuine item of the case, not the learner's picks. The reasoning card uses the first principle of the case. The rebuttal card uses the first counter-argument.
  - 5. The deck carries the debate id and title, the creation time in milliseconds and the ERS baseline.
  - 6. Nothing in what I read saves these cards into the learner's deck. The studio shows them in the synthesis tab only.
- **Data:** A deck object returned to the caller. Not stored by this module.
- **API and events:** `generate_deck` on `POST /api/argumentation`; `POST /cognitive/cer/deck` on the server.
- **UI:** The synthesis tab lists the four cards.
- **Repo placement:** `packages/core/src/argumentation/cer-engine.ts` (`generateCERFSRSDeck`).
- **Dependencies:** DIA-915. Also: PLAT-1611.
- **Acceptance:**
  - [ ] ERS 100 gives base stability 5.5 and base difficulty 3.0.
  - [ ] The deck always has four cards with the four kinds.
  - [ ] Generating twice for the same input gives the same ids and numbers (not the same time stamp).
- **Test plan:** Table tests on ERS 0, 50 and 100 for each card. A separate test that the cards are persisted once persistence exists.
- **Sources:** read at head: `packages/core/src/argumentation/cer-engine.ts` section 5.
- **Baseline:** `[x]` deck generation implemented. `[ ]` saving the cards is not found in the files I read.
- **Arabic and RTL:** Card text mixes bold markup with English labels. An Arabic build needs translated fronts and backs with direction marks.

### DIA-918 The web endpoint trusts its fallbacks and validates two ways

- **Parent / sub-features:** area 28. Parent DIA-901. Sibling DIA-919.
- **What it does:** The contract of the `/api/argumentation` handler is DISC-953. This entry adds only how it validates and what it falls back to.
- **Rules and edge cases:**
  - 1. POST actions are evaluate_argument (the default), counter_argue and generate_deck. The body is validated by a zod schema through `readJson`.
  - 2. The debate id defaults to `debate-amoc-tipping`, and an unknown id silently falls back to the first case instead of returning an error.
  - 3. A nested `submission` is validated by the full CER schema. Top-level fields are not: they are optional strings, and missing ones get defaults such as the first claim, the first evidence item and canned sentences for the synthesis and reasoning. A short top-level claim passes where the nested one would fail.
  - 4. AS-BUILT: so the two ways of calling the same action have different validation. This is a contract gap.
  - 5. generate_deck returns the deck as the body, with no success flag, while the other actions return `{ success, action, ... }`. A client has to know which shape each action returns.
  - 6. The studio calls generate_deck and, if the call fails or returns no cards, builds the deck locally with the same function. Evaluation and counter-arguments are always computed locally in the studio and never call the API.
- **Data:** No state. Everything is computed per request.
- **API and events:** `GET /api/argumentation`; `POST /api/argumentation`.
- **UI:** The studio's Generate deck action.
- **Repo placement:** `apps/web/src/server/handlers/argumentation/route.ts`.
- **Dependencies:** DIA-902, DIA-916, DIA-917. Also: DISC-953 (route contract, states only what the handler is for).
- **Acceptance:**
  - [ ] An unknown debate id returns the first case's result instead of an error, as written today.
  - [ ] A top-level claimStatement of 2 characters is accepted, and the nested form rejects it.
  - [ ] If the API call for the deck fails, the studio still shows four cards.
- **Test plan:** Handler tests for each action and for both submission shapes.
- **Sources:** read at head: `apps/web/src/server/handlers/argumentation/route.ts` in full; `apps/web/src/components/ArgumentationStudio.tsx` lines 138 to 160.
- **Baseline:** `[~]` implemented with the validation gap.
- **Arabic and RTL:** The default sentences are English. An Arabic client that omits fields would be scored on English text.

### DIA-919 The same engine is reachable from the server, MCP and CLI

- **Parent / sub-features:** area 28. Parent DIA-918.
- **What it does:** Besides the web endpoint, the CER engine is exposed on three other surfaces so the same evaluation can be run outside the browser.
- **Rules and edge cases:**
  - 1. Server routes: `GET /cognitive/cer/debates`, `POST /cognitive/cer/counter`, `POST /cognitive/cer/evaluate` and `POST /cognitive/cer/deck` in the advanced routes file. The URL prefix above these paths was not read.
  - 2. MCP tools: `cer_list_debates`, `cer_counter_argue`, `cer_evaluate_argument` and `cer_generate_deck`. The evaluate tool extends the submission schema and defaults the debate to `debate-amoc-tipping`.
  - 3. CLI: a `cer` command with subcommands for listing debates (`debates` or `list`) and for the counter-argument (`counter`), and further paths that run evaluate and deck in one go. It prints a debate list with domain, difficulty and counts of claims, evidence and principles.
  - 4. All four call the same core functions, so scoring cannot differ between surfaces. Only validation and defaults differ (DIA-918).
  - 5. The server route layers demo defaults on top of the core schema. A default submission scores as a real one, so a call with an empty body returns an evaluation, not an error.
  - 6. Whether the mobile or native shells call any of these was not checked.
- **Data:** No state on any surface.
- **API and events:** The four server routes and four MCP tools above.
- **UI:** None. Terminal and agent surfaces.
- **Repo placement:** `apps/server/src/routes/advanced.ts`; `apps/mcp/src/tools/advanced-learning.ts`; `apps/cli/src/commands/advanced-learning.ts`.
- **Dependencies:** DIA-918. Also: DISC-953.
- **Acceptance:**
  - [ ] The same submission scores the same on the web, server, MCP and CLI.
  - [ ] An empty body to the server evaluate route returns an evaluation using defaults.
  - [ ] The CLI list command shows five debates.
- **Test plan:** A cross-surface test that runs one fixed submission on all four and compares the ERS.
- **Sources:** read at head: matching sections of the three files (grep and partial reads: route comments, tool names, CLI list and counter code).
- **Baseline:** `[x]` the four surfaces exist. `[ ]` their full request and response shapes were not read.
- **Arabic and RTL:** CLI output uses English text and box-drawing characters, and may render poorly in a right to left terminal.

### DIA-920 The first case opens pre-filled and the others open empty

- **Parent / sub-features:** area 28. Parent DIA-901. Sibling DIA-915.
- **What it does:** The studio contract is PLAT-1382. This entry adds the starting state: the `/argumentation` page opens on the first case with the claim, evidence, principle and all three free texts already filled in, so the telemetry shows a real score before the learner types.
- **Rules and edge cases:**
  - 1. The page title is `Epistemic Argumentation Studio | Learning HUB`. It has four tabs: Phenomenon and Claims, Evidence Pool (with a count), Reasoning and Rebuttal, Dialectic Synthesis.
  - 2. The first case starts with the near-term tipping claim, the first evidence item, the first principle and sentences about sea surface temperature variance, salt advection and the RAPID array, so the first score is high before any input.
  - 3. A learner who skips to the deck button therefore generates a deck from the pre-filled answer. Switching debates clears the texts, so every other case starts empty and scores low.
  - 4. AS-BUILT: the two starting states differ, which makes the first case look easy and the others hard. This is an inconsistency, not a designed difficulty curve.
  - 5. A Reset Case button restores the current case's defaults using the same handler as a debate switch, so the first case resets to empty, not to its pre-filled text.
  - 6. A debate select has an aria label. An insert-connector handler appends causal words to the reasoning text. The studio gives no save, share or history.
- **Data:** Component state only. Reloading the page loses everything.
- **API and events:** None for scoring. `POST /api/argumentation` for the deck.
- **UI:** A telemetry panel above the tabs, then the phase content.
- **Repo placement:** `apps/web/app/argumentation/page.tsx`; `apps/web/src/components/ArgumentationStudio.tsx`; `apps/web/src/ui/ArgumentationHUD.tsx`.
- **Dependencies:** DIA-902, DIA-915, DIA-918. Also: PLAT-1382 (studio contract), DISC-895 (HUD contract).
- **Acceptance:**
  - [ ] A fresh load of the first case shows a non-zero rigor score.
  - [ ] Pressing Reset Case on the first case clears the texts.
  - [ ] Reloading the page loses the answer.
- **Test plan:** Component test of the first render and of the reset path. A visual check of the four tabs.
- **Sources:** read at head: `apps/web/app/argumentation/page.tsx`, `apps/web/src/components/ArgumentationStudio.tsx` lines 1 to 200 and partial reads of the rest, `apps/web/src/ui/ArgumentationHUD.tsx` lines 1 to 165. Lines 200 to 600 of the studio and the HUD tail were not read.
- **Baseline:** `[~]` implemented with the inconsistent starting state.
- **Arabic and RTL:** All visible labels are English and hard coded. No dir attribute was seen on the text areas. Both are gaps for Arabic.
