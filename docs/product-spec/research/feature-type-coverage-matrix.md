> BOOKKEEPING: feature-type coverage matrix. Zero feature credit. Used to drive gap-fill. Thin areas named: support, moderation, onboarding, i18n workflow.

# Feature-type coverage audit — from artifacts I hold

Scope: only chunks I authored and delivered, all in `/downloads/wonderspace/`. Products: Wonderspace (W), Moodle (A1), Canvas (A2), Google Classroom (A3), plus gap-2 primary sources Notion/Airtable/Obsidian/Anki/Anytype/Coda/Capacities/Craft/RemNote (P2x).
Tags: [E] documented evidence in that file, [P] proposal in that file, [U] marked unknown there. Parent-supplied originals I hold but did not author are named as such and claim nothing.

## 1. admin / billing

- Covered [E]: `06-accounts-community.md` W — sign-up surface, social sign-in, three plan tiers and where the tier boundaries sit, notifications surface. `A1-moodle-assessment.md` Moodle — site-admin switches that gate teacher options (timed assignments, feedback plugins, question-type order). `A2-canvas-assessment.md` Canvas — account settings and feature flags that change grading semantics. `A3-google-classroom.md` Classroom — domain-admin visibility of drafts and deleted work.
- Gaps: invoice, tax/VAT and receipt handling; refund, proration and plan-change mechanics; seat or licence counting; SSO and SCIM provisioning; org roles beyond teacher/admin; audit-log export.

## 2. accessibility

- Covered [E]: `G7-delta-client-platform.md` W — records only what the vendor states about delivery surfaces; accessibility is explicitly [U] there. `03-audio-music.md` W — audio playback surfaces, no captions or transcripts discussed.
- Gaps: keyboard path through a grading grid or review matrix; screen-reader semantics for rubric criteria; contrast guarantees across theme sets; caption/transcript pipeline for audio and video feedback; reduced-motion handling for live backgrounds.

## 3. offline

- Covered [E]: `P2A-notion-airtable.md` Notion — offline editing and merge behaviour. `G2-version-history-sync.md` W — offline and merge section, sync posture. `A1-moodle-assessment.md` Moodle — offline quiz attempts and the three conditions that forbid them (time limit, network address, sequential navigation). `G7-delta-client-platform.md` W — mobile/desktop delivery.
- Gaps: conflict-resolution UI copy and per-field merge choice; queue, retry and backoff semantics for a submission made offline; offline grading by a teacher; which side wins on a stale lock.

## 4. security / privacy

- Covered [E]: `G2-delta-durability.md` W — what the terms and privacy policy promise about data. `06-accounts-community.md` W — what the policy says is collected. `P2C-anytype-coda-capacities-craft.md` — permission-gated trash in Coda (deletion authority, not encryption).
- Gaps: encryption at rest and in transit stated per product; data residency; retention schedules with numbers; subject access and deletion request flows; permission model for shared documents (view/comment/edit/reshare); secrets and token storage.

## 5. integrations

- Covered [E]: `03-audio-music.md` W — Spotify and SoundCloud libraries, embeds, provider badges. `G6-delta-alerts-time.md` W — session events pushed to Discord. `G5-delta-capture-templates.md` W — capture paths including email-to-page.
- Gaps: OAuth grant scope and revocation; webhook delivery guarantees and replay; LTI 1.3 launch and deep linking (named [U] in A1 and A2); grade passback (AGS); SCORM runtime tracking (named [U] in A1).

## 6. analytics

- Covered [E]: `05-stats-journal.md` W — the Today chart, its four components, the span question, tag dependency. `A1-moodle-assessment.md` Moodle — activity completion reporting and teacher override. `A2-canvas-assessment.md` Canvas — outcome mastery computation across six methods. `A3-google-classroom.md` Classroom — per-submission grade history.
- Gaps: cohort and class-level aggregates; event taxonomy and naming; analytics retention window; export to BI or warehouse; defining "active" or "mastered" comparably across products.

## 7. gamification

- Covered [E]: `A2-canvas-assessment.md` Canvas — mastery thresholds and rating scales (mastery as a computed score, not a badge). `A1-moodle-assessment.md` Moodle — certainty-based marking as a self-assessment incentive. `05-stats-journal.md` W — session counting only.
- Gaps: streak rules and which timezone a day boundary uses; XP economy and anti-farm rules; leaderboard scope and privacy; badge/achievement award conditions and revocation.

## 8. social / collaboration

- Covered [E]: `06-accounts-community.md` W — sharing outward, what a shared link exposes. `P2A-notion-airtable.md` Notion — multi-user editing, comment surface. `A2-canvas-assessment.md` Canvas — peer review with its own window and grading type. `A1-moodle-assessment.md` Moodle — group submission with quorum and group grading.
- Gaps: presence and cursors; comment threads with resolve/reopen; mention and digest notifications; group formation and membership changes mid-assignment; anonymous peer review identity leakage.

## 9. content authoring

- Covered [E]: `G5-templates-onboarding-capture.md` W — curated content vs user templates, gallery mechanics, empty states. `A1-moodle-assessment.md` Moodle — question bank, 17 question types, wildcard-calculated questions, hints. `A2-canvas-assessment.md` and `A3-google-classroom.md` — rubric criteria, ratings/levels, range vs discrete scoring.
- Gaps: the underlying rich-text or block model; versioning of authored content and rollback; import/export formats (QTI, Common Cartridge, Markdown); asset upload, transcoding and size limits; collaborative authoring of one item.

## 10. moderation

- Covered [E]: `A1-moodle-assessment.md` Moodle — anonymous submissions, multiple markers, marking workflow with a review state. `A2-canvas-assessment.md` Canvas — moderated grading, provisional grades, anonymous grading, grader names hidden from the final grader. `A3-google-classroom.md` Classroom — draft vs assigned grade layers.
- Gaps: user-report and flag flows for abusive content; spam or profanity filtering; reviewer queue with SLA and escalation; appeals path; moderator action audit trail visible to the affected user.

## 11. support

- Covered [E]: none of my chunks documents a support flow. `06-accounts-community.md` W covers account surfaces only.
- Gaps: in-app help or chat entry point; ticket creation and routing; status page and incident comms; self-serve refunds; escalation from a failed submission to a human.

## 12. onboarding

- Covered [E]: `G5-templates-onboarding-capture.md` W — the account gate as the first-run surface, empty states. `01-focus-engine.md` W — per-panel capability gating that tells the user why a panel is unavailable. `A3-google-classroom.md` Classroom — draft-on-create so nothing is half-published.
- Gaps: guided tour vs checklist; sample-data seeding and its cleanup; progressive disclosure of locked features; a first-session success definition; re-onboarding after a long absence.

## 13. product bilingual / i18n mechanics

- Covered [E]: `G6-reminders-calendar-time.md` W — the only stated locale surface is a language-preference cookie in the cookie policy; the timer clock's date format is fixed English `DD Mon 'YY` with the weekday first, and no locale or time-zone setting was found in the pages fetched. `A1-moodle-assessment.md`, `A2-canvas-assessment.md`, `A3-google-classroom.md` — each carries an explicit [U] line: no Arabic or RTL observation, English docs only, nothing claimed for date order, grade direction or numeric formatting.
- Gaps (unknowns, not findings): whether any of these products ships an Arabic UI and how RTL is applied per surface; locale fallback chain and partial-translation behaviour; translation memory, glossary and review workflow; Arabic search (normalisation, diacritics, stemming); Hijri or dual-calendar display; how a locale change affects already-stored content and dates.
- Proposed Learning Hub design (proposal only, not from any source): store UI strings as keys with per-locale values and a fallback chain; keep dates as UTC instants plus a per-user locale and calendar preference; test RTL by mirroring layout, not by translating strings; keep numeric grade direction independent of text direction.

Notes: [P] proposals in these files sit in their design/data-model sections and count as nothing here. Where a type is thin (support, gamification, accessibility) the honest reading is that my chunks have little or nothing, not that the products lack it. P2B/P2C/P2D own recovery and history, not the types above.
