**Area 3 of 8 — exam surfaces, the security-shaped work and the screens (part 2 of 2).** Ids here match the index in the issue body; the full text of each task is below, and this is where a PR body copies from.

### Part 2 of 2: exam surfaces, the security-shaped work, and the screens
### C. Exam surfaces

**What exists today, so nobody rebuilds it.** `/exam-sim` (hub, 985 lines),
`/exam-sim/profiles` (editor, `ExamProfilesStudio.tsx`, 869), `/exam-sim/sitting`
(`ExamSittingStudio.tsx`, 1012, with the a11y wiring from `#2042`), `/exam-sim/history`,
`/exam-sim/dates` (`ExamDatesStudio.tsx`, 750), `/exam-sim/packs` (`ExamPacksStudio.tsx`, 192),
`/exam-prep` (studio, wizard, plan actions), the review panel, the resume banner, and the API surface
under `apps/web/src/server/handlers/exam-*`. Workspace scoping is real and tested: migration
`608-exam-workspace-scope.ts`, `examWorkspace()` in `handlers/exam-profiles/_shared.ts`, and
`apps/web/tests/exam-workspace-scope-api.test.ts` prove a key pinned to one workspace cannot read or
write another's profile, sitting or pack. Do not re-do that.

**What is missing.** The spec folder has 99 files; from file 11 onward almost nothing is built.
Method, so anyone can repeat it: for each spec file, extract every `ARE-\d{3}` id and grep
`packages` and `apps` for it; an id in no source file means the rule is not cited by any
implementation. That is a lower bound (a rule can be built without citing its id), which is why each
task below starts by reading its spec file rather than by trusting a count.

| Spec file | Rules in file | Ids in no source file |
| --- | --- | --- |
| 11 exam statistics | 15 | 8 |
| 13 exam notifications | 21 | 14 |
| 14 grading disputes | 15 | 11 |
| 15 oral and practical exams | 24 | 15 |
| 16 question import | 11 | 8 |
| 17 exam exchange | 14 | 11 |
| 18 exam integrity | 19 | 11 |
| 21 teacher exam board | 21 | 16 |
| 22 exam templates | 20 | 14 |
| 23 practice modes | 24 | 18 |
| 24 session recovery | 15 | 10 |
| 25 portability | 15 | 13 |
| 26 class analytics | 21 | 17 |
| 27 peer practice | 15 | 11 |
| 38 results and certificates | 16 | 14 |

Also note: the spec headers say "repo checked at commit `37105ab`" and point at
`apps/web/src/app/[locale]/(app)/tools/exam-sim/page.tsx`, a path this tree does not have. Re-check
every anchor before building from a spec file; the app moved to `apps/web/app/exam-sim`.

#### C1. `/exam-sim/packs` does not compile, and 18 other files do not either

**Why it exists.** `apps/web/src/components/exam-profiles/ExamPacksStudio.tsx` imports the same
names twice: line 23 imports `Button, Callout, EmptyState, IconButton, PageHeader, Panel, Sheet,
Skeleton` from `@/ui`, and lines 25 to 33 import the same eight names plus `LoadFailure` from `@/ui`
again. TypeScript rejects this (`TS2300 Duplicate identifier`), and so does the ESM parser, so the
route cannot build. The duplicate block was added by `b52c36f3` ("report writes that fail instead of
letting them look saved", Dec 3 22:38) without removing the first. The same pattern is in 18 other
non-test files, 14 of them API routes that import `requirePrincipal` twice from `@/lib/auth`:
`handlers/tasks-time/route.ts`, `tasks-time/[id]`, `tasks-time/tick`, `tasks-time/stop`,
`tasks-worklog`, `tasks-planner`, `tasks-schedule`, `tasks-metrics`, `tasks-finish-day`,
`tasks-attachments/[id]`, `update/notes`, `embodied-learning`, plus `nearby/peers` (three names),
`lib/local-graph-layout.ts` (`layoutForceGraph`), `components/dashboard/{TodayHero,widgets}.tsx` and
`app/diagnostics/capacity/page.tsx` (`formatAppNumber`), and `components/SyncDiagnosticsPanel.tsx`
(`formatAppDateTime`). That many in one shape means the repo's typecheck is not gating merges right
now.

**What to change.** Delete the second import block in each file. For `ExamPacksStudio.tsx`, keep the
one that includes `LoadFailure`. Then find out why `tsc` did not stop these: check the `typecheck`
script in the root `package.json` and whether CI runs it on `main` (the memory of this repo is that CI
was parked and then re-enabled on main only). A one-line gate that runs `tsc --noEmit` on main would
have caught all 19.

**Done when.** `ExamPacksStudio.tsx` and the other 18 files parse, `tsc --noEmit` is clean, and the
typecheck gate runs on `main` so the next duplicate import fails a check instead of shipping.

**Verify.** `npx tsc --noEmit` (or the repo's own script) before and after; `/exam-sim/packs` renders
its three states (no packs, one downloaded pack, one stale pack) in a DOM test.

**Depends on.** Nothing. This is the cheapest task in the section and it unblocks the packs screen
for C9.

**Size.** One PR, mechanical.

#### C2. Exam statistics and analytics: 8 of 15 rules have no code

**Why it exists.** `docs/product-spec/24-arabic-regional-exams/11-exam-statistics.md` (block
ARE-142+) specifies the numbers a learner sees about their own exam performance, and its header names
the anchors it assumes: `packages/core/src/weakness.ts` (`weaknessRadar`, `detectConfusionPairs`,
`calculateTopicRetentionForecast`, `decomposeLeechCard`) and `packages/core/src/streaks.ts`. Those
anchors exist, but no exam surface reads them: `/exam-sim/history` shows a timeline and a heatmap from
`buildExamTimeline` and `buildExamHeatmap` (`handlers/exam-attempts/route.ts`), and there is no
statistics screen. A learner finishes ten sittings and can see when they happened, not what they are
weak at. Related files in the same family, all unbuilt: `26-class-analytics.md` (item analysis,
ARE-248+), `35-exam-analytics-depth.md` (ARE-307+), `50-exam-results-analytics-2.md` (ARE-410+),
`54-exam-history-trends.md` (ARE-432+), `79-exam-benchmark-comparison-depth.md` (ARE-582+).

**What to change.** Read `11-exam-statistics.md` in full first and list which of its rules the
existing weakness and streak modules already answer. Then build, in this order: (1) a
`packages/core/src/exam-profiles/statistics.ts` that turns stored attempts plus their reviews
(`buildAttemptReview`, `buildAttemptTimeUse`, `buildAttemptTrend` already exist in
`core/exam-profiles`) into the per-topic and per-question numbers the spec names, with no I/O; (2) a
`GET /api/exam-attempts/statistics?profileId=` route beside the existing history branch in
`handlers/exam-attempts/route.ts`; (3) a `/exam-sim/statistics` page that reads it, reached from the
hub. Reuse `weaknessRadar` rather than writing a second weakness model; if a number needs a source
that does not exist, say so on the screen (the spec's own style) instead of inventing it.

**Done when.** A learner with at least three closed sittings sees their per-topic accuracy, their
trend across sittings, and the questions they keep missing, each number traceable to stored rows; a
learner with no sittings sees a stated empty state.

**Verify.** Core tests with fixture attempts for each number (including a single-sitting case, where a
trend is undefined and must say so). A DOM test for the three states. Shot: the statistics page,
light and dark, English and Arabic.

**Depends on.** Nothing hard. C11 (profile duplication) is unrelated; C10 (results) shares the review
data shape, so agree the shape with whoever does C10.

**Size.** Two PRs: the core numbers, then the route and screen.

#### C3. Exam notifications and reminders: 14 of 21 rules have no code

**Why it exists.** `13-exam-notifications.md` (ARE-158+) specifies the reminders a learner gets around
an exam (the day before, the morning of, a missed sitting), built on the notification-center module
and the reminders module the spec verifies. `/exam-sim/dates` stores exam dates
(`ExamDatesStudio.tsx`, `exam-dates` handlers, migration in `608`'s neighbourhood) and the planner has
`ExamPaceLines` and `ExamWindowCard`, but nothing schedules or sends an exam reminder: grep for
`REMINDER_KINDS` and for exam ids in the notification code and nothing matches. `53-exam-notifications-depth.md`
(ARE-426+) adds depth on the same subject.

**What to change.** Read the spec's channel list before choosing a channel. Then: a
`packages/core/src/exam-dates/reminders.ts` that computes the reminder instants from an exam date and
the learner's reminder settings (pure, clock passed in), a repo function that reconciles pending
reminders the way `core/planner/reminder-reconcile.ts` already does for planner reminders (that module
is itself unread; if you reuse it, it stops being unread and the backlog line moves), and a surface:
the reminder settings belong on `/exam-sim/dates` next to the date, and a due reminder appears in the
notification center if one exists in this tree. There is no mail sender (see B2), so do not promise
mail.

**Done when.** Setting a reminder on an exam date creates the pending reminder rows the spec names;
moving the date moves them; a reminder whose exam was deleted is removed rather than fired; and the
screen shows what will fire and when.

**Verify.** Core tests with a fixed clock for each rule in the file (the spec lists them as numbered
rules, so one test per rule, named after the rule id). A repo test for the reconcile (add, move,
delete). A DOM test for the settings block.

**Depends on.** Nothing. If it sends anything, it depends on whatever channel exists; today that is
in-app only.

**Size.** Two PRs.

#### C4. Grading disputes, regrade and appeals: 11 of 15 rules have no code

**Why it exists.** `14-grading-disputes.md` (ARE-166+) specifies the question flag during an exam, the
review request after it, the regrade and the appeal. The review screen exists
(`ExamReviewPanel.tsx`, 237 lines) and the review payload already carries what the grader accepted
(`buildAttemptReview`), but nothing records a dispute: no table, no route, no screen. `74-exam-appeal-escalation-depth.md`
(ARE-552+), `85-exam-regrade-workflow-depth.md` (ARE-618+) and `60-exam-dispute-evidence-depth.md`
(ARE-468+) build on it, so the missing piece is the first one.

**What to change.** One migration for a `exam_disputes` table (attempt id, question id, learner,
state, reason, evidence refs, decided by, decided at), a core module
`packages/core/src/exam-profiles/dispute.ts` for the state machine the spec states (who may open, what
states exist, what a decision does to the score, what never changes: the original answer and the
original score), a route under `handlers/exam-attempts/` for open and decide, and a section in
`ExamReviewPanel` for the learner plus a decision queue for the grader. The score is stored on the
attempt; a regrade must write a new score row or an explicit `regradedFrom`, never edit the old one,
and the review must say which score it is showing.

**Done when.** A learner can flag a question during a sitting and open a dispute after it; the dispute
shows on the attempt; a decision records who decided, what changed and why; the original score is
still readable.

**Verify.** State-machine tests per rule id (illegal transitions refused with a code). A route test
for workspace scope (a key in workspace A cannot open a dispute on B's attempt; copy the shape from
`exam-workspace-scope-api.test.ts`). A DOM test for the learner's section.

**Depends on.** C10 (results) for where a decided dispute appears; agree the score shape first.

**Size.** Two PRs: schema and rules, then surfaces.

**Risk.** A regrade changes a recorded result. Every write must be additive and auditable, and a
"decided" dispute must never be silently re-decided by a later bulk action.

#### C5. Oral and practical exams: 15 of 24 rules have no code

**Why it exists.** `15-oral-practical-exams.md` (ARE-174+) specifies speaking an answer, a rubric a
grader fills, and a practical component. The anchors it names exist and are unrelated to exams:
`apps/web/src/lib/speech-text.ts` (`detectSpeechLang`, `normalizeForMatch`, `spokenMatchPercent`) and
`apps/web/src/lib/speech.ts` (`isSpeechAvailable`, `speak`, `stopSpeaking`). No exam screen uses
speech: `ExamSittingStudio` handles typed and multiple-choice answers only. `68-oral-rubric-calibration-depth.md`
(ARE-516+), `90-oral-exam-scheduling-slots-depth.md` (ARE-648+) and `93-multi-examiner-calibration-depth.md`
(ARE-666+) assume this base.

**What to change.** Read the spec for what an oral answer is worth and who grades it. Then: an oral
answer type in `core/exam-profiles` (a recording or a transcript reference, never the audio in the
database if the spec says so), a rubric model in core (criteria, scale, weight, the calibration rule),
a sitting surface in `ExamSittingStudio` that records or types an oral answer with the speech helpers
above, and a grader surface that shows the rubric next to the answer. Grade on the server only, as the
typed path does today (`POST /api/exam-attempts?id=N`).

**Done when.** An oral section can be assembled in a profile, sat (recorded or typed), graded against
a rubric by a person, and reviewed by the learner; a sitting with no oral section is unchanged.

**Verify.** Core tests for the rubric arithmetic and the calibration rule. A DOM test for the recorder
states (unavailable, recording, recorded, uploaded). No browser test that needs a microphone: state
that limit in the PR.

**Depends on.** C4 if the grader surface is shared with disputes; otherwise independent.

**Size.** Three PRs at least (rubric core, sitting, grading).

#### C6. Import, export, exchange and templates: 8 of 11, 11 of 14, 14 of 20 rules have no code

**Why it exists.** Four spec files describe moving exam content in and out: `16-exam-question-import.md`
(ARE-182+, anchors `parseAnkiTxt` and `parseHubDeckJson`, both present), `17-exam-exchange.md`
(ARE-189+, user-to-user only, no marketplace), `22-exam-templates.md` (ARE-222+, local blueprint
documents, not a marketplace), `25-exam-portability.md` (ARE-242+, full export) and
`45-exam-import-export-depth.md` (ARE-373+). The parsers exist and nothing exam-shaped calls them:
`exam-packs` and `exam-profiles` have no import route, and there is no template document type.

**What to change.** Build the import first because it makes every other task testable: a
`POST /api/exam-profiles/import` that takes the text formats `parseAnkiTxt` and `parseHubDeckJson`
already parse, a preview that classifies rows (the `core/import/tasks.ts` dry-run pattern is the same
shape and is itself unread; reuse it or copy its contract), and a screen under `/exam-sim/profiles`
that shows the preview before writing. Then export: a document format for a profile and its
questions, from stored rows only. Then templates: a blueprint document type that is a profile with no
attempts and a stated source note (the spec insists every regional preset is `proposal` until
sourced). Exchange last, because it needs sharing to exist for exam objects.

**Done when.** A profile can be exported to a file and imported back with the same questions and
config; an import preview writes nothing until confirmed; a template can be created, saved and
started from.

**Verify.** Round-trip test: export, import, compare the profile hash (`exam_profile_versions` already
stores a hash per version). Preview test: nothing written on preview. A DOM test for the preview
screen.

**Depends on.** C1 (the packs screen must compile before you add to that area).

**Size.** One PR per direction (import, export, templates, exchange).

#### C7. Integrity and proctoring: 11 of 19 rules have no code

**Why it exists.** `18-exam-integrity.md` (ARE-196+) is explicitly light-touch: "no surveillance: no
camera, no screen recording, no keylogging". It specifies attempt lockdown, tab and focus evidence,
and what a teacher may see. Nothing of it exists: `ExamSittingStudio` has section locking
(`lockOnLeave`) and a wall-clock timer, and no attempt records focus or visibility events. `41-proctoring-integrity-depth.md`
(ARE-347+), `72-proctoring-consent-flow-depth.md` (ARE-540+) and `80-exam-check-in-depth.md`
(ARE-588+) assume this base.

**What to change.** Read the spec's "never collect" list before writing any event. Then: an
`exam_integrity_events` table (attempt id, kind, at, coarse payload), a core module that decides which
kinds are collected and what a teacher may see (counts, not timelines of keystrokes), a client hook in
`ExamSittingStudio` for visibility and blur, and a teacher view that shows the counts the spec allows.
Consent (ARE-540 block) must come before collection: a sitting that did not consent records nothing,
and the start sheet says so.

**Done when.** A sitting records the allowed events, refuses to record the disallowed ones, and a
teacher sees counts with no content; a sitting without consent records nothing and says why.

**Verify.** Core tests enumerating allowed and refused event kinds (one per rule id). A DOM test for
the consent line on the start sheet. Do not write a test that asserts on real focus events in a
browser; assert the hook's decision function instead.

**Depends on.** C4 if the teacher surface is shared.

**Size.** Two PRs.

**Risk.** This is the one exam area where a wrong implementation is a privacy incident. Collect the
minimum, store counts where the spec says counts, and never add a field "for later".

#### C8. Teacher board, class analytics, peer practice: 16 of 21, 17 of 21, 11 of 15 rules have no code

**Why it exists.** Three spec files describe a teacher's and a peer's view of exams:
`21-teacher-exam-board.md` (ARE-216+, one board per workspace with the exams, their sittings and their
states), `26-class-analytics.md` (ARE-248+, item analysis per exam), `27-peer-practice.md` (ARE-255+,
friendly head-to-head and study groups, exam-scoped only), plus `87-peer-study-groups-exams-depth.md`
and `99-exam-peer-tutoring-sessions-depth.md`. None of it exists. The sharing modules the specs anchor
on do exist (`core/share.ts`, `share-channels`), so the base is there and the exam views are not.

**What to change.** The teacher board is the one to build first because it needs no new permissions:
a route `GET /api/exams/board?workspaceId=` that reads profiles, sittings and states for the
workspace, and a `/exam-sim/board` page gated by the workspace role (`courses.staff` is the capability
name the curriculum code already uses, `apps/web/src/server/curriculum-identity.ts`). Item analysis
comes next: per question, percent correct and the distractor spread, computed from stored attempts,
with a stated minimum sample size before it shows anything. Peer practice last: it needs a share
object and a consent step, and it is the easiest to fake, so it should not ship before the board is
real.

**Done when.** A teacher sees every exam in their workspace with its sittings and states, and can open
one to see per-question results; a learner in a workspace with no teacher surface is unaffected.

**Verify.** Route tests for the role gate (a learner is refused, an owner is allowed). Core tests for
the item analysis with a fixture of known answers. A DOM test for the board's empty state.

**Depends on.** The capability decision in D3: the board is a capability-gated route, so decide the
capability name there first or you will rename it twice.

**Size.** Two PRs (board, analytics), a third for peer practice.

#### C9. Practice modes, session recovery and portability: 18 of 24, 10 of 15, 13 of 15 rules have no code

**Why it exists.** `23-exam-practice-modes.md` (ARE-229+, weakest-only drill, timed drill, one-section
drill), `24-exam-session-recovery.md` (ARE-236+, autosave, resume after a crash, device switch),
`25-exam-portability.md` (ARE-242+, full export), `31-exam-history.md` (ARE-284+) and
`36-practice-mode-depth.md` (ARE-314+). Some pieces exist: `handlers/exam-attempts/route.ts` has a
`drill` pool in the review payload (`collectMissedPractice`, `partitionPracticeCards`), the resume
offer (`buildResumeOffers`, `ExamResumeBanner.tsx`), and `apps/web/app/api/exam-attempts/drill/route.ts`.
The screens that would use them are missing: there is no drill entry point on the hub, and no recovery
screen for a sitting that was interrupted mid-answer.

**What to change.** Wire what exists before writing anything new: a drill button on `/exam-sim` and on
the review panel that calls the drill route with the pool the review already returns; a resume path
that uses `buildResumeOffers` on app start (the banner component exists; check whether any page mounts
it, because if not it is a component nobody renders). Then the recovery rule: autosave per answer is
already the sitting's behaviour (PATCH per change); what is missing is the case where the tab died
between saves, which needs the local draft the spec names and a stated conflict rule on resume.

**Done when.** A learner can start a weakest-only drill in one tap from the hub or the review, resume
an interrupted sitting with the answers that were saved, and export their exam data as a file.

**Verify.** Route test for the drill pool (unknown or suspended cards are refused, as the review
comment says). Core test for the resume conflict rule with two drafts. DOM test for the drill entry.

**Depends on.** C1 for the packs route; C6 for the export half.

**Size.** Two PRs.

#### C10. Results, certificates and print: 14 of 16 and 12 of 13 rules have no code

**Why it exists.** `38-results-and-certificates.md` (ARE-327+, a published attempt renders as a stable
result page), `63-certificate-verification-depth.md` (ARE-486+, a certificate someone else can verify),
`76-exam-report-cards-depth.md` (ARE-564+) and `69-exam-print-package-depth.md` (ARE-522+). Today a
closed sitting shows a score in `ExamSittingStudio` and a review panel; there is no result page with a
URL, no certificate, no verification route and no print layout.

**What to change.** Build the result page as a real route with a stable id (`/exam-sim/result?id=N`)
so it can be linked and printed, rendering from the stored score only. Then a certificate record
(who, which exam, which score, which date, a verification code) and a public verification route that
answers "valid / not valid / revoked" with nothing else. Print last, as a stylesheet on the result
page rather than a second document.

**Done when.** A closed sitting has a linkable result page; a certificate can be issued and verified by
someone with only its code; printing the result page produces one clean page.

**Verify.** Core test for the verification answer's three states. Route test that a certificate code
from another workspace still verifies (it is meant to be portable) but reveals nothing but the three
states. Shot: the result page and the print layout, inspected as images.

**Depends on.** C4 if a disputed score must be marked on the result page.

**Size.** Two PRs.

**Risk.** A verification endpoint is public by design. It must not leak the learner's name, the
institution or the score unless the spec says so, and it must not be enumerable: a code is random, not
sequential.

#### C11. The profile duplication rule exists twice, once in core and once in the repo

**Why it exists.** `packages/core/src/exam-profiles/duplicate.ts` exports `copyName`, `duplicateDraft`
and `draftFromSnapshot`, and has no production reader
(`node scripts/module-callers.mjs --dir packages/core/src/exam-profiles` lists it). The repo does the
same job itself: `packages/db/src/repos/exam-profiles.ts:332` `createExamProfileFromAttempt` builds a
draft with its own `draftFromAttempt`, and
`apps/web/src/server/handlers/exam-profiles/from-attempt/route.ts` calls that. Two implementations of
"a new profile from a past sitting" can disagree about the name suffix and about which config fields
are copied.

**What to change.** Make the repo call the core functions (`draftFromSnapshot` and `copyName`) instead
of its own `draftFromAttempt`, or move the repo's version into core and delete the other. Keep the
Arabic name rule: a copied profile's name must be a copy in both languages, and the spec's wording for
the suffix should come from a catalog key, not a hard-coded English string.

**Done when.** One implementation, the route unchanged in behaviour, and the core module no longer
listed as unread.

**Verify.** The existing `exam-profile-duplicate.test.ts` plus a repo test that the created profile's
name in both languages matches the core's rule.

**Depends on.** Nothing.

**Size.** One small PR.

---

### D. The security-shaped work

These three are the ones where the code says the right thing and does nothing, which is the most
dangerous state a security rule can be in: it reads as done in review and in the audit log.

#### D1. The vault epoch revokes nothing: no wrap is ever written, no content carries an epoch

**Why it exists.** ENC-294 (spec 27) says removing a person from a workspace revokes their vault
access without re-encrypting anything: the epoch moves, the removed person's key wraps are deleted,
everyone else is re-wrapped onto the new epoch, and content written from then on cannot be opened by
an older wrap. The pieces exist and the removal flow calls them:
`packages/db/src/repos/workspace-admin.ts:859` calls `bumpEpoch`, `deleteWrapsForCustodian` and
`rewrapOthersToEpoch` inside the removal transaction and writes `vaultEpoch`, `keyWrapsDeleted` and
`keyWrapsRewrapped` into the audit row. The tables exist (migration `616-workspace-vault-epoch.ts`),
the rules exist (`packages/core/src/private-vault/vault-epoch.ts`: `nextEpoch`, `wrapCanRead`,
`EPOCH_REMOVAL_LIMITS`), and the repo exists (`packages/db/src/repos/workspace-vault-epochs.ts`).

What does not exist is any of the data the rules act on:

- `saveWrap` has **no caller anywhere** (grep across `packages` and `apps`). No wrap is ever written,
  so on every removal `deleteWrapsForCustodian` deletes 0 rows and `rewrapOthersToEpoch` moves 0 rows,
  and the audit row faithfully reports `keyWrapsDeleted: 0, keyWrapsRewrapped: 0`.
- `wrapCanRead` has **no caller anywhere**. Nothing asks whether a wrap may open a piece of content.
- No stored content carries an epoch. `workspace_key_wraps.epoch` is the only epoch in the tree, so
  "content written under a new epoch" is not a thing the database can express.

So the revocation is bookkeeping: an epoch number that moves, three audit fields that are always
zero, and a person who keeps exactly the access they had. This is worse than not having the feature,
because the audit log now asserts a revocation happened.

**What to change.**

- Decide and write down where a wrap comes from. The candidates in the tree are the vault item keys
  (`packages/core/src/vault-items/key-epochs.ts` exists and is wired) and the private vault controller
  (`apps/web/src/lib/private-vault-controller.ts`). A wrap must be written when a device unlocks the
  workspace vault, and `saveWrap` is the function to call. Name the custodian id in the same decision:
  the removal flow passes `input.memberId` to `deleteWrapsForCustodian`, while `saveWrap` takes
  `custodianId`; if those are different id spaces (member row vs auth actor), the delete is a silent
  no-op even after wraps exist. `resolveBillingWorkspace` in the billing code already makes this
  distinction explicit (`memberId` is "the caller's member row id: capability checks and audits name
  this, not the auth actor"), so the same question has already been answered once in this tree: use
  member id consistently and say so in the repo header.
- Give content an epoch. The smallest honest version: a `vault_epoch` column on the tables that hold
  sealed workspace content, written from `currentEpoch(workspaceId)` at write time.
- Enforce it on read: a read path that decrypts workspace content calls `wrapCanRead(wrap, content)`
  and refuses with a distinct code when it returns false. Without this call the column is decoration.
- `rewrapOthersToEpoch` relabels a row's epoch without changing the wrapped bytes, which is correct
  only if the wrapped key is the same key (it is: the workspace key is not rotated here). Say that in
  the function's comment, because a reader will assume a re-wrap means new ciphertext.

**Done when.** A device that unlocks the vault writes one wrap row per custodian and device with the
current epoch; a removal deletes exactly that person's wraps and moves everyone else's to the new
epoch (audit counts non-zero); content written after the bump carries the new epoch; a read with an
older wrap is refused with its own code; and a test proves all of it end to end.

**Verify.** A repo test that mimics the removal with wraps present: create three custodians' wraps,
remove one, assert one deleted, two moved, counts in the audit row. A test that `wrapCanRead` is called
on the read path (spy) and that an older wrap is refused. A test that a workspace with no wraps still
removes a member (the empty case must not break removal).

**Depends on.** The vault write path owner: whoever owns `private-vault-controller.ts` must agree where
the wrap is created, because that is a key-handling change.

**Size.** Three PRs: wraps written, content epoch, read enforcement.

**Risk.** This is key handling. A wrong implementation can lock a person out of their own vault, or
write a wrap the service can read (it must never be able to). The service holds no usable key: a wrap
is bytes it cannot open. Do not add a decrypt path in the service to make a test easier, and do not
rotate the workspace key here: `key-rotation.ts` is a separate approved decision and the spec says so.

#### D2. The owner cannot see the epoch, the wraps, or the device that never came back

**Why it exists.** `EPOCH_REMOVAL_LIMITS` in `packages/core/src/private-vault/vault-epoch.ts` names
four honest limits, and one of them is "a device that never connects again keeps its old wrap". That
limit is only honest if someone can see it: today no screen mentions an epoch, a wrap or a pending
re-wrap (grep `epoch` across `apps/web` returns nothing). `/settings/vault-erasure` and
`/vault-health` exist and show other things. After a removal, an owner has no way to know whether the
revocation reached the other devices.

**What to change.** Add a section to `/settings/vault-erasure` (it is the right home: it is the
removal screen) that lists the current epoch, when it moved and why (`listEpochs`), the wraps per
custodian and device with their epoch and `pending` flag (`listWrapsForCustodian`, `countWraps`), and
states the four limits in the spec's own words rather than in reassuring copy. A device whose wrap is
still `pending` is the visible version of "it has not come back yet".

**Done when.** After a member removal the owner sees the new epoch, its reason and date, the removed
person's wraps gone, and any device still on an older epoch or pending.

**Verify.** DOM test with a fixture of three wraps, one pending. Shot of the section, light and dark.

**Depends on.** D1 (otherwise the section is empty on every install, which is a worse state than not
having it).

**Size.** One PR.

#### D3. An API key's scopes bound nothing, and the capability names do not line up with them

**Why it exists.** Three facts, each verified:

1. `apps/web/src/server/handlers/api-keys/scopes/route.ts` returns `SCOPE_CATALOG`
   (`packages/core/src/publicapi/scopes.ts`), which lists nine scopes (`page:read` through
   `form:write`). `validateScopes`, `expandScopes`, `authorizeScopes` and `isWidening` exist in that
   module. `authorizeScopes` has **no caller in `apps`** (grep). So a key's scope set is recorded,
   shown in the create sheet, and never checked on a request.
2. `requirePrincipal(req, { capability })` is the only built-in gate (`apps/web/src/lib/auth.ts:150`),
   and **no route passes it**: 852 of 964 route files call `requirePrincipal` with no options.
3. The capability vocabulary and the scope vocabulary are different strings. A key principal's
   capabilities are `intersectCapabilities(key.scopes, ownerCaps)`
   (`packages/core/src/auth/principal.ts:218`), so a key's capabilities are literally its scopes
   (`page:read`). The workspace capability catalog (`packages/core/src/workspace/capabilities.ts`, 20
   capabilities such as `content.edit`) and three ad-hoc names used at call sites (`courses.staff` in
   `apps/web/src/server/curriculum-identity.ts`, `collab.edit` in
   `handlers/collab/presence/route.ts`, `study.state` in `apps/web/src/server/study-state.ts`) are in
   neither the scope catalog nor the capability catalog.

The net effect: a key minted with `page:read` can call any route its owner can, because nothing reads
its scopes; and a route that does check a capability (the three above) can never be satisfied by any
key, because no key can hold `courses.staff` or `collab.edit` (the scope catalog would refuse them).

**What to change.**

- Add the missing scopes for the surfaces that matter and are not covered: `automation:read` and
  `automation:write`, `billing:read` (never `billing:write` for a key: money marks are step-up
  actions, see B3), `exam:read` and `exam:write`, `vault:read` only if a key may ever read vault
  metadata, and `usage:read`. Keep the rule that admin powers (members, keys, export, billing) stay in
  `ADMIN_ONLY_RESOURCES`.
- Map scopes to capabilities in one table in `packages/core/src/publicapi/scopes.ts` (for example
  `page:write` implies `content.edit`, `exam:write` implies `exam.sit`), and use that table when
  building a key principal, so `hasCapability` answers the same question for a key as for a session.
  Without this, turning on `{ capability }` at any route locks every key out.
- Then enforce: pass `{ capability }` on the routes whose scopes exist, starting with the highest
  consequence (billing reads, automation writes, exam writes), and add the missing capability ids to
  `packages/core/src/workspace/capabilities.ts` so the catalog stays the one source (the module's rule
  10 test enumerates both directions and will fail until the new ids are held by a role or listed as
  allowlist-only).
- Keep `expandScopes`' rule that a write implies its read.

**Done when.** A key with `page:read` is refused by a `page:write`-gated route with a named code; a key
with `page:write` succeeds; a key still cannot mint keys or change billing; and the three ad-hoc
capability names are either in the catalog or gone.

**Verify.** Core tests for the scope-to-capability table (every scope maps to a capability that exists
in the catalog). Route tests for two representative routes (one read, one write) with three keys: no
scope, read only, write. A test that an owner session still passes every gated route.

**Depends on.** Nothing, but do it before C8 (the teacher board wants a capability) and before any new
route that assumes a key is bounded.

**Size.** Two PRs: the vocabulary and the mapping, then enforcement route by route.

**Risk.** Enforcement is a breaking change for anyone using a key today: a key that worked will start
being refused. Land it with the scope additions in the same release, log refusals with the missing
scope, and do not gate a route whose scope nobody can be granted.

#### D4. Workspace personal access tokens: rules with no table, no route, no screen

**Why it exists.** `packages/core/src/workspace/tokens.ts` ("who may mint one, what a token may do,
when it stops working") has no production reader
(`node scripts/module-callers.mjs --dir packages/core/src/workspace` lists it with five others). The
tree has API keys (`KeysPanel.tsx`, `api-keys` handlers) and no workspace token concept: no table, no
route, no screen. Two overlapping ideas for "a machine credential" is how a product ends up with two
credential systems that drift.

**What to change.** Decide, in the PR description, whether a workspace token is a second name for an
API key (then delete `tokens.ts` and say which of its rules the key model already satisfies, or move
the missing ones into the key model) or a distinct thing (then it needs a table, a route, a screen in
`/automations` next to `KeysPanel`, and its own expiry and revocation story). Do not ship both.

**Done when.** One credential model exists in the tree and the backlog line for `workspace/tokens.ts`
is resolved one way or the other.

**Verify.** If deleted: `check:callers` count drops by one and the key model's tests still pass. If
built: a route test for mint, use and revoke, and a screen test for the one-time reveal (the pattern is
`SecretOnce.tsx` in `components/automations`).

**Depends on.** D3, because if a token is a key then it must be bounded the same way.

**Size.** Small (delete) or two PRs (build).

**Risk.** A credential is a credential. A token that outlives its owner's seat, or that a member can
mint for an owner's scope, is an escalation path; the key model already answers "a removed member's
key dies" (`authenticateKey` + `actorOwnsOrBelongs`), so reuse that answer rather than writing a
second one.

---

### E. The screens nobody has looked at on a phone

#### E1. No studio screen has ever been shot at 360, and the shot helper has no phone look

**Why it exists.** Every studio screenshot in this repo comes from
`apps/web/tests/ui/studios-shots-helpers.ts`, whose `LOOKS` is four looks: light and dark, each LTR and
RTL, all at Playwright's default desktop viewport. `fitsViewport` asserts
`scrollWidth <= innerWidth` at whatever viewport the test runs in. So the billing screen, the
automations page, the exam sitting, the exam profiles editor, the dates studio and the packs screen
have all been shot at one width, and none of them has been checked at a phone width. Two specs do set
a phone viewport for other features (`course-authoring.spec.ts` and one block of `axe-a11y.spec.ts`,
both 390x844), which proves the harness supports it; the studios just never used it.

**What to change.** Add a phone look to the helper (a `width` on `Look`, or a second exported
`PHONE_LOOKS`), then add the phone pass to the studio specs that cover this section's screens:
`exam-profiles-sitting.spec.ts` (paper list, editor, sitting, result), a new spec for `/automations`
(the page has no UI spec at all: `l6-capture-automation-shots.spec.ts` drives `/inbox/automation`), and
the billing shots (the billing screen is shot by
`render-preview/shoot-billing-screen.cjs` and by `tests/dom/billing-screen.test.tsx`; the first is not a
browser at a viewport, so add a real spec if there is none). Assert `fitsViewport` at 360 for each, and
keep the existing four looks.

**Done when.** Each screen in this section has a 360-wide shot in light and dark, Arabic included, and
`fitsViewport` passes at 360 for every one of them; any screen that fails has an issue of its own
rather than a silently widened page.

**Verify.** The new shots themselves: open them and look, do not trust the assertion alone. A page can
fit while being unreadable (a table squeezed to one character per column is a pass for `fitsViewport`).

**Depends on.** C1 for the packs screen.

**Size.** One PR, mechanical, but expect it to find real layout bugs in the billing table and the exam
sitting's section map.

---

### Ordering, and what this section does not cover

**Land in this order.** C1 (compile fix) → A1 (quota) → A2 (counting) → A3 (usage surface) → A4 (count
limit) → B1 (seller block) → B3 (step-up on money) → B4 (retention twin) → D1 (vault wraps) → D2 (epoch
surface) → D3 (scopes) → the rest. The first two are cheap and unblock the rest; B3 is the one that
should not wait for anything.

**Migration numbers.** Main's highest is `620`. Two branches claim `621` (this section's automation
drops and `#1987`'s plan shares). Whoever merges second takes `622`, and the index
(`packages/db/src/migrations/index.ts`) is the file that decides.

**What this section does not cover**, so nobody assumes silence means done: the capture cluster, the
focus cluster, the reading surfaces and the bundle work (other sections); `apps/worker` (a hosted
worker with its own signing, not exercised here); the notification-center and reminders modules that
C3 and C5 depend on; and the 102 platform rule modules in `docs/wiring-backlog.md`'s last big table.

**One number to quote when reporting progress.** `node scripts/module-callers.mjs --dir <path> --json`
counts modules with an empty `readerPath`. At `8a3e1184`: automations 0 unread, billing 15, plans 5
(including `automation-limit.ts`), private-vault 0, publicapi 2, exam-profiles 1, workspace 6. Those
are the numbers the tasks above move, and they are the only progress metric in this section that
cannot be argued with.

