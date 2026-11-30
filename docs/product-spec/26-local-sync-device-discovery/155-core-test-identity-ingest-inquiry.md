# Core test contracts: identity crypto, implementation intentions, information gap, ingest, inquiry

Grounded in `packages/core/tests/{identity-crypto,implementation-intentions,information-gap-engine,ingest,inquiry-engine}.test.ts` (read this session).

### DISC-657 Identity crypto contract

- **What it does:** tests/identity-crypto.test.ts (35 lines) pins device identity crypto: ECDSA P-256 key pairs over WebCrypto, challenge construction, signing, and verification.
- **Repo placement:** `packages/core/tests/identity-crypto.test.ts` over `src/identity-crypto`.
- **Rules:**
  - `generateIdentityKeyPair` produces a P-256 pair; `identityChallenge` builds the challenge from user id and timestamp.
  - `signIdentityPayload` signs with the private key (signature longer than 40 chars) and `verifyIdentityPayload` resolves true for the matching pair.
  - A signature over a tampered payload verifies false.
- **Acceptance:**
  - [ ] Sign and verify round-trip for the matching key.
  - [ ] Tampered payloads never verify.
- **Baseline:** [x] Implemented: `packages/core/tests/identity-crypto.test.ts` shipped.
- **Dependencies:** DISC-454, DISC-460.
- **Cross-references:** Test-side pair of PLAT-1633 (canonical implementation entry).
- **Notes:** This is the device-identity half of sync trust; verification failure is silent false, never an exception a caller could misread.

### DISC-658 Implementation intentions engine contract

- **What it does:** tests/implementation-intentions.test.ts (226 lines) pins the Implementation Intentions and Habit Formation engine: plan quality rubric, Lally automaticity projection, template instantiation, the obstacle library, and the FSRS-6 bridge.
- **Repo placement:** `packages/core/tests/implementation-intentions.test.ts` over the engine (`evaluatePlanQuality`, `instantiateTemplate`, `projectAutomaticity`, `generateIIFSRSCards`, CANONICAL_PLAN_TEMPLATES, OBSTACLE_LIBRARY).
- **Rules:**
  - Research constants pin: LALLY_MEDIAN_DAYS and LALLY_RANGE_DAYS for automaticity, II_META_EFFECT_SIZE for the meta-analytic effect, AUTOMATICITY_CURVE_DEFAULTS for the projection curve.
  - `IfThenPlanSchema` validates plans; `evaluatePlanQuality` rubric-scores them.
  - Canonical templates cover their domains (`listTemplateDomains`), retrieve by id, and instantiate with slot values via `instantiateTemplate`.
  - OBSTACLE_LIBRARY supplies coping plans; `projectAutomaticity` projects the habit curve; `generateIIFSRSCards` bridges plans into review.
- **Acceptance:**
  - [ ] Templates instantiate with their pinned slots.
  - [ ] Automaticity projection follows the Lally constants.
- **Baseline:** [x] Implemented: `packages/core/tests/implementation-intentions.test.ts` shipped.
- **Dependencies:** DISC-652, DISC-330.
- **Cross-references:** Test-side pair of DISC-945 (canonical engine entry); PLAT-1831 is a duplicate engine entry.
- **Notes:** If-then plans are the strongest evidence-backed habit intervention in the app; the rubric keeps vague plans from passing as intentions.

### DISC-659 Information gap engine contract

- **What it does:** tests/information-gap-engine.test.ts (181 lines) pins the Epistemic Curiosity and Information Gap Engine: Loewenstein tension curves, deprivation gradients, priming scores, memory facilitation, drive evaluation, and sessions.
- **Repo placement:** `packages/core/tests/information-gap-engine.test.ts` over `src/curiosity/information-gap-engine`.
- **Rules:**
  - `calculateLoewensteinEpistemicTension` follows the inverted-U in knowledge and collative weight.
  - `calculateEpistemicDeprivationGradient` and `calculateIncidentalPrimingScore` pin their fixtures; `calculateMemoryFacilitationMultiplier` pins the curiosity memory bonus.
  - `evaluateEpistemicDriveStatus` composes the drive evaluation; CALIBRATED_CURIOSITY_MYSTERIES supply canonical mysteries; InformationGapSession orchestrates.
  - The suite grounds itself in Loewenstein 1994, Berlyne 1960, and Kang et al. 2009 (recorded in its header).
- **Acceptance:**
  - [ ] The tension curve peaks mid-knowledge on pinned inputs.
- **Baseline:** [x] Implemented: `packages/core/tests/information-gap-engine.test.ts` shipped.
- **Dependencies:** DISC-338.
- **Notes:** Curiosity is modeled as deprivation, not interest; the inverted-U keeps the engine from recommending mysteries that are too easy or too far away.

### DISC-660 Ingest contract

- **What it does:** tests/ingest.test.ts (120 lines) pins multi-format reading ingestion and SQ3R helpers: EPUB unpacking in spine order, article extraction, YouTube caption and id parsing, and survey heading extraction.
- **Repo placement:** `packages/core/tests/ingest.test.ts` over `src/ingest` (`extractEpubBytes`, `extractArticleFromHtml`, `extractSurveyHeadings`, `extractYoutubeCaptionTrackFromHtml`, `extractYoutubeVideoId`, `parseYoutubeCaptionPayload`).
- **Rules:**
  - `extractEpubBytes` unpacks an EPUB archive in spine order into clean Markdown chapters (fixture built with fflate zipSync including mimetype, container.xml, and content.opf).
  - `extractArticleFromHtml` and `extractSurveyHeadings` pin article and SQ3R survey extraction.
  - `extractYoutubeVideoId` and `extractYoutubeCaptionTrackFromHtml` pin id and track extraction; `parseYoutubeCaptionPayload` parses caption payloads.
- **Acceptance:**
  - [ ] EPUB chapters arrive in spine order as Markdown.
- **Baseline:** [x] Implemented: `packages/core/tests/ingest.test.ts` shipped.
- **Dependencies:** DISC-653, PLAT-1030.
- **Notes:** The html-scan suite (DISC-653) pins the scanner mechanics; this suite pins the extraction products built on it.

### DISC-661 Inquiry engine contract

- **What it does:** tests/inquiry-engine.test.ts (265 lines) pins the Dual-Space Scientific Discovery and Inquiry Engine (Klahr and Dunbar SDDS, VOTAT): canonical lab validation, trial execution, metrics, mastery bands, anomalous-data reactions, and FSRS cards.
- **Repo placement:** `packages/core/tests/inquiry-engine.test.ts` over `src/inquiry/inquiry-engine`.
- **Rules:**
  - All 5 canonical inquiry labs validate against InquiryLabSchema and retrieve by id.
  - `runInquiryTrial` executes experiments against a lab's model; `calculateInquiryMetrics` scores hypothesis and experiment quality.
  - InquiryMasteryBandEnum bands pin; AnomalousDataReactionEnum pins the reactions to surprising results.
  - `generateInquiryFSRSCards` bridges lab outcomes into review.
- **Acceptance:**
  - [ ] All 5 labs pass schema validation.
  - [ ] A trial's metrics land in the pinned band for its fixture.
- **Baseline:** [x] Implemented: `packages/core/tests/inquiry-engine.test.ts` shipped.
- **Dependencies:** DISC-330, DISC-338.
- **Cross-references:** Test-side pair of PLAT-1637 (canonical implementation entry).
- **Notes:** VOTAT (vary one thing at a time) is the experiment-design skill the metrics reward; confounded designs score worse by construction.
