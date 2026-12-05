# Core test contracts: habits, HTML scanning, hypercorrection, ICS parsing, ideas

Grounded in `packages/core/tests/{habits,html-scan,hypercorrection-engine,ics-parse,ideas}.test.ts` (read this session).

### DISC-652 Habits domain contract

- **What it does:** tests/habits.test.ts (139 lines) pins the habits domain: habit-loop validation, stacking chain order, solidifying thresholds, and the dopamine menu.
- **Repo placement:** `packages/core/tests/habits.test.ts` over `src/habits` (`validateHabit`, `stackChainOrder`, `solidifying`, `dopamineSuggestion`, `DOPAMINE_MENU`, `SOLIDIFYING_THRESHOLDS`).
- **Rules:**
  - `validateHabit` accepts a complete habit loop (cue, craving, response, reward) with no errors or warnings.
  - Missing cue and missing response are blocking errors; other gaps surface as warnings.
  - `stackChainOrder` pins habit-stacking order; `solidifying` applies SOLIDIFYING_THRESHOLDS.
  - `dopamineSuggestion` draws from DOPAMINE_MENU per its fixtures.
- **Acceptance:**
  - [ ] Blocking versus warning severity matches the pinned loop inputs.
- **Baseline:** [x] Implemented: `packages/core/tests/habits.test.ts` shipped.
- **Dependencies:** DISC-338.
- **Notes:** Cue and response are the irreducible halves of a habit loop; craving and reward can be coached later, so they warn instead of block.

### DISC-653 HTML scan contract

- **What it does:** tests/html-scan.test.ts (328 lines) pins the streaming HTML scanner: element and tag iteration, comment and element replacement, size limits, scan stats, and golden parity with the regex-based ingest implementation it replaced.
- **Repo placement:** `packages/core/tests/html-scan.test.ts` over `src/html-scan` and `src/ingest` (`extractArticleFromHtml`, `extractEpubBytes`, `extractYoutubeCaptionTrackFromHtml`, `htmlFragmentToMarkdown`, `parseYoutubeCaptionPayload`).
- **Rules:**
  - `allElements` and `allOpeningTags` iterate without loading whole DOMs; `firstElement`, `replaceComments`, `replaceElements`, and `replaceTags` pin their transforms.
  - Size limits are hard: `assertHtmlWithinLimit` throws HtmlTooLargeError past MAX_ARTICLE_HTML_CHARS or MAX_CHAPTER_HTML_CHARS.
  - `withScanStats` reports scan statistics.
  - Golden fixtures were produced by the regex-based implementation the scanner replaced (recorded in the suite comment with its source revision), so a mismatch means behavior changed.
  - EPUB bytes extract through fflate zipSync fixtures.
- **Acceptance:**
  - [ ] Golden outputs match the recorded fixtures byte for byte.
  - [ ] Oversize input throws the typed error, never truncates silently.
- **Baseline:** [x] Implemented: `packages/core/tests/html-scan.test.ts` shipped.
- **Dependencies:** PLAT-1030, DISC-454.
- **Notes:** The golden-fixture technique pins a rewrite to its predecessor's behavior; the suite names the exact predecessor revision it froze.

### DISC-654 Hypercorrection engine contract

- **What it does:** tests/hypercorrection-engine.test.ts (269 lines) pins the Dynamic Metacognitive Calibration and Hypercorrection Engine: Goodman-Kruskal gamma resolution, Murphy-Brier decomposition, calibration profiles, sessions, and FSRS export.
- **Repo placement:** `packages/core/tests/hypercorrection-engine.test.ts` over `src/metacognition`.
- **Rules:**
  - `calculateGoodmanKruskalGamma` returns +1 when high confidence strictly predicts correctness (concordant trials fixture); discordant and tied structures pin their own values.
  - Trial records carry itemId, selectedOptionId, isCorrect, prospectiveJOL, retrospectiveConfidence, responseLatencyMs, epistemicSurpriseScore, and isHypercorrectionCandidate.
  - `calculateMurphyBrierDecomposition` splits calibration into its components; `evaluateMetacognitiveCalibrationProfile` composes the profile.
  - HypercorrectionSession orchestrates trials; `exportHypercorrectionToFSRSCards` schedules hypercorrection candidates (high-confidence errors) into review.
- **Acceptance:**
  - [ ] Gamma hits +1 on the concordant fixture.
  - [ ] Hypercorrection candidates export as FSRS cards.
- **Baseline:** [x] Implemented: `packages/core/tests/hypercorrection-engine.test.ts` shipped.
- **Dependencies:** DISC-330, DISC-621.
- **Notes:** Hypercorrection is the finding that high-confidence errors correct best; the engine finds them via surprise scores and schedules them deliberately.

### DISC-655 ICS parse contract

- **What it does:** tests/ics-parse.test.ts (336 lines) pins the RFC 5545 reader (S3-27): unfolding, quoted params, VALARM skipping, all-day versus timed stamps, TEXT unescaping, totality, and the CalDAV multistatus path.
- **Repo placement:** `packages/core/tests/ics-parse.test.ts` over `src/ics` (`parseCalendarFeed`, `extractVCalendarSegments`, `parseCalendarResponseBody`, `nextDay`, `toICS`).
- **Rules:**
  - `parseCalendarFeed` unfolds folded lines, handles quoted parameters, skips VALARM blocks, and distinguishes all-day (VALUE=DATE and compact forms) from timed (UTC Z and floating) stamps.
  - TEXT unescaping restores escaped characters.
  - Totality: junk never throws; malformed properties drop; only well-formed VEVENT and VTODO survive (zod at the boundary).
  - `extractVCalendarSegments` pulls VCALENDAR spans out of WebDAV multistatus XML, including XML-escaped bodies, for the CalDAV path.
  - `parseCalendarResponseBody` routes both feed shapes through one entry point; the writer half (`toICS`) is covered by planner tests.
- **Acceptance:**
  - [ ] Malformed input degrades to dropped properties, never exceptions.
  - [ ] Multistatus XML yields its VCALENDAR segments.
- **Baseline:** [x] Implemented: `packages/core/tests/ics-parse.test.ts` shipped.
- **Dependencies:** DISC-454, PLAT-1149.
- **Notes:** Calendar feeds are third-party untrusted input; totality (never throw) is the load-bearing guarantee the import handler relies on.

### DISC-656 Ideas domain contract

- **What it does:** tests/ideas.test.ts (178 lines) pins the ideas domain: SCAMPER lenses, idea evolution, manual hybrids, brainwriting merges, similarity, incubator scoring, resurfacing, and project promotion, with fast-check property tests.
- **Repo placement:** `packages/core/tests/ideas.test.ts` over `src/ideas`.
- **Rules:**
  - `scamperLenses` ships exactly 7 lenses with distinct keys and prompts over 10 characters; `scamperPrompt` accepts lens objects or indices and embeds the topic and lens name.
  - `evolveIdeas`, `manualHybrid`, and `brainwritingMerge` pin their combination fixtures.
  - `normalizedSimilarity` is pinned by fast-check property tests over generated inputs.
  - `incubatorScore` scores ideas for incubation; `ideasToResurface` selects what comes back; `promoteToProject` converts an idea into a project.
- **Acceptance:**
  - [ ] The 7-lens catalog and prompt embedding hold.
  - [ ] Similarity properties hold under fast-check generation.
- **Baseline:** [x] Implemented: `packages/core/tests/ideas.test.ts` shipped.
- **Dependencies:** DISC-338.
- **Notes:** Property-based testing (fast-check) covers the similarity function's edge space better than handpicked fixtures; the pins are properties, not examples.
