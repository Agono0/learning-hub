# 24.1b Exam system profiles: question mix and assembly (detailed entries)

**Status:** reachable - `apps/web/app/exam-sim/page.tsx` exists and the import graph reaches it; `apps/web/tests/speech-text.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues `01-exam-system-profiles.md`. Research: `../research/diacritics-keyboard-inventory-09.md` for answer-matching policy; `../research/cldr-arabic-numbers-dates-bidi-04.md` for numerals.

### ARE-010 Question mix per section

- **Parent / sub-features:** ARE-002. Children: ARE-011 Bloom level spread.
- **What it does:** a section declares which question types it draws (multiple choice, true or false, typed answer, matching, ordering, fill the blank) and in what proportion, so the assembled paper matches the profile instead of whatever cards happen to exist.
- **Rules and edge cases:**
  1. Each section lists allowed types with a weight per type; weights are relative and need not sum to 1.
  2. A type with weight zero is excluded even when cards of that type exist.
  3. When a type cannot fill its share (not enough cards), the shortfall redistributes to the remaining types proportionally, and the assembly report names the deficit (ARE-021).
  4. Cards are sampled without replacement inside a section; the same card never appears twice in one exam.
  5. A section may pin specific cards; pinned cards are always included first and count toward their type share.
- **Data:** Section config gains questionMix: [{type, weight}] and pinnedCardIds: number[].
- **API and events:** Assembly request reads the mix; assembly response reports per-type counts actually used.
- **UI:** Section editor: type chips with weight steppers; a live preview shows the expected mix for the current card pool.
- **Repo placement:** Mix resolution in `packages/core/src/exam-sim/assemble.ts` (new); editor in the profiles page.
- **Dependencies:** ARE-002, ARE-021.
- **Acceptance:**
  - [ ] A mix of 70 percent choice and 30 percent typed on a 20-question section assembles 14 and 6.
  - [ ] Shortfall redistribution is proportional and reported.
  - [ ] No card repeats inside one assembled exam.
- **Test plan:** Unit with seeded card pools, including a pool too small for one type; handler test on assembly response counts.
- **Sources:** Our design; card types match the existing `ExamQuestion.type` field (verified).
- **Baseline:** [x] built. `packages/core/src/exam-sim/assemble.ts:75` `assembleSection` draws from the pool by mix entry (`MixEntry` at `:11`, `SectionSpec` at `:17`).
- **Arabic and RTL:** Type names are catalog strings with Arabic translations (I18N-001).

### ARE-011 Bloom level spread

- **Parent / sub-features:** ARE-010.
- **What it does:** a section can require a spread across cognitive levels (remember, understand, apply) so a practice exam is not all recall.
- **Rules and edge cases:**
  1. Levels are the three values already in `ExamQuestion.bloomLevel`: remember, understand, apply.
  2. The section sets a target fraction per level; missing levels in the card pool redistribute like type shortfalls (ARE-010).
  3. Results already break down per level (`bloomBreakdown`); the profile target is shown beside the actual spread on the results screen.
  4. A section with no level requirement accepts any spread.
- **Data:** Section config gains bloomTarget: {remember, understand, apply} fractions summing to 1, or null.
- **API and events:** Assembly response carries per-level counts; results payload already carries `bloomBreakdown` (verified).
- **UI:** Section editor: three sliders with a sum indicator; results screen shows target versus actual.
- **Repo placement:** Assembly module above; results UI in `apps/web/app/exam-sim/page.tsx` (existing).
- **Dependencies:** ARE-010.
- **Acceptance:**
  - [ ] A section requiring half apply-level questions assembles that share when the pool allows.
  - [ ] Results screen shows target and actual side by side.
- **Test plan:** Unit with pools skewed to one level; UI snapshot.
- **Sources:** Repo code (verified `bloomLevel` and `bloomBreakdown`).
- **Baseline:** [~] levels exist on questions and in results, and nothing targets them: `packages/core/src/exam-sim/assemble.ts:75` `assembleSection` draws by mix entry only, with no level field in `MixEntry` at `:11`.
- **Arabic and RTL:** Level names are catalog strings; no direction-specific behavior.

### ARE-012 Assembly seed and reproducibility

- **Parent / sub-features:** ARE-001.
- **What it does:** every assembly records the random seed it used, so a teacher can hand the same paper to a whole class, and a user can re-run the identical exam later.
- **Rules and edge cases:**
  1. The assembly request accepts an optional seed; when absent, the server generates one and returns it.
  2. Same profile version plus same seed plus unchanged card pool yields the same paper.
  3. The seed is stored on the attempt and shown on the results screen for reference.
  4. A re-run with a stored seed whose card pool changed assembles the closest paper and lists the substitutions.
  5. Sharing a seed never shares answers; the paper carries no correct answers until submit.
- **Data:** Attempt row gains assemblySeed (text). Same migration 040.
- **API and events:** Assembly request `seed` parameter; response `seed` field.
- **UI:** Results screen shows the seed; profiles page has a 're-run this paper' action on attempts.
- **Repo placement:** Assembly module above.
- **Dependencies:** ARE-006.
- **Acceptance:**
  - [ ] Two assemblies with the same seed return identical question lists.
  - [ ] A re-run after a card deletion lists the substitution.
- **Test plan:** Unit determinism test; handler; manual re-run.
- **Sources:** Our design.
- **Baseline:** [x] built. `packages/core/src/exam-sim/assemble.ts:36` `examSeededRandom` seeds the draw, so the same seed gives the same paper.
- **Arabic and RTL:** No direction-specific behavior.

### ARE-013 Question drawing respects study state

- **Parent / sub-features:** ARE-010.
- **What it does:** a profile can prefer cards the learner is weak on, cards due for review, or a neutral draw, so the same exam format can serve a final rehearsal or a diagnostic.
- **Rules and edge cases:**
  1. Draw policy per section: neutral, weakest_first (lowest predicted recall), due_first (due date order), or unseen_included (mix in new cards).
  2. weakest_first uses the same recall model as exam-prep (`packages/core/src/exam-prep/model.ts`, verified) and never writes review state.
  3. due_first treats overdue cards as due first; ties break by card id for determinism with the seed (ARE-012).
  4. unseen_included caps new cards at a profile fraction (default 0.2, `proposal`) so a diagnostic stays answerable.
- **Data:** Section config gains drawPolicy enum and newCardFraction.
- **API and events:** Assembly resolves the policy; response reports the policy applied per section.
- **UI:** Section editor: draw policy select with a one-line explanation each.
- **Repo placement:** Assembly module; recall reads through `packages/core/src/readiness/model.ts` (existing, verify exports).
- **Dependencies:** ARE-010, ARE-012.
- **Acceptance:**
  - [ ] weakest_first orders the candidate pool by predicted recall ascending before sampling.
  - [ ] New cards never exceed the configured fraction.
  - [ ] No review state changes after assembly (read-only).
- **Test plan:** Unit per policy with a stub recall model; handler; manual.
- **Sources:** Repo code (verified exam-prep model).
- **Baseline:** [ ] not built. `packages/core/src/exam-sim/assemble.ts:75` `assembleSection` has no study-state input, and the readiness module it would read from is `packages/core/src/readiness/` (`model.ts`, `gap.ts`, `forecast.ts`), which assembly never imports.
- **Arabic and RTL:** Policy names are catalog strings.

### ARE-014 Oral and dictation question types

- **Parent / sub-features:** ARE-010. Children: ARE-062 dictation grading.
- **What it does:** two Arabic-first question types join the mix: dictation (the app reads a word or sentence, the learner types it, diacritics policy applies) and oral reading (the learner records themselves reading a text, self-scored against a rubric or teacher-scored).
- **Rules and edge cases:**
  1. Dictation playback uses on-device text to speech; no paid voice service is a dependency (lane rule 8).
  2. Dictation answers grade under the deck's diacritics policy (ARE-041): on spelling and vocalization tasks, diacritic errors are errors.
  3. Oral reading records audio locally; the file stays on the device unless the user shares it (privacy default).
  4. Oral self-scoring shows the rubric rows and stores one score per row; teacher scoring is a workspace share of the attempt (ARE-008).
  5. Playback speed for dictation is adjustable between 0.5x and 1.5x and replays are unlimited unless the profile caps them.
- **Data:** Question type values `dictation` and `oral_reading`; attempt answers gain an audioRef or typed text per type.
- **API and events:** Attempt answer payload carries the audio reference, never the audio bytes; bytes move through the file route (new, `unknown`).
- **UI:** Dictation: play button, speed control, answer field. Oral: record, playback, rubric rows. States: mic denied (instructions to grant), unsupported browser (fallback to self-paced reading).
- **Repo placement:** Types in `packages/core/src/exam-sim/types.ts` (new); UI in exam-sim page; TTS via `apps/web/src/lib/speech-text.ts` (existing, verify API).
- **Dependencies:** ARE-010, ARE-041, ARE-062.
- **Acceptance:**
  - [ ] A dictation question grades a missing shadda as wrong on a vocalization deck and ignores it on a meaning deck.
  - [ ] Mic denial shows the grant instructions, not a dead button.
  - [ ] Audio never leaves the device without a share action (code review check).
- **Test plan:** Unit grading policy; UI states for mic denied; manual audio round trip.
- **Sources:** `../research/diacritics-keyboard-inventory-09.md` (diacritics policy rule, design-only); speech-text helper location verified.
- **Baseline:** [~] half built. The question type exists in the union at `packages/core/src/exam-sim/grading.ts:26` (`'dictation'`), and the oral reading rubric is written on `a16/spec-24-grading-gaps` (`packages/core/src/exam-sim/oral-reading.ts`), not on main. Not built: dictation grading (there is no grade function for it, and `'dictation'` has no key shape), and the TTS surface, though `apps/web/src/lib/speech-text.ts` exists for other surfaces.
- **Arabic and RTL:** Core of the entry: Arabic dictation and reading are the primary use; rubric rows are bilingual.

### ARE-015 Passage-based question groups

- **Parent / sub-features:** ARE-010.
- **What it does:** a section can present a reading passage (Arabic or bilingual) followed by several questions bound to it, the standard shape of language exams.
- **Rules and edge cases:**
  1. A passage is a content block with its own direction (RTL Arabic, LTR English) independent of the UI direction.
  2. Questions under a passage stay together and in order even when the section randomizes question order.
  3. The passage stays visible beside its questions on wide screens and collapses to a pinned header on narrow screens.
  4. A passage may be shared by several sections; each section sees only its own questions.
  5. Passage text is user content: it is never auto-translated and never normalized in storage (ARB-001 matching rules apply to search only).
- **Data:** New table `exam_passages` (id, profileId, title, body, direction) and a passageId on section question groups. Same migration 040.
- **API and events:** Passages CRUD under the exam-profiles handlers.
- **UI:** Editor: passage panel with per-passage direction override. Exam: two-pane layout with the collapse rule above.
- **Repo placement:** Passage store in `packages/db/src/repos/exam-passages.ts` (new); exam UI in exam-sim page.
- **Dependencies:** ARE-010, LAN-003.
- **Acceptance:**
  - [ ] Randomized question order never separates a question from its passage.
  - [ ] An Arabic passage in an English UI renders RTL and right-aligned.
- **Test plan:** Unit ordering; UI direction snapshot; manual narrow-screen check.
- **Sources:** Our design; bidi behavior per `../research/cldr-arabic-numbers-dates-bidi-04.md` (W3C base direction rules).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Passage direction is per content, per the base-direction rule.

### ARE-016 Formula and numeric answer questions

- **Parent / sub-features:** ARE-010.
- **What it does:** numeric questions accept a number with tolerance and unit, which regional science exams need, without forcing exact string matches.
- **Rules and edge cases:**
  1. The answer spec is a value, an absolute or percent tolerance, and an optional unit string shown to the learner.
  2. Learner input parses both Western and Arabic-Indic digits and both decimal separators (ARB-001 digit folding).
  3. Out-of-tolerance answers grade wrong; the review shows the accepted range.
  4. Unit mismatches grade wrong only when the profile marks the unit as graded; otherwise the unit is display-only.
- **Data:** Answer spec on the card or question: {value, tolerance, toleranceKind, unit, unitGraded}.
- **API and events:** Grading route evaluates numerics server-side.
- **UI:** Numeric input with the unit label; review shows the range.
- **Repo placement:** Grading in `packages/core/src/exam-sim/scoring.ts` (new).
- **Dependencies:** ARE-004, ARB-001.
- **Acceptance:**
  - [ ] An answer typed with Arabic-Indic digits parses and grades equal to the Western form.
  - [ ] Tolerance bounds are inclusive and tested at both edges.
- **Test plan:** Unit table of 15 numeric inputs; handler.
- **Sources:** Digit folding per `../research/cldr-arabic-numbers-dates-bidi-04.md` (numbering systems).
- **Baseline:** [x] built. `packages/core/src/exam-sim/grading.ts:336` `gradeNumeric` compares a parsed number inside the key's tolerance (`:66`), and `:116` `parseExamNumber` reads a number with a unit, Arabic-Indic digits included. The earlier baseline said this was not built; it predates the function.
- **Arabic and RTL:** Digit input accepts both numeral families per CLDR numbering data.

### ARE-017 Profile health check

- **Parent / sub-features:** ARE-001.
- **What it does:** a profile editor action that simulates assemblies and reports whether the profile can actually produce exams from the current card pool: per-section fill rates, type coverage and level spread.
- **Rules and edge cases:**
  1. The check runs N dry assemblies (default 10, `proposal`) with different seeds and reports the worst section fill rate.
  2. A section that fills under 90 percent is flagged with the missing types or levels named.
  3. The check never writes attempts and never changes study state.
  4. Results suggest fixes in one line each ('add 12 more apply-level cards to deck X').
- **Data:** No persistence; the check is computed on demand.
- **API and events:** POST under exam-profiles handlers: health-check, returns the report JSON.
- **UI:** Editor toolbar 'check' button; report panel with per-section rows and fix hints.
- **Repo placement:** Assembly module reuses ARE-010..013 with a dry-run flag.
- **Dependencies:** ARE-010, ARE-011, ARE-013.
- **Acceptance:**
  - [ ] A profile with an empty section reports that section by name.
  - [ ] Dry runs create no rows in any attempt table (query check).
- **Test plan:** Unit with a small pool; handler; manual.
- **Sources:** Our design.
- **Baseline:** [~] built and unwired. `packages/core/src/exam-sim/health.ts:28` `profileHealth` simulates assemblies and reports per-section fill, type coverage and level spread, with `HEALTH_FILL_THRESHOLD` at `:25` and `HEALTH_DEFAULT_RUNS` at `:26`. Only `packages/core/tests/exam-sim-health.test.ts` calls it: nothing under `apps/` does, so the profile editor action does not exist. The page that should call it is `apps/web/app/exam-sim/profiles`.
- **Arabic and RTL:** Report strings are catalog entries.

### ARE-018 Profile duplication and templates from attempts

- **Parent / sub-features:** ARE-001.
- **What it does:** one click duplicates a profile, and one click on a past attempt creates a new profile preset from how that attempt was assembled, so teachers iterate from real runs.
- **Rules and edge cases:**
  1. Duplicate copies the current version into a new profile named 'copy of X' (bilingual pattern).
  2. From-attempt creation reads the attempt snapshot (ARE-006), never the live profile.
  3. The new profile starts unshared, whatever the source sharing was.
- **Data:** No new fields.
- **API and events:** Duplicate and from-attempt routes under profile handlers.
- **UI:** Row actions on the profiles list and the attempt detail.
- **Repo placement:** Profile handlers.
- **Dependencies:** ARE-001, ARE-006.
- **Acceptance:**
  - [ ] A duplicate is independent: editing it leaves the source untouched.
  - [ ] From-attempt profiles reproduce the same assembly with the same seed.
- **Test plan:** Handler tests; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built. No duplication or attempt-derived preset function exists in `packages/core/src/exam-profiles/`; `presets.ts:26` holds the bundled regional presets only.
- **Arabic and RTL:** The 'copy of' pattern is a catalog string with Arabic plural-safe form (single noun, no plural needed).

### ARE-019 Exam profile deletion and archive rules

- **Parent / sub-features:** ARE-001.
- **What it does:** profiles with history cannot be hard-deleted; they archive, keeping attempts, stats and shares consistent.
- **Rules and edge cases:**
  1. Delete is offered only when no attempt, share or prep plan references the profile; otherwise the button is Archive.
  2. An archived profile is hidden from pickers but readable from any attempt that used it.
  3. Unarchive restores picker visibility.
  4. A hard delete of a never-used profile removes its versions too and is logged in history (HIS-001 family).
- **Data:** `archivedAt` on `exam_profiles` (ARE-001).
- **API and events:** Archive, unarchive, delete routes with the guards above.
- **UI:** Destructive actions behind a confirm that states the consequence in one sentence.
- **Repo placement:** Profile repos and handlers.
- **Dependencies:** ARE-001, HIS-001.
- **Acceptance:**
  - [ ] Delete attempt on a referenced profile returns 409 with the reference counts.
  - [ ] An archived profile still renders its attempts' results screens.
- **Test plan:** Handler tests for each guard; manual.
- **Sources:** Our design.
- **Baseline:** [~] partial. The archive field exists at `packages/core/src/exam-profiles/types.ts:109` (`archivedAt`) with an index at `packages/db/src/schema.ts:7341`, so the data model can hold an archived profile. Not built: the delete-versus-archive rule itself, since nothing refuses a hard delete of a profile with history.
- **Arabic and RTL:** Confirm strings are catalog entries.
