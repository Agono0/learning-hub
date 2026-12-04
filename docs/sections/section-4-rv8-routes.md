# RV-8: the learning-method long tail, 80 routes

Issue #2065, section 4, item RV-8. The sweep is `scripts/ux-shots.mjs` (RV-1); this
list is its 80 routes, grouped the way the verdict table is read, with what each one
showed when it was shot. `scripts/rv8-probe.mjs` is the runner that produced the
pictures and the per-shot facts behind these lines.

Status vocabulary: **rendered** means a person read the pixels of that route;
**shot** means a PNG exists and the facts below were recorded but nobody has read it;
**unrun** means no shot yet. PNGs stay out of the repository; this file is the record.

## A method-core-1

| route                  | status   | what it showed                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ---------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/analogy`             | rendered | Renders: header, the three theory chips, the convergence panel and the mapping workbench. Two defects: (1) in light mode the convergence panel stays a dark surface with dark-on-dark tab labels (Isomorphic Mapping / Convergence Schema / False Analogy Decoy / FSRS Schema Deck are unreadable) and low-contrast body text; (2) the two base/target case cards fade in to a ghost state - headings 'The General and the Fortress' and 'Duncker's Inoperable Stomach Tumor' stay pale under the panel edge. No sideways scroll at 1280.                                   |
| `/anchored`            | rendered | Renders: the four sub-goal meters, the eight sub-goal rows, the situated-strengths list and the macrocontext picker. Defect: the tab strip (1. Narrative Anchor & Clues ... 4. Mission Decision & FSRS Deck) and the '8 Sub-Goals' chip are pale-on-pale in light mode; the selected tab is only distinguishable by its underline.                                                                                                                                                                                                                                          |
| `/apprenticeship`      | rendered | DEFECT: the first 1500 px of the page (10164 px total, the longest of the batch) is one oversized black loop glyph on white - no header, no sidebar, no first section. A decorative shape is being drawn at viewport scale, so the page opens on a black mark filling the screen. Needs the shape sized and the header above it.                                                                                                                                                                                                                                            |
| `/argumentation`       | rendered | Renders: the epistemic-rigor meters, the TAP hierarchy strip, the strengths/vulnerabilities pair, the claim form and the position cards. Defect: the case card's title column collapses to about 150 px at 1280, so 'Atlantic Meridional Overturning Circulation (AMOC) Collapse Threshold' wraps one word per line beside an empty textarea. Contrast and the light surfaces are fine.                                                                                                                                                                                     |
| `/causal`              | rendered | Renders clean in light: Pearl's ladder panel, the three-step counterfactual simulator with its two sliders, the foundations row. Light surfaces are white on cream, contrast holds, no sideways scroll. The tab strip's unselected tabs are pale but legible.                                                                                                                                                                                                                                                                                                               |
| `/chunks`              | rendered | Stuck in its loading state on this box: the header renders ('Chunks / Read one long document as parts you can finish') and then 'Loading your saved plan...' with one empty skeleton panel; the page is 900 px tall, so the real screen cannot be judged without a seeded plan. The loading line is honest and names what it waits on.                                                                                                                                                                                                                                      |
| `/cognitive-load`      | rendered | Renders: the telemetry panel with its four meters, the Sweller decomposition, the FSRS calibration, the flow-corridor sliders and the corridor panel. Light surfaces, contrast and spacing hold at 1280; the only oddity is a ghosted 'Review page banner' label at the foot of the crop.                                                                                                                                                                                                                                                                                   |
| `/conceptual-change`   | rendered | rendered (360 and 1280, light and dark, English; Arabic not shot, the page copy is hard-coded English). Renders: chip strip, HUD with four meters, Posner sub-scores, four tabs, the six-dimension attribute grid. Light surfaces and contrast hold, no sideways scroll, no console errors. The topic chip strip at 1280 cuts 'DC Electric Current' at the right edge (a scroll strip, not a defect). No defect.                                                                                                                                                            |
| `/consistency`         | rendered | Stuck in its loading skeleton on this box: header plus two empty panels (900 px). The API read 401s without a session and the query keeps retrying, so the skeleton is what a signed-out person sees. Judge the populated streak view with a seeded session.                                                                                                                                                                                                                                                                                                                |
| `/context-variability` | rendered | DEFECT FOUND AND FIXED: the load failure printed a 300-character fragment of the server's 500 HTML error page as body text ('<!DOCTYPE html><html><head><meta charSet=...' in rose). The page rendered the transport's error message, and the transport builds that message from a non-JSON response body. Now renders the house LoadFailure notice ('Couldn't load the context audit.') with a retry, and never echoes the body. Re-shot to confirm.                                                                                                                       |
| `/contrasting`         | rendered | rendered (360 and 1280, light and dark, English). Renders: telemetry HUD, case-set and tab strips, six cylinder cards, the dimension picker. No sideways scroll, contrast holds. Not fixed: the telemetry card prints raw ids ('dim-mass-vol-ratio', 'mass_g', 'volume_cm3') as user text (ContrastingCasesStudio data ids, needs display labels). The case-set strip truncates 'Building Envelope Wall Insu...' at 1280 (scroll strip).                                                                                                                                    |
| `/deliberate`          | rendered | rendered (360 and 1280, light and dark, English). Renders: header, HUD, four tabs, the first drill. DEFECT FOUND AND FIXED: at 360 the page scrolled sideways (366 px on a 360 viewport) because the HUD title row in src/ui/DeliberatePracticeHUD.tsx:72 did not wrap; added flex-wrap (that file is in ui/, so it is in the separate ui patch). 1280 light/dark clean. The page title is repeated by the studio's own header (same words twice), not changed. The three foundation cards under the studio were invisible in the shots (GSAP reveal, see difficulty note). |
| `/difficulty`          | rendered | rendered (360 and 1280, light and dark, English). With the hub answering 503 the page shows its header, the 'Could not load telemetry' failure with a plain sentence (no raw error text), the evidence table and the measured/self-reported note. No sideways scroll. Populated state with real telemetry not rendered. No defect.                                                                                                                                                                                                                                          |

## B method-core-2

| route                        | status   | what it showed                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ---------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/dual-coding`               | rendered | rendered (360 and 1280, light and dark, English). Renders: HUD, four tabs, the verbal list and the visuospatial canvas. No sideways scroll, contrast holds. Not fixed: at 1280 the canvas nodes overlap and clip ('Quorum Alpha (2f' under 'Quorum Beta', 'State box Byzantine F...'); the absolute-positioned node layout in DualCodingStudio needs measured positions. The empty panel at the page bottom is the GSAP-revealed foundation row, invisible in a static shot (not verified).                                                                                                                  |
| `/dual-process`              | rendered | rendered (360 and 1280, light and dark, English). Renders: HUD with System 1/2 cards, three meters, four stage tabs, the triage case, the three gut-impression cards. No sideways scroll, contrast holds, no console errors. The scenario chip strip cuts 'Macro-Finance ABCP' at 1280 (scroll strip). No defect.                                                                                                                                                                                                                                                                                            |
| `/elaborative-interrogation` | unrun    | no shot: the box cannot render 80 routes x 4 shots in the time available                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `/epistemic`                 | rendered | rendered (360 and 1280, light and dark, English). Renders: telemetry, four tabs, discourse transcripts with tag codes, the add-utterance form. DEFECT FOUND AND FIXED: at 360 the window-size row pushed the page to 372 px wide; the 'Recompute ENA' button now wraps (EpistemicNetworkStudio.tsx:471 flex-wrap). 1280 clean. The empty panel at the bottom is a GSAP-revealed row, invisible in a static shot (not verified).                                                                                                                                                                              |
| `/equilibrium`               | rendered | rendered (360 and 1280, light and dark, English). DEFECT FOUND AND FIXED: in light mode the studio painted bg-slate-900/60 panels with slate-100/200 text and the HUD was a dark surface with dark-on-dark labels (meters, tier cards, strategy cards unreadable). ReflectiveEquilibriumStudio.tsx now has a light surface with the dark variant kept (code patch); ui/ReflectiveEquilibriumHUD.tsx got the same treatment (ui patch, separate because ui/ is shared in name, only this studio imports it). Re-shot light and dark at 1280, light reads clean, dark unchanged. 360 shot, no sideways scroll. |
| `/feedback-studio`           | rendered | rendered (360 and 1280, light and dark, English). Renders: header, Practice/Analyzer/Deck tabs, scenario select, the first question with four options, confidence slider and Commit answer. Short page, no sideways scroll, contrast holds. Analyzer and Deck tabs and the post-commit feedback state not rendered. No defect.                                                                                                                                                                                                                                                                               |
| `/feynman`                   | unrun    | no shot: the box cannot render 80 routes x 4 shots in the time available                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `/flexibility`               | rendered | rendered (360 and 1280, light and dark, English). DEFECT FOUND AND FIXED: same as /equilibrium. In light mode the domain suite bar, HUD, hat and lens buttons and the case card title ('Global Payment Gateway Cascading Retry Storm', white on white) were unreadable. CognitiveFlexibilityStudio.tsx light variants (code patch) and ui/CognitiveFlexibilityHUD.tsx (ui patch). Re-shot light and dark at 1280, light reads clean; the active 'White' hat button is a muted purple but legible. 360 no sideways scroll.                                                                                    |
| `/generation`                | rendered | rendered (360 and 1280, light and dark, English). Renders: matrix HUD, ladder tabs, the stem-completion drill, primer and mechanism cards. No sideways scroll, contrast holds. Not fixed: in the 2D memory phase-space chart the axis label 'STORAGE STRENGTH (SS)' overprints the 'Slow ascent / High SS Low RS' corner label, and the two bottom corner labels collide with the axis label (DesirableDifficultyStudio chart, absolute-positioned labels). The empty panel at the bottom is a GSAP-revealed row, invisible in a static shot (not verified).                                                 |
| `/implementation-intentions` | unrun    | no shot: the box cannot render 80 routes x 4 shots in the time available                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `/inquiry`                   | unrun    | no shot: the box cannot render 80 routes x 4 shots in the time available                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `/interactivity`             | unrun    | no shot: the box cannot render 80 routes x 4 shots in the time available                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `/interference`              | unrun    | no shot: the box cannot render 80 routes x 4 shots in the time available                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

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
