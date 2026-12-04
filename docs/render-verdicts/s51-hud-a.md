# S51 HUD sweep, first half (a)

Base: origin/feat/section-4-design 6e5cc1db4. Slice: first 24 of 47 `*HUD.tsx` under apps/web/src, sorted alphabetically (AdaptiveExam .. GenerationMatrix; ceil(47/2)).
Method: esbuild render-preview harnesses (hud-entry, hud-a-entry), default and populated fixture, 360 and 1280, light and dark, en and ar. Contact sheets viewed before and after fixes. No page errors, no horizontal overflow.

## Verdicts

| File                    | Verdict                                                                                                                           |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| AdaptiveExam            | clean                                                                                                                             |
| AnalogicalTransfer      | fixed: forecast row wraps, "spontaneous" no longer overflows at 360                                                               |
| AnchoredInstruction     | fixed: engine copy "1 matches expected 1" became "Optimal calculation: you got X, expected Y." (packages/core anchored-engine.ts) |
| Argumentation           | fixed: TAP chips clipped at 360, now 2-col grid, L5 spans 2                                                                       |
| CardiacCoherence        | fixed: "Coherence" ring label tightened (text-9, normal tracking)                                                                 |
| CognitiveApprenticeship | clean (persona pill wraps, acceptable)                                                                                            |
| CognitiveFlexibility    | clean                                                                                                                             |
| CognitiveLoadFlow       | clean                                                                                                                             |
| CollaborativeScripts    | clean (hidden when evaluation is null; empty and full fixtures checked)                                                           |
| ComplexProblemSolving   | clean                                                                                                                             |
| ConceptInspector        | fixed: bottleneck reason was amber-on-light, illegible; now status-warning-text. Meta row bullets hidden on mobile, wider gap     |
| ConceptSchema           | fixed: active concept label nowrap                                                                                                |
| ContrastingCases        | clean                                                                                                                             |
| Counterfactual          | clean                                                                                                                             |
| DeliberatePractice      | clean                                                                                                                             |
| DesirableDifficulty     | fixed: tiers truncated at 360, now 2-col, accessibility row wraps                                                                 |
| DualCoding              | clean                                                                                                                             |
| DualProcess             | clean                                                                                                                             |
| DynamicAssessment       | clean                                                                                                                             |
| ElementInteractivity    | fixed: quadrant labels overlapped; shortened to Optimal/Overload, header wraps                                                    |
| EpistemicNetwork        | clean                                                                                                                             |
| FadedScaffolding        | fixed: "Step N of M" pill nowrap                                                                                                  |
| FeedbackStudio          | clean                                                                                                                             |
| GenerationMatrix        | fixed: ar bidi on the +N% Gain / Retention badges (bdi ltr). Aura peek above cards is the intended card-aura design, unchanged    |

## Gaps (honest)

- Arabic: layout mirrors RTL correctly, but only ContrastingCases and DualCoding use a translator. All other HUD strings are hard-coded English, so no keys exist; no i18n added.
- Remaining ar bidi: English sentences in RTL containers (GenerationMatrix prompt, trailing periods/colons) land at the wrong end until the text is keyed and translated. Not fixed.
- Keying HUD chrome into an s51-hud-a lane pair is NOT done (follow-up from main); see report.
- Not all ar sheets were inspected one by one; en sheets were.
- apps/web typecheck (tsc / bun check) ran out of memory on the 2 GB box; not verified. Touched vitest files pass (cardiac-coherence-hud, interactivity-studio, desirable-difficulty, core anchored-engine, element-interactivity-engine). prettier clean. copy-literal/i18n gates not run.
