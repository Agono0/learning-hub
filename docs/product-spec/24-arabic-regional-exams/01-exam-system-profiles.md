# 24.1 Exam system profiles (detailed entries)

**Status:** reachable - `apps/web/app/exam-sim/page.tsx` exists and the import graph reaches it; `packages/db/tests/exam-profiles.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. An exam system profile is a named, versioned configuration that describes one regional exam format: its sections, timing, question mix, scoring and pass rule. Profiles make "regional exam" a data problem instead of a code fork. No real exam board data ships until it is sourced; every bundled profile below is a `proposal`.

### ARE-001 Exam system profile as data

- **Parent / sub-features:** ARE (Arabic-first and regional exams). Children: ARE-002 sections, ARE-003 timing, ARE-004 scoring, ARE-005 pass rule, ARE-006 profile versions.
- **What it does:** the user (or a bundled preset) defines an exam system once: name, region tag, language of the paper, sections, timing, question mix and scoring. The simulator, the prep planner and the countdowns all read the same profile, so a "practice exam" always matches the real format the user is preparing for.
- **Rules and edge cases:**
  1. A profile has a stable id, a human name in English and Arabic, and a free-form region tag (text, not an enum), so new regions never need a code change.
  2. A profile is invalid without at least one section, a positive total duration and a scoring rule; invalid profiles cannot be saved (validation, not a runtime crash).
  3. Region and dialect are chosen by the user on the profile. Nothing is inferred from device location, IP address or locale.
  4. Profiles are per-workspace data and sync like other content; a profile shared into a workspace is attributed to its author.
  5. Deleting a profile that exam attempts reference is blocked; the user archives it instead, and attempts keep their snapshot of the profile (ARE-006).
- **Data:** new table `exam_profiles` (id, nameEn, nameAr, regionTag, language, config JSON, createdBy, createdAt, archivedAt) and `exam_profile_versions` (profileId, version, config JSON, createdAt). New migration 040. JSON config holds sections, timing and scoring.
- **API and events:** handlers under `apps/web/src/server/handlers/exam-profiles/` (new): list, get, create, update, archive. Events: exam_profile.created, exam_profile.updated, exam_profile.archived.
- **UI:** `apps/web/app/exam-sim/profiles/page.tsx` (new): profile list, editor with section rows, validation errors inline. States: empty (offer a preset), loading, error, offline (read cached, edits queue).
- **Repo placement:** core validation `packages/core/src/exam-profiles/index.ts` (new), db repos `packages/db/src/repos/exam-profiles.ts` (new), web page and handlers above. Tests: `packages/core/tests/exam-profiles.test.ts` (new).
- **Dependencies:** 11-permissions-security for sharing scope; ARE-006 for versioning.
- **Acceptance:**
  - [ ] Saving an invalid profile returns the list of violations, not a generic error.
  - [ ] Archiving keeps past attempts readable with their version snapshot.
  - [ ] A profile carries explicit user-chosen region and dialect fields and no code path infers them.
- **Test plan:** unit validation table (10 invalid shapes); handler round trip; UI test for inline errors; manual: archive a profile with attempts.
- **Sources:** repo code (verified); profile-as-config is our design. No external exam board data cited.
- **Baseline:** [x] built. `packages/core/src/exam-profiles/types.ts:79` `ExamProfileConfig` with `ExamProfileDraft` at `:91`; validated by `packages/core/src/exam-profiles/validate.ts:209` `validateExamProfile`; stored in `packages/db/src/schema.ts:7319` (`exam_profiles`) with versions at `:7347`, migration `packages/db/src/migrations/199-exam-profiles.ts`. The earlier baseline said no profile concept existed; it predates the module.
- **Arabic and RTL:** profile names are bilingual fields, not translations of each other. The editor lays out RTL when the UI locale is Arabic (LAN-002).

### ARE-002 Profile sections with per-section rules

- **Parent / sub-features:** ARE-001. Children: ARE-003.
- **What it does:** each profile is an ordered list of sections. A section has a name, a question count or count range, a time limit (or "none, shares the total"), the decks or topics it draws from, and whether navigation back into the section is allowed after leaving it.
- **Rules and edge cases:**
  1. Section order is fixed at assembly time; the profile can mark the whole exam as "random section order", and then the assembly records the order it used.
  2. A section with a count range assembles a random count inside the range and records the chosen count.
  3. Section time limits sum to no more than the total duration; when every section is timed, their sum must equal the total (validation error otherwise).
  4. A section that disallows back-navigation locks its answers when the user leaves it; the simulator warns once before leaving.
  5. An empty section (zero matching cards at assembly) is an assembly error with the section named, not a skipped section (ARE-021).
- **Data:** section rows inside the profile config JSON: {id, nameEn, nameAr, count | countRange, minutes | null, sourceDecks | sourceTopics, lockOnLeave, order}.
- **API and events:** same handlers as ARE-001; validation runs server-side on save.
- **UI:** section editor rows with drag order, per-section timing toggle, lock toggle. Error state: the invalid row is highlighted with the rule that failed.
- **Repo placement:** validation in `packages/core/src/exam-profiles/sections.ts` (new); assembly reads it in the exam-sim assembly route (`unknown`: current assembly location, find the route behind `apps/web/app/exam-sim`).
- **Dependencies:** ARE-001; ARE-021 assembly errors.
- **Acceptance:**
  - [ ] Each of the five rules has a unit test.
  - [ ] The back-navigation lock matches the profile in a simulated run.
  - [ ] Validation messages name the failing section.
- **Test plan:** unit; handler; UI; manual run of a two-section exam with the second locked.
- **Sources:** our design; section locking mirrors common exam practice, `[unverified]` for any specific board.
- **Baseline:** [x] built. `packages/core/src/exam-profiles/sections.ts:20` `sectionSpecs`, `:35` `sectionOrder`, `:13` `resolveSectionCount` with the bounds check at `packages/core/src/exam-profiles/validate.ts:80` `sectionCountBounds`; section shape at `packages/core/src/exam-profiles/types.ts:24` `ExamSection`.
- **Arabic and RTL:** section names are bilingual; the section list is RTL in Arabic UI.

### ARE-003 Exam timing model

- **Parent / sub-features:** ARE-002. Children: ARE-024 timer behavior in the simulator.
- **What it does:** the profile declares how time works: one total clock, per-section clocks, or both. The same model drives assembly, the running exam and the results screen, so the advertised duration always matches the enforced one.
- **Rules and edge cases:**
  1. Total duration is required, in whole minutes, between 5 and 600 (`proposal` bounds).
  2. Per-section minutes are optional; a section without minutes draws from the shared clock.
  3. When both exist, the section clocks win for their sections and the total clock caps the whole run.
  4. Time is server-anchored: the client shows a countdown but the server records start and end instants, so a changed device clock cannot extend an exam.
  5. Pausing is a profile option (`allowPause`). Profiles that model a real sitting default it to off.
- **Data:** profile config timing block {totalMinutes, sectionMinutes per section, allowPause}.
- **API and events:** assembly response carries the timing block; the attempt route accepts start and end instants. Events: exam.started, exam.submitted, exam.expired.
- **UI:** countdown chip in the exam header, per-section countdown when section clocks exist, pause button only when allowed.
- **Repo placement:** core `packages/core/src/exam-sim/timing.ts` (new); UI in `apps/web/app/exam-sim/page.tsx` (existing, extend).
- **Dependencies:** ARE-024; NTF-005 for the "exam in under an hour" reminder class.
- **Acceptance:**
  - [ ] A run with a shifted device clock still ends on the server end instant.
  - [ ] Section clock and total clock combinations follow rules 2 and 3 in tests.
  - [ ] Pause hidden and refused server-side when `allowPause` is false.
- **Test plan:** unit with fake timers; handler test with skewed client clock; manual.
- **Sources:** our design. Server-anchored timing is standard practice, `[unverified]` against any specific vendor.
- **Baseline:** [x] built. `packages/core/src/exam-profiles/sections.ts:66` `timingPlan` returns the per-section clock and the total (`TimingPlan` at `:56`, `SectionClock` at `:48`); bounds at `packages/core/src/exam-profiles/validate.ts:59` and `:60`. Pause semantics are still not verified against a running sitting, which is what the earlier partial mark was about.
- **Arabic and RTL:** countdown digits follow the numeral setting (LAN-006); the chip is direction-neutral.

### ARE-004 Scoring rules per profile

- **Parent / sub-features:** ARE-001. Children: ARE-005, ARE-041 partial credit, ARE-042 negative marking.
- **What it does:** the profile declares how raw answers become a score: points per question or per section, whether wrong answers subtract, whether unanswered differs from wrong, and how section scores combine into the total.
- **Rules and edge cases:**
  1. Default scoring is one point per question, no penalty, total is the sum.
  2. Negative marking, when enabled, is a per-profile fraction (for example -0.25 per wrong answer) and never applies to unanswered questions.
  3. Per-section weights are fractions that sum to 1 (validation).
  4. The score shown during review is the score under the profile's rule, recomputed server-side; the client never grades.
  5. Rounding rule is explicit (half up to two decimals, `proposal`) and applied once, at the total, never per question.
- **Data:** profile config scoring block {pointsPerQuestion | perSection, negativeFraction | null, unanswered: "zero", weights | null}.
- **API and events:** grading route returns the score breakdown per section and the rule id used.
- **UI:** results screen shows the score and, under it, the rule in one plain sentence ("wrong answers subtract 0.25").
- **Repo placement:** `packages/core/src/exam-sim/scoring.ts` (new); grading route under `apps/web/src/server/handlers/exam-sim/` (new or extend, `unknown`).
- **Dependencies:** ARE-041, ARE-042.
- **Acceptance:**
  - [ ] A scoring unit test per rule, including an all-unanswered run scoring 0 with no negative applied.
  - [ ] The breakdown returned matches the stored profile version.
- **Test plan:** unit table of 12 answer patterns; handler test; manual.
- **Sources:** our design; negative marking exists in many real exams, no board-specific number adopted.
- **Baseline:** [x] built. `packages/core/src/exam-profiles/scoring.ts:46` `scoringRuleFor` turns a profile config into the scoring rule, and `:62` `scorePaper` scores with it; the rule shape is `packages/core/src/exam-sim/scoring.ts:7` `ScoringRule`.
- **Arabic and RTL:** the rule sentence is a catalog string with Arabic translation (I18N-001); fractions render per the numeral setting.

### ARE-005 Pass rule and result bands

- **Parent / sub-features:** ARE-004.
- **What it does:** the profile can declare a pass threshold and named bands (for example "distinction", "pass", "below") so results mean something beyond a raw fraction.
- **Rules and edge cases:**
  1. The threshold is a fraction of the total, between 0 and 1 exclusive.
  2. Bands are ordered, non-overlapping ranges; validation rejects gaps that leave a score unclassifiable.
  3. A profile without bands shows only the numeric score.
  4. `passed` is computed at grading time and stored on the attempt; changing the profile later does not rewrite history (ARE-006).
- **Data:** scoring block extension {passFraction, bands: [{nameEn, nameAr, from, to}]}; attempt row keeps the computed `passed` boolean (exists in `courseExamAttempts`).
- **API and events:** grading response includes band name.
- **UI:** results screen band chip; attempt history shows pass or fail per run.
- **Repo placement:** scoring module above; attempts repo `unknown` (find the repo that writes `courseExamAttempts`).
- **Dependencies:** ARE-004.
- **Acceptance:**
  - [ ] Band validation rejects overlapping and gapped ranges.
  - [ ] A stored attempt keeps its original pass value after the profile threshold changes.
- **Test plan:** unit; handler; manual profile edit between two runs.
- **Sources:** `courseExamAttempts` schema (verified); band design is ours.
- **Baseline:** [x] built. `packages/core/src/exam-profiles/scoring.ts:55` `classifyBand` maps a fraction onto the profile's bands; band shape at `packages/core/src/exam-profiles/types.ts:53` `ExamBand`.
- **Arabic and RTL:** band names are bilingual fields.

### ARE-006 Profile versions and attempt snapshots

- **Parent / sub-features:** ARE-001.
- **What it does:** every save of a profile creates a new immutable version. Each exam attempt stores the version id and a frozen copy of the config it ran under, so past results stay explainable after the profile changes.
- **Rules and edge cases:**
  1. Versions are append-only; edits never mutate an existing version.
  2. The attempt snapshot is taken at assembly time, not at submit time, so a mid-exam profile edit cannot change the running exam.
  3. Results screens render from the snapshot, not the live profile.
  4. Snapshot size is bounded (config JSON only, never question content); question references are card ids resolved at display time, with a "card deleted" placeholder.
- **Data:** `exam_profile_versions` table (ARE-001); attempt row gains `profileVersionId` and `profileSnapshot` JSON (same migration 040).
- **API and events:** assembly response carries version id.
- **UI:** results screen footer shows the profile name and version.
- **Repo placement:** repos `packages/db/src/repos/exam-profiles.ts` (new).
- **Dependencies:** ARE-001.
- **Acceptance:**
  - [ ] Two runs under two versions of one profile show different rules on their results screens.
  - [ ] Snapshot at assembly: an edit between assembly and submit does not change the grading rule.
- **Test plan:** unit; handler; manual.
- **Sources:** our design; append-only mirrors `courseExamAttempts` being append-only (verified).
- **Baseline:** [x] built. `packages/core/src/exam-profiles/versions.ts:51` `snapshotFor`, `:26` `configHash` and `:37` `configsEqual`; the table is `packages/db/src/schema.ts:7347` `exam_profile_versions`.
- **Arabic and RTL:** version footer is direction-neutral.

### ARE-007 Bundled regional presets

- **Parent / sub-features:** ARE-001.
- **What it does:** the app ships a small set of preset profiles for well-known regional exam shapes so a new user can start without building a profile. Presets are marked `proposal` until each is checked against an official source, and the UI says so.
- **Rules and edge cases:**
  1. Every preset carries a `verifiedAt` date and a source URL field, empty until verified; an unverified preset shows a "format not verified" note.
  2. A preset is copied into the workspace on first use; later preset updates never overwrite the user's copy.
  3. No preset may embed real exam content (questions); only structure (sections, timing, scoring).
  4. Presets never phone home; they ship as a JSON file in the repo.
  5. Candidate set at launch (`proposal`): a general secondary-school leaving exam shape, a university aptitude test shape, a language placement test shape. Names stay generic until verified.
- **Data:** `packages/core/src/exam-profiles/presets.json` (new); copied into `exam_profiles` on use.
- **API and events:** none new; the list handler merges presets not yet copied.
- **UI:** empty state of the profiles page offers presets with the verification note.
- **Repo placement:** presets JSON and loader in core; profiles page above.
- **Dependencies:** ARE-001.
- **Acceptance:**
  - [ ] A preset with an empty source URL displays the unverified note.
  - [ ] Copying a preset twice creates one workspace profile (idempotent on preset id).
- **Test plan:** unit for the copy loader; UI snapshot; manual.
- **Sources:** our design. No exam board data fetched; Nagwa and similar platforms are not collected (terms).
- **Baseline:** [x] built. `packages/core/src/exam-profiles/presets.ts:26` `EXAM_PROFILE_PRESETS` with `:205` `findPreset`; the disclaimer key is at `:15`.
- **Arabic and RTL:** preset names ship in both languages in the JSON.

### ARE-008 Profile sharing inside a workspace

- **Parent / sub-features:** ARE-001.
- **What it does:** a teacher or group lead can share a profile into a workspace so every member practices against the same format.
- **Rules and edge cases:**
  1. Sharing copies the current version; recipients get updates only when the owner shares again (no live link that silently changes their exams).
  2. Recipients can duplicate a shared profile to edit it; the duplicate names its origin.
  3. Revoking a share does not delete attempts already made under it.
  4. Share permission follows the workspace roles in 11-permissions-security; a read-only member cannot share onward.
- **Data:** share rows on the existing share-channel mechanism (`unknown`: verify the share-channel tables before writing; reuse if they fit).
- **API and events:** share and revoke routes under the profile handlers. Events: exam_profile.shared, exam_profile.share_revoked.
- **UI:** share button on the profile, shared-with list, "updated by owner, share again?" indicator on the owner's side.
- **Repo placement:** profile handlers; share integration `packages/core/src/share-channels/` (existing, verify fit).
- **Dependencies:** ARE-001, PRM-012.
- **Acceptance:**
  - [ ] A recipient sees the shared profile and cannot edit it.
  - [ ] Revocation keeps recipient attempts readable.
- **Test plan:** handler tests for share, duplicate, revoke; manual two-account script.
- **Sources:** our design; sharing model per 11-permissions-security spec ids.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** share dialog strings are catalog entries (I18N-001).

### ARE-009 Profile import and export

- **Parent / sub-features:** ARE-001.
- **What it does:** profiles export to a documented JSON file and import back, so teachers can move a format between workspaces or publish it.
- **Rules and edge cases:**
  1. The export carries a `format` field (`lh-exam-profile`), a `formatVersion`, the profile config and bilingual names; it never carries attempt data.
  2. Import validates against the same rules as the editor; a bad file lists violations and imports nothing.
  3. A file with a newer `formatVersion` is refused with a clear message.
  4. Import of a profile whose preset id matches a bundled preset links it to that preset instead of duplicating.
- **Data:** the versioned JSON document; no new tables.
- **API and events:** export and import routes under the profile handlers.
- **UI:** export button downloads the file; import drag target with a validation report.
- **Repo placement:** `packages/core/src/exam-profiles/portable.ts` (new); handlers above.
- **Dependencies:** ARE-001.
- **Acceptance:**
  - [ ] Round trip: export then import yields an equal config.
  - [ ] A hand-corrupted file produces the violation list.
- **Test plan:** unit round trip with 5 fixtures; handler; manual.
- **Sources:** our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** the format documentation is English; name fields stay bilingual.
