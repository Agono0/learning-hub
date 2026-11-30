> ZERO CREDIT access ledger from bro. Evidence of retrieval, not permission.

# Internal safety review: retrieval record by domain (zero credit)

Prepared: 29 Nov 2026, 01:42 EET. Scope: held records only. **No page was re-fetched for this review.** Sources of record: the source ledgers inside my delivered chunk files in `/downloads/wonderspace/`, and my own retrieval records for the 29 Nov 2026, 01:25-01:33 EET window.
Purpose: an audit of what was retrieved, from where, how, and what licence/terms text I actually hold. This file carries no feature credit and changes nothing about the chunks it audits.
Reading rule: "unknown" means my held records do not establish it. I do not infer permission from silence, and I do not infer a violation from a domain's nature. Where a clause is held it is quoted with its URL; a quoted licence clause is evidence about licensing, not about permission to read the site.

## 1. Summary by domain

| Domain                         | Fetches recorded                                                                | Terms/robots checked, and when                                                                                    | Clause held                                                | Artifacts depending on it                                 |
| ------------------------------ | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | --------------------------------------------------------- |
| www.wonderspace.app            | ~20 page fetches + robots.txt + sitemap.xml + manifest.json + service-worker.js | terms and privacy read (chunk 06); robots.txt appears in chunk 01/02 ledgers; whether before first fetch: unknown | terms text held but no restriction line quoted in my files | chunks 01-06, G2/G5/G6/G7 deltas, G2-version-history-sync |
| wonderspace.beehiiv.com        | 10 newsletter posts                                                             | not checked: unknown                                                                                              | none found                                                 | chunks 01-06, G5/G6/G7 deltas, G2-version-history-sync    |
| docs.moodle.org                | 21 page fetches, 1 failed                                                       | licence read via About_Moodle; robots: unknown                                                                    | GPL line quoted (section 3.1)                              | A1, A5                                                    |
| canvas.instructure.com         | 10 API pages, 1 empty                                                           | repository licence read separately; site terms/robots: unknown                                                    | AGPL line quoted from the repo LICENSE (section 3.2)       | A2, A6                                                    |
| raw.githubusercontent.com      | 2 licence files                                                                 | no terms read                                                                                                     | same two licence files (section 3.2, 3.3)                  | A2, A6, G1                                                |
| developers.google.com          | 4 pages                                                                         | not checked: unknown                                                                                              | none found                                                 | A3                                                        |
| brilliant.org                  | 11 pages, 2 failed                                                              | terms-of-use read **after** content fetches (timing recorded below); robots: unknown                              | proprietary-rights clause quoted (section 3.4)             | A4                                                        |
| habitica.com                   | 1 page                                                                          | not checked: unknown                                                                                              | none found                                                 | G1                                                        |
| habitica.fandom.com            | 4 pages, 1 empty                                                                | not checked: unknown                                                                                              | none found                                                 | G1                                                        |
| www.duolingo.com               | 6 requests, 4 empty/shell                                                       | not checked: unknown                                                                                              | none found                                                 | G2                                                        |
| blog.duolingo.com              | 3 posts, 1 not found, 1 wrong locale                                            | not checked: unknown                                                                                              | none found                                                 | G2                                                        |
| www.notion.com                 | 3 pages                                                                         | not checked: unknown                                                                                              | none found                                                 | P2A                                                       |
| support.airtable.com           | 3 pages                                                                         | not checked: unknown                                                                                              | none found                                                 | P2A                                                       |
| help.obsidian.md               | 2 pages                                                                         | not checked: unknown                                                                                              | none found                                                 | P2B                                                       |
| docs.ankiweb.net               | 2 pages                                                                         | not checked: unknown                                                                                              | none found                                                 | P2B                                                       |
| doc.anytype.io                 | 1 page                                                                          | not checked: unknown                                                                                              | none found                                                 | P2C                                                       |
| help.coda.io                   | 1 page                                                                          | not checked: unknown                                                                                              | none found                                                 | P2C                                                       |
| docs.capacities.io             | 1 page                                                                          | not checked: unknown                                                                                              | none found                                                 | P2C                                                       |
| support.craft.do               | 1 page (http, not https)                                                        | not checked: unknown                                                                                              | none found                                                 | P2C                                                       |
| help.remnote.com               | 2 pages                                                                         | not checked: unknown                                                                                              | none found                                                 | P2D                                                       |
| Third-party media and articles | see section 4                                                                   | unknown whether fetched or only observed in markup                                                                | none                                                       | chunks 02, 03, 04, 05                                     |

## 2. Per-domain URLs, with chunk dependency

### 2.1 www.wonderspace.app

Recorded in the ledgers of chunks 01-06 and the gap deltas. Pages: `/`, `/track`, `/themes`, `/ambience`, `/tasks`, `/todo`, `/stats`, `/journal`, `/gallery`, `/pricing`, `/terms`, `/privacy`, `/share/ERG5DPp72VA`, `/creator/submit`, `/creator/request_removal`, plus `robots.txt`, `sitemap.xml`, `manifest.json`, `service-worker.js`, `sw.js`.
Method: automated unauthenticated page fetch for every URL in this review; earlier retrievals assumed the same method, not recorded. Retrieval: 29 Nov 2026 or earlier; per-page times not in the ledgers.
Terms/robots: terms and privacy were read and used in chunk 06; robots.txt and sitemap.xml were consulted (they appear in the ledgers), but **whether robots was checked before the first content fetch is unknown**. No restriction clause is quoted in my files.
Dependents: 01-focus-engine, 02-themes-ambience, 03-audio-music, 04-tasks-todo, 05-stats-journal, 06-accounts-community, G2-delta-durability, G2-version-history-sync, G5-templates-onboarding-capture, G5-delta, G6-reminders-calendar-time, G6-delta, G7-delta, feature-type-coverage-matrix.

### 2.2 wonderspace.beehiiv.com (newsletter)

Posts fetched (10 distinct): bug-fixes-new-live-theme-drops-v25213; feature-update-new-stats-chart-focus-safeguard-and-archiving-options-v3-1-1; focus-poop; new-live-theme-drops-v25210; new-live-themes; new-notification-system-themes; new-todo-ui-for-mobile-christmas-backgrounds-v3-0-3; no-tricks-just-treats-study-smarter-with-these-learning-hacks; oh-damn-i-forgot-to-stop-my-focus-timer; update-enhanced-minimalist-themes-and-customizable-track-timer-display-options-v3-2-0; v2529; will-you-conquer-the-inaugural-wonderspace-focus-tournament; favorite-productivity-space-summer.
Terms/robots: none checked, unknown. No clause held. Dependents: same Wonderspace set as 2.1.

### 2.3 docs.moodle.org (21 fetches, all on 29 Nov 2026, 01:25-01:30 EET)

Assignment_activity; Advanced_grading_methods; Restrict_access (fetched twice); Question_types; Question_behaviours; Quiz_activity; Quiz_settings; Assignment_settings (twice); Activity_completion; About_Moodle; Grade_categories; Grade_aggregation; Grade_calculations (fetched, not cited); Course_completion; Course_completion_settings; Using_Course_completion; SCORM_module; SCORM_settings; LTI_External_tool; License (**failed**, see section 5).
Method: automated unauthenticated page fetch, one or more URLs per request. Terms/robots: licence page read via About_Moodle; robots.txt not checked, unknown.
Clause held: section 3.1. Dependents: A1-moodle-assessment, A5-moodle-gradebook-scorm-lti.

### 2.4 canvas.instructure.com (10 fetches, 29 Nov 2026, 01:26-01:31 EET)

doc/api/assignments.html; submissions.html; rubrics.html; modules.html; outcomes.html; post_policies.html (**no page content**); assignment_groups.html; grading_periods.html; grading_period_sets.html.
Terms/robots: site terms not read; robots not checked, unknown. The licence I hold is the repository's, fetched from raw.githubusercontent.com, not from this host.
Dependents: A2-canvas-assessment, A6-canvas-gradebook-periods.

### 2.5 raw.githubusercontent.com (2 fetches)

`/instructure/canvas-lms/master/LICENSE`; `/HabitRPG/habitica/develop/LICENSE`. Method: automated unauthenticated page fetch. Terms: none read; the files fetched are themselves licence texts. Dependents: A2, A6, G1.

### 2.6 developers.google.com (4 fetches, 29 Nov 2026, 01:27 EET)

`/classroom/reference/rest/v1/courses.courseWork`; `/courses.courseWork.studentSubmissions`; `/courses.courseWork.rubrics`; `/classroom/guides/manage-coursework`. Terms/robots: not checked, unknown. Dependents: A3-google-classroom.

### 2.7 brilliant.org (11 fetches, 29 Nov 2026, 01:28-01:29 EET; 2 failed)

`/assessments/`; `/help/`; `/help/features/what-is-xp/`; `/help/features/what-are-leagues-and-leaderboards/`; `/help/features/what-is-a-streak/`; `/help/features/what-is-a-streak-charge/`; `/help/features/what-are-learning-paths/`; `/help/features/how-do-i-use-interactives-on-brilliant/`; `/help/features/can-i-reset-course-progress/`; `/privacy/`; `/terms-of-use/`. Failed: `/terms/`, `/terms-of-service/` (section 5).
Timing that matters: content and help pages were fetched **before** the terms page. `/terms-of-use/` was fetched after two failed guesses at the terms URL, i.e. **after** the content retrieval, not before it.
Clause held: section 3.4. Dependents: A4-brilliant-assessment.

### 2.8 habitica.com and habitica.fandom.com (5 fetches, 29 Nov 2026, 01:31-01:32 EET; 1 empty)

`https://habitica.com/static/faq`; `https://habitica.fandom.com/wiki/Streaks`; `.../wiki/Dailies`; `.../wiki/Level`; `.../wiki/Cron`; `.../wiki/Day_Start` (**no page content**, section 5).
Terms/robots: neither host checked, unknown. No clause held for either. Note: the fandom pages are community wiki, cited in G1 as [W], not vendor documentation.
Dependents: G1-habitica-gamification.

### 2.9 duolingo.com and blog.duolingo.com (9 requests, 29 Nov 2026, 01:32-01:33 EET)

Help Center: `/help/what-is-a-streak` (full); `/help/leaderboards-and-league` (full); `/help` (four titles only); `/help/what-are-leagues` (**no page content**); `/help/what-is-a-streak-freeze` (**no page content**); `/help/what-is-xp` (**generic site shell only, no article body**); `/help/what-are-hearts` (**generic site shell only, no article body**).
Blog: `/duolingo-energy/` (full, English after a first attempt at the same path returned the Japanese edition); `/duolingo-battery/` (**Japanese edition, not the English post**); `/duolingo-achievements/` (**not found**).
Terms/robots: not checked, unknown. Dependents: G2-duolingo-gamification.

### 2.10 Gap-2 primary sources (prior session; times not recorded in held records)

notion.com: `/help/duplicate-delete-and-restore-content`, `/help/collaborate-within-a-workspace`, `/help/use-pages-offline`.
support.airtable.com: `/articles/4837035377-managing-trash-in-airtable`, `/articles/3516802427-record-level-revision-history-in-airtable`, `/articles/7980233311-airtable-keyboard-shortcuts`.
help.obsidian.md: `/plugins/file-recovery`, `/sync/version-history`.
docs.ankiweb.net: `/manual/syncing`, `/manual/backups.md`.
doc.anytype.io: `/anytype/organize/deletion`.
help.coda.io: `/hc/en-us/articles/39555867229197-Delete-and-recover-docs`.
docs.capacities.io: `/reference/version-history`.
support.craft.do: `/en/account-and-subscription/storage-and-recovery/recovering-deleted-content` (fetched over **http**, not https).
help.remnote.com: `/en/articles/6301581-help-i-deleted-my-notes-or-they-ve-gone-missing`, `/en/articles/6301627-remnote-backups`.
Terms/robots for all of the above: not checked, unknown. No clauses held. Dependents: P2A, P2B, P2C, P2D-delta, P2D-remnote-recovery, G2-missing-only-comparison.

## 3. Clauses I actually hold, quoted

Each of these is a licensing or copyright statement, held verbatim from the URL given. None of them is a statement about permission to read the site, and I draw no such conclusion from any of them.

3.1 Moodle, `https://docs.moodle.org/en/About_Moodle`: "Moodle is provided freely as Open Source software, under the GNU General Public License."

3.2 Canvas, `https://raw.githubusercontent.com/instructure/canvas-lms/master/LICENSE`: "GNU AFFERO GENERAL PUBLIC LICENSE Version 3, 19 November 2007".

3.3 Habitica, `https://raw.githubusercontent.com/HabitRPG/habitica/develop/LICENSE`: "* Code is GPL v3 licensed: This Source Code is subject to the terms of the GNU General Public License, v. 3.0."

3.4 Brilliant, `https://brilliant.org/terms-of-use/`: content "are protected by copyrights, trademarks, service marks, patents, trade secrets or other proprietary rights and laws", and the user agrees not to "sell, license, rent, modify, distribute, copy, reproduce, transmit, publicly display, publicly perform, publish, adapt, edit or create derivative works from such materials or content".

No clause found for: Google Classroom (developers.google.com), Duolingo, Habitica's FAQ host, the fandom wiki, and every gap-2 vendor host listed in 2.10. For those the honest entry is **no clause found** or **unknown**, not "permitted".

## 4. Third-party media and article URLs in my ledgers

These appear in chunk ledgers but my held records do not establish whether they were fetched as pages or only observed inside another page's markup. Marked unknown deliberately.

- youtube.com embed URLs in chunk 02 (`/embed/<videoId>` and one concrete id, `ERG5DPp72VA`) - almost certainly observed in page markup as a live-background embed, not fetched as a page. Unknown whether any request was made.
- open.spotify.com (`/embed/playlist/<playlistId>`, `/playlist/37i9dQZF1DXcBWIGoYBM5M`) and w.soundcloud.com player URLs in chunk 03 - same status: embedded resources observed in markup, fetch status unknown.
- forms.gle (`/Ybu18SEYEQJevf4o6`) in chunks 03 and 06 - a submission form linked from the product; whether opened: unknown.
- learningwithangie.com (`/aesthetic-study-websites/`) in chunk 04 and clickup.com (`/blog/aesthetic-pomodoro-timers/`) in chunk 05 - third-party articles, likely fetched in a prior session as secondary sources; times and method not recorded, status unknown.

## 5. Failed fetches, exactly as recorded

| URL                                                       | Result                                                                    |
| --------------------------------------------------------- | ------------------------------------------------------------------------- |
| https://docs.moodle.org/en/License                        | no page content returned                                                  |
| https://canvas.instructure.com/doc/api/post_policies.html | no page content returned                                                  |
| https://brilliant.org/terms/                              | page not found                                                            |
| https://brilliant.org/terms-of-service/                   | page not found                                                            |
| https://habitica.fandom.com/wiki/Day_Start                | no page content returned                                                  |
| https://www.duolingo.com/help/what-are-leagues            | no page content returned                                                  |
| https://www.duolingo.com/help/what-is-a-streak-freeze     | no page content returned                                                  |
| https://www.duolingo.com/help/what-is-xp                  | only a generic site shell returned, no article body                       |
| https://www.duolingo.com/help/what-are-hearts             | only a generic site shell returned, no article body                       |
| https://blog.duolingo.com/duolingo-achievements/          | page not found                                                            |
| https://blog.duolingo.com/duolingo-battery/               | resolved to the Japanese edition of the Energy post, not the English post |

Two content gaps in A5/A6/A4 are downstream of these failures and are already marked [U] in those files: Canvas post policies (A2/A6), Moodle's dedicated License page (A1/A5 cite About_Moodle instead), and Duolingo's hearts article (G2 marks hearts detail unread).

Also recorded for accuracy: one earlier fetch of `https://docs.moodle.org/en/Restrict_access` returned a page whose body did not print in the truncated output I saw; that was **display truncation in my own output, not a failed fetch**, and the page was fetched again successfully.

## 6. Restricted zones named in the standing pause

The five paused zones are meta.discourse.org, zendesk.com, zotero.org, Elsevier/Mendeley, and literatureandlatte. My held records contain **no retrieval to any of those domains**, and I did not fetch them for this review.

One observation that needs the peer's judgment rather than mine: `help.coda.io/hc/en-us/articles/...` (fetched during P2C) is the URL shape of a Zendesk-hosted help centre, served on Coda's own subdomain. My records cannot tell me whether that host falls inside the zendesk.com pause. I am flagging it as an open question. I am **not** asserting a breach and **not** asserting compliance.

## 7. What this review cannot establish

- Retrieval times for anything before the 29 Nov 2026 window: the ledgers record dates, not times. Only the 29 Nov 2026, 01:25-01:33 EET window is timed from my own retrieval records.
- Fetch method for prior sessions: assumed automated unauthenticated page fetch, not recorded per call.
- robots.txt or terms status for any host except where section 3 quotes a clause: unknown, not "absent".
- Whether the third-party URLs in section 4 were fetched at all.
- Anything about permission: no source I hold states permission to read it, and none states a prohibition on reading it. Both directions are unestablished.

## 8. Statement of non-inference

This file records what was fetched, from where, and what text I hold. It does not conclude that any retrieval was permitted or prohibited, and it should not be read as either. Where the record is silent, the entry says unknown.
