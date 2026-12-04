# RV-8: the learning-method long tail, 80 routes

Issue #2065, section 4, item RV-8. The sweep is `scripts/ux-shots.mjs` (RV-1); this
list is its 80 routes, grouped the way the verdict table is read, with what each one
showed when it was shot. `scripts/rv8-probe.mjs` is the runner that produced the
pictures and the per-shot facts behind these lines.

Status vocabulary: **rendered** means a person read the pixels of that route;
**shot** means a PNG exists and the facts below were recorded but nobody has read it;
**unrun** means no shot yet. PNGs stay out of the repository; this file is the record.

## A method-core-1

| route                  | status            | what it showed                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ---------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/analogy`             | rendered          | Renders: header, the three theory chips, the convergence panel and the mapping workbench. Two defects: (1) in light mode the convergence panel stays a dark surface with dark-on-dark tab labels (Isomorphic Mapping / Convergence Schema / False Analogy Decoy / FSRS Schema Deck are unreadable) and low-contrast body text; (2) the two base/target case cards fade in to a ghost state - headings 'The General and the Fortress' and 'Duncker's Inoperable Stomach Tumor' stay pale under the panel edge. No sideways scroll at 1280. Fixed upstream in a9c15c6a8 (light-theme and layout on analogy, anchored and argumentation); this shot predates that fix, so the row records what the sweep saw at dec18fcbc, not the fixed state. |
| `/anchored`            | rendered          | Renders: the four sub-goal meters, the eight sub-goal rows, the situated-strengths list and the macrocontext picker. Defect: the tab strip (1. Narrative Anchor & Clues ... 4. Mission Decision & FSRS Deck) and the '8 Sub-Goals' chip are pale-on-pale in light mode; the selected tab is only distinguishable by its underline. Fixed upstream in a9c15c6a8; this shot predates it.                                                                                                                                                                                                                                                                                                                                                       |
| `/apprenticeship`      | rendered          | DEFECT: the first 1500 px of the page (10164 px total, the longest of the batch) is one oversized black loop glyph on white - no header, no sidebar, no first section. A decorative shape is being drawn at viewport scale, so the page opens on a black mark filling the screen. Needs the shape sized and the header above it. Fixed upstream in 262c92fa (the decorative aura svg now has size and colour defaults that hold without CSS); this shot predates it.                                                                                                                                                                                                                                                                         |
| `/argumentation`       | rendered          | Renders: the epistemic-rigor meters, the TAP hierarchy strip, the strengths/vulnerabilities pair, the claim form and the position cards. Defect: the case card's title column collapses to about 150 px at 1280, so 'Atlantic Meridional Overturning Circulation (AMOC) Collapse Threshold' wraps one word per line beside an empty textarea. Contrast and the light surfaces are fine. Fixed upstream in a9c15c6a8; this shot predates it.                                                                                                                                                                                                                                                                                                  |
| `/causal`              | rendered          | Renders clean in light: Pearl's ladder panel, the three-step counterfactual simulator with its two sliders, the foundations row. Light surfaces are white on cream, contrast holds, no sideways scroll. The tab strip's unselected tabs are pale but legible.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `/chunks`              | rendered          | Stuck in its loading state on this box: the header renders ('Chunks / Read one long document as parts you can finish') and then 'Loading your saved plan...' with one empty skeleton panel; the page is 900 px tall, so the real screen cannot be judged without a seeded plan. The loading line is honest and names what it waits on.                                                                                                                                                                                                                                                                                                                                                                                                       |
| `/cognitive-load`      | rendered          | Renders: the telemetry panel with its four meters, the Sweller decomposition, the FSRS calibration, the flow-corridor sliders and the corridor panel. Light surfaces, contrast and spacing hold at 1280; the only oddity is a ghosted 'Review page banner' label at the foot of the crop.                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `/conceptual-change`   | shot (light-1280) | shot recorded, not yet read by eye                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `/consistency`         | rendered          | Stuck in its loading skeleton on this box: header plus two empty panels (900 px). The API read 401s without a session and the query keeps retrying, so the skeleton is what a signed-out person sees. Judge the populated streak view with a seeded session.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `/context-variability` | rendered          | DEFECT FOUND AND FIXED: the load failure printed a 300-character fragment of the server's 500 HTML error page as body text ('<!DOCTYPE html><html><head><meta charSet=...' in rose). The page rendered the transport's error message, and the transport builds that message from a non-JSON response body. Now renders the house LoadFailure notice ('Couldn't load the context audit.') with a retry, and never echoes the body. Re-shot to confirm. The same shape was then fixed across seven more routes upstream in 9ba4220e, with a table-driven dom test that mounts each route over a transport rejecting with an HTML error page.                                                                                                   |
| `/contrasting`         | rendered          | Renders: the four PFL meters, the invariants/distractors pair, the case-variant tab row and six cylinder cards with their measured parameters. Light surfaces hold, no sideways scroll at 1280. Minor: the 'PFL Preparation for Future Learning' tab is grey text on a grey pill, the weakest contrast in the strip.                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `/deliberate`          | unrun             | no shot: the box cannot render 80 routes x 4 shots in the time available                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `/difficulty`          | rendered          | Renders: header, the utility evidence table and the measured/self-reported note. The review-log panel above it is a loading skeleton on this box (no session), so the audit numbers are unverified; what is visible is correct and legible in light.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |

## B method-core-2

| route                        | status            | what it showed                                                                                                                                                                                                                                                                                                |
| ---------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/dual-coding`               | unrun             | no shot: the box cannot render 80 routes x 4 shots in the time available                                                                                                                                                                                                                                      |
| `/dual-process`              | rendered          | Renders: the diagnostic HUD with three system cards, three meters, the four-stage strip and the triage case with three impression cards. Defect: the context tab row (Emergency Medicine / Distributed Raft / Macro-Finance) runs past the right edge at 1280 and the third chip is clipped ('Macro-Financ'). |
| `/elaborative-interrogation` | unrun             | no shot: the box cannot render 80 routes x 4 shots in the time available                                                                                                                                                                                                                                      |
| `/epistemic`                 | rendered          | Renders: the ENA telemetry panel with its three meters and two note cards, the four-step tab strip, the discourse transcripts with tag chips and the add-utterance form. Light surfaces and contrast hold at 1280, no sideways scroll.                                                                        |
| `/equilibrium`               | unrun             | no shot: the box cannot render 80 routes x 4 shots in the time available                                                                                                                                                                                                                                      |
| `/feedback-studio`           | rendered          | Renders the Practice tab: scenario picker, the four-choice question, the confidence slider and the commit button. Short page (900 px) because the analyzer and deck are behind tabs; the tab row is the only way to reach them, so RV-2 state shots are what would cover those.                               |
| `/feynman`                   | unrun             | no shot: the box cannot render 80 routes x 4 shots in the time available                                                                                                                                                                                                                                      |
| `/flexibility`               | shot (light-1280) | shot recorded, not yet read by eye                                                                                                                                                                                                                                                                            |
| `/generation`                | unrun             | no shot: the box cannot render 80 routes x 4 shots in the time available                                                                                                                                                                                                                                      |
| `/implementation-intentions` | shot (light-1280) | shot recorded, not yet read by eye                                                                                                                                                                                                                                                                            |
| `/inquiry`                   | unrun             | no shot: the box cannot render 80 routes x 4 shots in the time available                                                                                                                                                                                                                                      |
| `/interactivity`             | unrun             | no shot: the box cannot render 80 routes x 4 shots in the time available                                                                                                                                                                                                                                      |
| `/interference`              | unrun             | no shot: the box cannot render 80 routes x 4 shots in the time available                                                                                                                                                                                                                                      |

## C method-core-3

| route                   | status | what it showed                                                           |
| ----------------------- | ------ | ------------------------------------------------------------------------ |
| `/interleaving`         | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/model-inquiry`        | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/motivation`           | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/online`               | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/pair`                 | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/peer-instruction`     | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/physiology`           | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/productive-failure`   | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/prototype-exemplar`   | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/reciprocal-teaching`  | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/retrieval-forgetting` | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/scaffolding`          | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/self-explanation`     | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |

## D method-core-4

| route                    | status | what it showed                                                           |
| ------------------------ | ------ | ------------------------------------------------------------------------ |
| `/skills`                | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/sleep-tmr`             | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/srl`                   | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/step-up`               | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/successive-relearning` | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/system-dynamics`       | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/threshold`             | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/tutor`                 | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/voice-tutor`           | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/weakness`              | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/weekly`                | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/workload`              | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/zpd`                   | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |

## E inbox-tasks

| route                    | status | what it showed                                                           |
| ------------------------ | ------ | ------------------------------------------------------------------------ |
| `/inbox`                 | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/inbox/automation`      | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/inbox/digest`          | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/inbox/organize`        | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/inbox/rules`           | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/tasks/finish-day`      | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/tasks/projects`        | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/tasks/projects/detail` | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/tasks/tags`            | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/tasks/tags/detail`     | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |

## F idea-tools

| route                      | status | what it showed                                                           |
| -------------------------- | ------ | ------------------------------------------------------------------------ |
| `/audio-commute`           | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/capture/share`           | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/card-schedule`           | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/cards`                   | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/categorization`          | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/collaborative`           | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/comments`                | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/complex-problem-solving` | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/curiosity`               | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/databases`               | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/debate`                  | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/focus/goals`             | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/free-recall`             | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/habits`                  | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/ideas`                   | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/journal`                 | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/quotes`                  | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |
| `/retention-planner`       | unrun  | no shot: the box cannot render 80 routes x 4 shots in the time available |

## What this batch established

- The box that produced these shots is 1 vCPU and 2 GB. `next dev` (Turbopack) grows to
  about 1.4 GB of that within minutes and then stops answering, so the runner restarts
  the server whenever free memory drops below 300 MB. That is why coverage is partial.
- No route was judged in a signed-in state: every API read 401s on this box, so a page
  that loads data shows its loading or empty state, not the screen a learner sees.
- The finding worth acting on is `context-variability`: it printed a fragment of the
  server's HTML error page as body text, because it rendered the transport's error
  message and the transport builds that message from a non-JSON response body. Fixed in
  this slice by rendering the house `LoadFailure` notice instead.

## Fixed upstream while this batch was running

- `a9c15c6a8` fixed the light-theme and layout defects on `analogy`, `anchored` and
  `argumentation`; `262c92fa` sized the decorative aura svg that filled the first screen
  of `apprenticeship`; `9ba4220e` fixed the raw-error pattern on seven more routes and
  added a dom test that mounts each of them over a transport rejecting with an HTML error
  page. The shots behind the rows above were taken at dec18fcbc, before those commits, so
  the rows record what the sweep saw then; re-shoot to record the fixed state.

- The same shape (`setError(e.message)` then `{error}`) is still in `feynman`,
  `free-recall`, `interference`, `elaborative-interrogation`, `tutor`,
  `retrieval-forgetting` and `inbox/organize`. Filed, not fixed: one PR per pattern,
  and each needs its own shot.
