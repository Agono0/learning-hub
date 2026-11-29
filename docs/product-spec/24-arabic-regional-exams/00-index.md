# 24. Arabic-first and regional exam systems

Baseline checked at commit 37105ab. `[x]` exists, `[~]` partial, `[ ]` not built, `[unverified]` not backed by research. Template: `../00-entry-template.md`. Lane rules in `../LANES.md`.

This folder covers exam systems for Arabic-first learners and regional exam formats: configurable exam profiles, exam simulation lifecycle and states, Arabic-specific grading rules (diacritics policy), Arabic input methods inside exams, regional exam calendars, and offline exam packs. Folder 10 owns cards and the FSRS scheduler; folder 19 owns study planning; folder 20 owns courses and LMS. This folder owns the exam as a regional, Arabic-first product surface.

## What the repo has today (verified 37105ab)

- `packages/core/src/exam-prep/model.ts` and `plan.ts`: a day-by-day review plan toward an exam date (`planExamPrep`), with `PREP_DEFAULTS` (perDay 30, minGain 0.01, maxReviewsPerCard 3, maxCards 4000, maxCardsCeiling 8000, maxHorizonDays 366, maxCardDays 300000) and `PREP_ASSUMPTIONS`. Nothing here assembles or grades an exam.
- `apps/web/app/exam-sim/page.tsx` (835 lines): an exam simulator with `ExamAssembly` (examId, durationMinutes, totalQuestions, questions, availableDecks), `ExamQuestion` (cardId, type, prompt, options, bloomLevel remember/understand/apply) and `ExamGradedResult` (score, correctCount, bloomBreakdown, results, missedCards, feedbackSummary).
- `packages/db/src/schema.ts`: `examDates` (line 490: courseId, title, ISO date), `courseExamAttempts` (line 551: courseId, score 0..1 fraction, passed; append-only), `courses` (line 355).
- No exam profile or regional configuration exists. No Arabic-specific exam behavior exists. `apps/web/app/layout.tsx` hardcodes `lang="en"`.

## Research inputs (this lane)

- `../research/arabic-dictionaries-inventory-08.md`: Almaany and Baheth observed from official pages only (Almaany terms prohibit automated access; no collection). Public-domain classical dictionaries are the candidate content base.
- `../research/diacritics-keyboard-inventory-09.md`: Yamli (proprietary API, terms restrict content use), Farasa (registration-gated), Mishkal (GPL v3, ideas only). Source of the diacritics grading policy rule.
- `../research/cldr-arabic-numbers-dates-bidi-04.md`: CLDR numbering systems (`ar` defaults to Latin digits, `ar-EG`/`ar-SA` default to Arabic-Indic), Islamic calendar variants, bidi isolation rules.
- `../research/icu-cldr-plurals-inventory-l10n-03.md`: Arabic plural categories and ICU MessageFormat contracts.

No research file describes a specific regional exam system (Thanaweya Amma, Qudurat, Tahsili or others). Every entry that mentions one is our own design and is marked `proposal` or `[unverified]`. Nagwa and Almaany terms restrict automated access; nothing is collected from them.

## ID registry for this folder

- ARE-001..ARE-009 exam system profiles (`01-exam-system-profiles.md`)
- ARE-010..ARE-019 question mix and assembly (`02-question-mix-assembly.md`)
- ARE-020..ARE-039 exam simulation lifecycle and states (`03-simulation-lifecycle.md`)
- ARE-040..ARE-059 grading, scoring and Arabic answer rules (`04-grading-arabic-answers.md`)
- ARE-060..ARE-069 Arabic input and display inside exams (`05-arabic-input-display.md`)
- ARE-080..ARE-099 regional calendars and exam dates (`06-regional-calendars.md`)
- ARE-086..ARE-099 offline exam packs and integrity (`07-offline-exam-packs.md`)
- ARE-120..ARE-126 exam accessibility in detail (`08-exam-accessibility.md`)
- ARE-127..ARE-133 exam content authoring (`09-exam-content-authoring.md`)
- ARE-134..ARE-141 exam prep planner integration (`10-exam-prep-integration.md`)
- ARE-142..ARE-149 exam statistics depth (`11-exam-statistics.md`)
- ARE-150..ARE-157 regional depth (`12-regional-depth.md`)
- ARE-158..ARE-165 exam notifications and reminders (`13-exam-notifications.md`)
- ARE-166..ARE-173 grading review and disputes (`14-grading-disputes.md`)
- ARE-174..ARE-181 oral and practical exams (`15-oral-practical-exams.md`)
- ARE-182..ARE-188 exam question import (`16-exam-question-import.md`)
- ARE-189..ARE-195 exam exchange between learners (`17-exam-exchange.md`)
- ARE-196..ARE-202 exam integrity (`18-exam-integrity.md`)
- ARE-203..ARE-209 exam home and navigation (`19-exam-home-navigation.md`)
- ARE-210..ARE-215 exam data model and versioning (`20-exam-data-model.md`)
- ARE-216..ARE-221 teacher exam board (`21-teacher-exam-board.md`)
- ARE-222..ARE-228 exam templates and blueprints (`22-exam-templates.md`)
- ARE-229..ARE-235 exam practice modes (`23-exam-practice-modes.md`)
- ARE-236..ARE-241 exam session recovery (`24-exam-session-recovery.md`)
- ARE-242..ARE-247 exam data portability (`25-exam-portability.md`)
- ARE-248..ARE-254 class analytics for teachers (`26-class-analytics.md`)
- ARE-255..ARE-261 peer practice around exams (`27-peer-practice.md`)
- ARE-262..ARE-268 question types depth (`28-question-types-depth.md`)
- ARE-269..ARE-275 feedback depth (`29-feedback-depth.md`)
- ARE-276..ARE-281 offline classroom workflows (`30-offline-classroom.md`)
- ARE-282..ARE-287 exam history and reflection (`31-exam-history.md`)
- ARE-288..ARE-293 exam privacy depth (`32-exam-privacy-depth.md`)
- ARE-294..ARE-300 teacher onboarding (`33-teacher-onboarding.md`)
- ARE-301..ARE-306 offline classroom depth (`34-offline-classroom-depth.md`)
- ARE-307..ARE-313 exam analytics depth (`35-exam-analytics-depth.md`)
- ARE-314..ARE-319 practice mode depth (`36-practice-mode-depth.md`)
- ARE-320..ARE-326 exam accessibility depth (`37-exam-accessibility-depth.md`)
- ARE-327..ARE-332 results and certificates (`38-results-and-certificates.md`)
- ARE-333..ARE-339 regional calendar depth (`39-regional-calendar-depth.md`)
- ARE-340..ARE-346 exam sharing discovery (`40-exam-sharing-discovery.md`)
- ARE-347..ARE-352 proctoring and integrity depth (`41-proctoring-integrity-depth.md`)
- ARE-353..ARE-359 question types depth (`42-question-types-depth.md`)
- ARE-360..ARE-366 grading and rubric depth (`43-grading-rubric-depth.md`)
- ARE-367..ARE-372 workspace management depth (`44-workspace-management-depth.md`)
- ARE-373..ARE-379 exam import and export depth (`45-exam-import-export-depth.md`)
- ARE-380..ARE-386 self-exam library depth (`46-self-exam-library-depth.md`)
- ARE-387..ARE-392 exam-taking UX depth (`47-exam-taking-ux-depth.md`)
- ARE-393..ARE-399 Arabic exam content depth (`48-arabic-exam-content-depth.md`)
- ARE-400..ARE-406 exam sync and conflict depth (`49-exam-sync-conflicts-depth.md`)
- ARE-407..ARE-412 exam results analytics 2 (`50-exam-results-analytics-2.md`)
- ARE-413..ARE-418 peer study depth (`51-peer-study-depth.md`)
- ARE-419..ARE-425 exam editor UX depth (`52-exam-editor-ux-depth.md`)
- ARE-426..ARE-431 exam notifications depth (`53-exam-notifications-depth.md`)
- ARE-432..ARE-437 exam history trends (`54-exam-history-trends.md`)
- ARE-438..ARE-443 exam collaboration depth (`55-exam-collaboration-depth.md`)
- ARE-444..ARE-449 exam question media depth (`56-exam-question-media-depth.md`)
- ARE-450..ARE-455 exam timing controls depth (`57-exam-timing-controls-depth.md`)
- ARE-456..ARE-461 exam retake policies depth (`58-exam-retake-policies-depth.md`)
- ARE-462..ARE-467 exam blueprint assembly depth (`59-exam-blueprint-assembly-depth.md`)
- ARE-468..ARE-473 exam dispute evidence depth (`60-exam-dispute-evidence-depth.md`)
- ARE-474..ARE-479 exam archive and retention depth (`61-exam-archive-retention-depth.md`)
- ARE-480..ARE-485 bilingual exams depth (`62-bilingual-exams-depth.md`)
- ARE-486..ARE-491 certificate verification depth (`63-certificate-verification-depth.md`)
- ARE-492..ARE-497 classroom display mode depth (`64-classroom-display-mode-depth.md`)
- ARE-498..ARE-503 question feedback loops depth (`65-question-feedback-loops-depth.md`)
- ARE-504..ARE-509 exam scheduling windows depth (`66-exam-scheduling-windows-depth.md`)
- ARE-510..ARE-515 exam score normalization depth (`67-exam-score-normalization-depth.md`)
- ARE-516..ARE-521 oral rubric calibration depth (`68-oral-rubric-calibration-depth.md`)
- ARE-522..ARE-527 exam print package depth (`69-exam-print-package-depth.md`)
- ARE-528..ARE-533 question pool governance depth (`70-question-pool-governance-depth.md`)
- ARE-534..ARE-539 exam mobile-taking UX depth (`71-exam-mobile-taking-ux-depth.md`)
- ARE-540..ARE-545 proctoring consent flow depth (`72-proctoring-consent-flow-depth.md`)
- ARE-546..ARE-551 guest and demo attempt depth (`73-guest-demo-attempt-depth.md`)
- ARE-552..ARE-557 exam appeal escalation depth (`74-exam-appeal-escalation-depth.md`)
- ARE-558..ARE-563 exam content localization workflow (`75-exam-content-localization-workflow.md`)
- ARE-564..ARE-569 exam report cards depth (`76-exam-report-cards-depth.md`)
- ARE-570..ARE-575 exam answer-change audit depth (`77-exam-answer-change-audit-depth.md`)
- ARE-576..ARE-581 exam makeup and absence depth (`78-exam-makeup-absence-depth.md`)
- ARE-582..ARE-587 exam benchmark comparison depth (`79-exam-benchmark-comparison-depth.md`)
- ARE-588..ARE-593 exam check-in depth (`80-exam-check-in-depth.md`)
- ARE-594..ARE-599 exam section navigation rules depth (`81-exam-section-navigation-depth.md`)
- ARE-600..ARE-605 exam instructions and honor text depth (`82-exam-instructions-honor-text.md`)
- ARE-606..ARE-611 exam timezone edge cases depth (`83-exam-timezone-edge-cases-depth.md`)
- ARE-612..ARE-617 contingency announcements depth (`84-contingency-announcements-depth.md`)
- ARE-618..ARE-623 exam regrade workflow depth (`85-exam-regrade-workflow-depth.md`)
- ARE-624..ARE-629 exam score banding depth (`86-exam-score-banding-depth.md`)
- ARE-630..ARE-635 peer study groups around exams depth (`87-peer-study-groups-exams-depth.md`)
- ARE-636..ARE-641 exam archival and semester rollover depth (`88-exam-archival-semester-rollover-depth.md`)
- ARE-642..ARE-647 exam item banking governance depth (`89-exam-item-banking-governance-depth.md`)
- ARE-648..ARE-653 oral exam scheduling slots depth (`90-oral-exam-scheduling-slots-depth.md`)
- ARE-654..ARE-659 exam accommodations evidence handling depth (`91-exam-accommodations-evidence-depth.md`)
- ARE-660..ARE-665 exam feedback annotation layer depth (`92-exam-feedback-annotation-depth.md`)
- ARE-666..ARE-671 multi-examiner calibration workflow depth (`93-multi-examiner-calibration-depth.md`)
- ARE-672..ARE-677 exam result appeal evidence packs depth (`94-appeal-evidence-packs-depth.md`)
- ARE-678..ARE-683 exam question media handling depth (`95-exam-question-media-depth.md`)
- ARE-684..ARE-689 offline paper hybrid workflow depth (`96-offline-paper-hybrid-depth.md`)
- ARE-690..ARE-695 exam results family-sharing controls depth (`97-exam-results-family-sharing-depth.md`)

Dialect and region are product settings chosen by the user, never inferred from device location, IP or locale (lane rule). Religious or practice features are opt-in only (lane rule 9).
