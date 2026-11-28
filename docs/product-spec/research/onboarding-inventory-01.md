> PARTIAL QUARANTINE (Duolingo and Khan): any Duolingo or Khan derived section is quarantined, no credit, no reuse. Other sections unchanged.

> PARTIAL QUARANTINE (Khan): any Khan-derived section in this file is quarantined, no credit and no reuse, pending bro inventory (2026-11-29). Other sections unchanged.

> EVIDENCE: onboarding for Duolingo, Khan and Notion. Khan terms were blocked, a help summary was used. Docs only.

# Learning Hub research: Onboarding chunk 1 — Duolingo, Khan Academy, Notion first-run, placement, goals, welcome flows

Onboarding wave, products: Duolingo, Khan Academy, Notion. Format per the 1:26:03 rule: source-stated behavior only (nothing tested by me), parameters/limits/edge cases per mechanism, design and acceptance criteria separated and non-authoritative. Arabic/English treated as product mechanics, not a deliverable language.

## 1. Provenance, licenses, source state

- Duolingo: proprietary. Exact URL: https://www.duolingo.com/terms (fetched in full). Quoted: "Access and use of the Service is subject to the following Terms and Conditions"; terms last revised September 8, 2025 [D]; mandatory individual arbitration notice. Docs-only research. [V]
- Khan Academy: nonprofit, proprietary platform. The direct terms URL https://www.khanacademy.org/about/tos returned a bot "Client Challenge" page, so license evidence is the official help article https://support.khanacademy.org/hc/en-us/articles/42929097425037-What-s-allowed-and-not-allowed-under-Khan-Academy-s-Terms-of-Service (updated 2026-01-27 [D]). Quoted: "You may only use our Services for personal, non-commercial use"; prohibited: "Replicate Khan Academy's features or use its data to build similar services", scraping/bots, and using content "to train, test, or develop AI models". Ideas-only research; docs quoted, no content or data reused. [V]
- Notion: proprietary. Exact URL: https://notion.notion.site/Personal-Use-Terms-of-Service-00e4e5d0f2b9411cbee6493f15779500 (fetched; effective 2024-04-05 for new users [D]). Quoted: Notion grants "a limited, non-exclusive, non-transferable license, with no right to sublicense" to Notion Content; organizational use is governed separately by "Notion's Master Subscription Agreement" (named, not fetched). [V]
- 13 pages fetched across 4 batches; 12 rendered in full, 1 blocked (Khan tos, above). Measured fetch times (wall clock, `date`, EET = UTC+2, 2026-11-29): batch 1 (Duolingo 101 blog, Khan account setup, Khan Getting Started section, Notion teammate guide, Duolingo terms): 01:32:08.526–01:32:08.715 (0.19 s, 5p). Batch 2 (Khan student onboarding, Khan assignable content, Khan restart rules, Notion start-here, Notion personal terms): 01:32:24.486–01:32:24.682 (0.20 s, 5p). Batch 3 (Duolingo help index, Khan tos): 01:32:28.780–01:32:28.953 (0.17 s, 2p, tos blocked). Batch 4 (Khan Learner Home, Khan tos help article, Duolingo streak help): 01:32:31.379–01:32:31.544 (0.17 s, 3p). No version pins; all retrieved 2026-11-29. [V]

## 2. Duolingo: first-run flow and placement

Source-stated (official Duolingo blog, "Duolingo 101", 2024-12-02 [D]):

- First-run sequence: install app, pick a language, then answer "questions about your motivations and goals"; the flow offers turning on notifications at signup to establish a study schedule (notification time settable later in settings). [V]
- Placement branch: the user chooses "Start from scratch" (easiest lesson) or "Find my level" (placement test; Duo recommends a starting point). The placement test skips units to match existing knowledge. [V]
- Irreversibility edge case: after placement, the user can review lessons Duolingo marked complete but "won't be able to 'undo' your placement and start from scratch". Starting from scratch still allows skipping ahead one unit at a time. [V]
- Account creation is positioned as progress persistence ("create a profile to save your progress", cross-device). [V]
- Daily-goal XP tiers (Basic/Casual/Regular/Serious/Intense) circulate on third-party sites; not stated on the official pages fetched, so tier names/values are [S]/[U]. Reminder mechanics at signup are official: the streak help page confirms practice reminders with a settable time in notification settings. [V]

Proposed place in our app (design only): a 3-step first-run (motivation/goal questions → reminder opt-in with time picker → start-from-scratch vs placement branch) with placement recorded as an irreversible one-way cursor plus per-unit skip as the reversible alternative. Data model: profile {goal_answers, reminder_time, placement_taken, placement_unit_cursor}.

## 3. Khan Academy: role-split signup, class-code join, welcome steps, Course Challenge as diagnostic

Source-stated:

- Role-split signup: sign up as Learner, Teacher, or Parent, via Google/Facebook/Apple/Microsoft/email. Under-13 learners need no email (username+password) but must supply a parent/guardian email for notification (privacy rationale stated). (Account setup article, updated 2025-11-07 [D].) [V]
- First-run for students: after signup, a prompt for the teacher's Class code with an explicit optional bypass ("Enter Khan Academy for Learners"); then the Learner Dashboard plus "a series of welcome steps that introduce the new features and help them get started" — a first-run checklist, parameters not enumerated [U]. Class join is repeatable later at khanacademy.org/join or account settings. (Student onboarding article, updated 2026-07-20 [D].) [V]
- Learner Home as the post-onboarding hub: first page after login; classes (sorted by due date, "most active activity" surfaced first as "likely the best thing to get started on"), assignments and mastery goals each split Active/Past tabs, My Stuff (self-chosen courses), progress page. (Learner Home article, updated 2024-08-13 [D].) [V]
- Diagnostic instrument: Course Challenge — 30 questions covering all skills in a course, positioned to "gauge students' level of understanding at a broader level"; assignable by teachers. Edge case: Course Challenges cannot be restarted — "once started, students must complete them as-is", unlike exercises/quizzes/unit tests which have a Retake button. (Assignable-content article, updated 2026-07-07; restart article, updated 2026-07-20 [D].) [V]
- Assessment ladder parameters: unit tests ≥9 questions (all skills in a unit), quizzes ≥5 (one lesson), practice exercises 4–7 (skill subset). [V]

Proposed place in our app (design only): role-split signup with a minor-flow variant; deferred/optional org-join code (skippable, re-enterable later); a first-run welcome checklist entity; a course-level diagnostic with a no-restart commit gate distinct from retryable lower-level assessments; a home surface that sorts by due date and recency.

## 4. Notion: guided teammate onboarding and first-run resources

Source-stated:

- Official onboarding pattern (guide "First steps when introducing Notion to a new teammate"): create an onboarding page compiling resources/tips/steps for the new teammate, optionally as an onboarding template; Notion offers a "Notion Onboarding Template" to duplicate into the workspace. [V]
- Sandbox-first pattern: new users are pointed at the private pages section as a "playground" to learn blocks, the slash command, embeds, and styling without touching shared content; paired with the "Notion Essentials 101" playlist. [V]
- Sequenced curriculum in the guide: blocks → slash command → embeds → styling → sidebar structure → @-mention collaboration → sharing/access levels (page moves to Shared section) → team norms → databases (creation, properties, views, database templates). [V]
- Entry-point guide: "Start here: what is Notion?" frames the product as building blocks and tells new users "don't worry about not knowing everything you can do right away" — progressive disclosure as an explicit stance. [V]
- Not stated on the fetched pages: any automatic first-run checklist inside the product, empty-state designs, or placement/diagnostic equivalents [U].

Proposed place in our app (design only): a duplicated onboarding template per new workspace/member; a private sandbox area as the default learning surface; an ordered curriculum checklist (basics → collaboration → workspace norms → structured content); progressive disclosure copy at entry.

## 5. Acceptance criteria (proposed tests, unexecuted — not evidence)

- [ ] A new Duolingo user is offered Start-from-scratch vs Find-my-level before the first lesson; choosing placement cannot later be undone to a from-scratch state. (Tests section 2)
- [ ] A new Khan student can bypass the class-code prompt and still reach the Learner Dashboard with welcome steps; joining by code remains possible afterward. (Tests section 3)
- [ ] A started Course Challenge shows no Retake option; exercises, quizzes and unit tests do. (Tests section 3)
- [ ] Duplicating the Notion Onboarding Template yields an onboarding page compiling steps/resources. (Tests section 4)

## 6. Dedup against held chunks and peer-held files

- Duolingo: placement branch, motivation/goal questions, signup notification opt-in, irreversibility rule are not in duolingo-01 (streak, XP/leagues, hearts/energy, lesson/practice types, tiers). Streak/reminder mention overlaps duolingo-01 and is credited there, not re-documented. [V — against held file]
- Khan: class-code onboarding, welcome steps, Learner Home, Course Challenge parameters/restart rule are candidates — not visible in khan-01's headings (skill transitions, mastery %, prerequisite propagation, course levels, effort, progress surfaces), but unverified against its full text beyond headings. [V — headings compared]
- Notion: onboarding page/template, sandbox-first, sequenced curriculum, start-here are candidates, unverified against the peer-held Notion chunks 433 (templates) and 1001 (DB), which I do not hold. No overlap with my gap5-01 (database templates), gap6-01 (notifications), gap9-01 (plan limits/admin). No distinct claims.

## 7. Arabic/RTL observation per product

- Duolingo: not addressed on any fetched page; not in gap3-01's product set. Unknown [U].
- Khan Academy: not addressed on the pages fetched here; gap3-01 covers Khan's locale/RTL position separately (see that chunk). [V — delegated to held chunk]
- Notion: mirrored Arabic/Hebrew UI with block-direction auto-detection, documented in gap3-01 (official help). Not re-derived here. [V — held chunk]

## 8. Source ledger (exact URLs; no version pin available; retrieved 2026-11-29)

1. https://blog.duolingo.com/duolingo-101-how-to-learn-a-language-on-duolingo/
2. https://www.duolingo.com/terms
3. https://www.duolingo.com/help
4. https://www.duolingo.com/help/what-is-a-streak
5. https://support.khanacademy.org/hc/en-us/articles/202487450-How-do-I-set-up-a-new-user-account
6. https://support.khanacademy.org/hc/en-us/sections/200497120-Getting-Started
7. https://support.khanacademy.org/hc/en-us/articles/360031055631-How-do-my-students-get-started-on-Khan-Academy
8. https://support.khanacademy.org/hc/en-us/articles/18564282990861-What-types-of-content-can-I-assign-to-my-students
9. https://support.khanacademy.org/hc/en-us/articles/35941807811213-Can-a-student-restart-an-exercise-quiz-or-unit-test
10. https://support.khanacademy.org/hc/en-us/articles/360030629852-What-is-my-Learner-Home-page-and-what-can-I-do-there
11. https://support.khanacademy.org/hc/en-us/articles/42929097425037-What-s-allowed-and-not-allowed-under-Khan-Academy-s-Terms-of-Service
12. https://www.notion.com/help/guides/first-steps-introduce-notion-teammate
13. https://www.notion.com/help/start-here
14. https://notion.notion.site/Personal-Use-Terms-of-Service-00e4e5d0f2b9411cbee6493f15779500
    Blocked: https://www.khanacademy.org/about/tos (bot client challenge; license grounded via source 11).
