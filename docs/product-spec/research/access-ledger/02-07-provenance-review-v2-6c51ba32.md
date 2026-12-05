> ZERO CREDIT access ledger from bro. Evidence of retrieval, not permission.

# Chunk 07 — Provenance and retrieval-safety review (v2, capability-level wording)

Scope: internal review of documentation retrieval for the learning-hub planning/scheduling lane.
Basis: records I already hold from this work. **No new retrieval was made to produce this file.** Where something was not recorded, it says unknown.
Wording: retrieval is described at capability level only — what kind of access happened, when, to which URL, with what result, and what evidence exists. Nothing here infers a violation, and nothing here infers permission.

## 1. Method, in one place

- Every page retrieval in this lane was an **automated unauthenticated page fetch**: a plain HTTP GET returning the page as readable text. No cookies, no session, no account, no browser, no form submission, no JavaScript execution.
- Discovery used a **public search-index query** returning titles, URLs and short excerpts. A search result is **not** a retrieval. Where an excerpt raised a question, I either retrieved the official page or marked the point [U]. No search excerpt is used as evidence in any chunk.
- **robots.txt was not checked for any domain in this lane.** For every domain the honest answer is "robots: unknown, not checked".
- Site terms were retrieved for two domains (Sunsama, Motion), attempted for a third (Notion), and not touched for Google, GitHub, or any help-center host.
- No retrieval was made from meta.discourse.org, zendesk.com, zotero.org, elsevier.com, mendeley.com or literatureandlatte.com. Those existing pauses were not crossed at any point in this lane.

## 2. Per-domain summary

| Domain                    | Chunks depending on it                                              | Retrievals                                                      | Terms check                                                      | Timing vs artifact                                                   | Clause held                             | robots  |
| ------------------------- | ------------------------------------------------------------------- | --------------------------------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------- | --------------------------------------- | ------- |
| help.sunsama.com          | 01, 06                                                              | 11 (1 failed, 1 empty)                                          | not checked (no terms page on that host retrieved)               | unknown                                                              | no clause found                         | unknown |
| www.sunsama.com           | 01, 06                                                              | 2 (1 empty)                                                     | **checked, after research began, before the artifact was final** | terms retrieved 01:30; chunk 01 first delivered 01:28, amended later | yes, quoted in §3                       | unknown |
| www.usemotion.com         | 02, 06                                                              | 16 help pages + 2 terms URLs (1 empty)                          | **checked, after chunk 02 was delivered**                        | terms retrieved 01:30; chunk 02 delivered 01:29                      | yes, quoted in §3                       | unknown |
| docs.usemotion.com        | 02                                                                  | 6 (all returned an application shell, no documentation content) | not checked                                                      | n/a                                                                  | no clause found                         | unknown |
| www.notion.com            | 03, 06                                                              | 12 help pages, 1 product page, 1 terms page, 1 Arabic help page | **attempted, no readable licence text returned**                 | terms attempted 01:30, before chunk 03 was delivered at 01:31        | no clause found (page returned no text) | unknown |
| support.google.com        | 04, 06                                                              | 11 answer pages (2 empty, 1 failed)                             | **not checked**                                                  | n/a                                                                  | unknown                                 | unknown |
| developers.google.com     | 05, 06                                                              | 5 API documentation pages (1 empty)                             | **not checked**                                                  | n/a                                                                  | unknown                                 | unknown |
| raw.githubusercontent.com | no chunk evidence; used only to ground the app-side design sections | 1                                                               | not checked                                                      | n/a                                                                  | no clause found                         | unknown |
| github.com                | no chunk evidence; same purpose                                     | 1 (empty)                                                       | not checked                                                      | n/a                                                                  | no clause found                         | unknown |
| api.github.com            | none (returned nothing)                                             | 1 (empty)                                                       | not checked                                                      | n/a                                                                  | no clause found                         | unknown |

## 3. Exact restriction clauses held

**www.sunsama.com** — `https://www.sunsama.com/terms`, section "Intellectual Property Rights", retrieved 2026-11-29 01:30 EET. Quoted: "the Website and its entire contents, features, and functionality ... are owned by the Company, its licensors, or other providers of such material and are protected by United States and international copyright, trademark, patent, trade secret, and other intellectual property or proprietary rights laws", with the only permitted copy being "one copy of a reasonable number of pages of the Website for your own personal, non-commercial use".

**www.usemotion.com** — `https://www.usemotion.com/terms`, section "1.2 Limited License", retrieved 2026-11-29 01:30 EET. Quoted: "you are hereby granted a non-exclusive, limited, non-transferable, and freely revocable license to use the Service, only for your personal or internal (as applicable), noncommercial use, strictly as permitted by the features of the Service". The same terms prohibit "copying, distributing, or disclosing any part of the Service in any medium".

**www.notion.com** — `https://www.notion.com/terms` retrieved 2026-11-29 01:30 EET and returned no readable licence text. Recorded as **no clause found**, not as permission and not as restriction.

**support.google.com, developers.google.com, github.com, raw.githubusercontent.com, api.github.com, help.sunsama.com, docs.usemotion.com** — **unknown**. No terms or robots page was retrieved for these in this lane, so no clause text is held for them at all.

## 4. Exact URLs retrieved, per chunk

All times EET, 2026-11-29. "empty" = the response contained a page shell or blank body; "failed" = the retrieval returned an error with no page content.

### Chunk 01 — Sunsama (01:27 to 01:28)

help.sunsama.com:

1. /docs/usage-guides/daily-planning/ (01:27)
2. /docs/usage-guides/timeboxing/ (01:27)
3. /docs/getting-started/basics/daily-planning-the-basics/ (01:27)
4. /docs/integrations/calendar/ (01:27)
5. /docs/usage-guides/tasks/planned-and-actual-times/ (01:27, empty on first attempt; retried 01:27, succeeded)
6. /docs/usage-guides/timeboxing/timeboxing-auto-scheduling/ (01:28)
7. /docs/usage-guides/timeboxing/auto-rescheduling/ (01:28, returned the help home page, no article)
8. /docs/usage-guides/daily-highlights/ (01:28)
9. /docs/usage-guides/tasks/recurring-tasks/ (01:28)
10. /docs/settings/user-settings/ (01:28)
11. /sitemap.xml (01:27, 418 bytes, no article URLs)

www.sunsama.com: /terms (01:30, quoted above); /terms-of-service (01:30, empty).

### Chunk 02 — Motion (01:28 to 01:29)

www.usemotion.com help pages:

1. /help/time-management/auto-scheduling/auto-scheduling-how-to-guide
2. /help/time-management/auto-scheduling/reference-auto-scheduling/scheduling-models-uni-and-bi-directional-sync
3. /help/project-management/task/reference-tasks/free-vs-busy-tasks-in-motion
4. /help/project-management/meeting-events/reference-meeting-events/conflicts-and-overrides
5. /help/time-management/all-things-calendars/all-things-calendars-how-to-guide
6. /help/time-management/auto-scheduling/reference-auto-scheduling/what-auto-scheduling-considers
7. /help/time-management/auto-scheduling/reference-auto-scheduling/how-auto-scheduling-works-behind-the-scenes
8. /help/project-management/task/task-scheduling-faq
9. /help/project-management/task/reference-tasks/recurring-task-cadences
10. /help/project-management/task/reference-tasks/task-states-and-task-types
11. /help/project-management/task
12. /help/project-management/task/reference-tasks/troubleshooting-why-tasks-arent-scheduling-as-expected
13. /help/time-management/all-things-calendars/reference-all-things-calendars/all-things-google
14. /help/getting-started/display-options
15. /help/time-management/booking-links/concept-booking-links
16. /help/settings/integrations/integrations-how-to-guide
17. /help/getting-started/mobile-app
18. /help/sitemap.md (01:29, contained no article URLs)

www.usemotion.com terms: /terms (01:30, quoted above); /legal/terms (01:30, empty).

docs.usemotion.com: / (01:29), /llms.txt (01:29), /api-reference (01:29), /api-reference/tasks (01:29), /openapi.json (01:29), /sitemap.xml (01:29). All six returned the same client-rendered landing shell; no API schema was obtained.

### Chunk 03 — Notion Calendar (01:30 to 01:31)

www.notion.com:

1. /help/guides/getting-started-with-notion-calendar
2. /help/notion-calendar-settings
3. /help/availability-blocking-and-time-zones (empty on first attempt, succeeded on retry)
4. /help/manage-your-calendars-and-events
5. /help/time-zones
6. /help/notion-calendar-connections
7. /help/use-notion-calendar-with-notion
8. /help/calendars
9. /help/change-your-language
10. /ar/help/change-your-language
11. /product/calendar
12. /terms (01:30, empty)

### Chunk 04 — Google Calendar product documentation (01:31)

support.google.com/calendar:

1. /answer/11190973 (focus time)
2. /answer/7638168 (working hours; retrieved twice, both times the Android variant)
3. /answer/10729749 (appointment schedule)
4. /answer/11423292 (empty body)
5. /answer/10733297 (share appointment schedule)
6. /answer/16287038 (premium features)
7. /answer/13748650 (alternate calendars)
8. /answer/50640 (language)
9. /answer/37115 (recurring events)
10. /answer/6101541 (screen reader; empty first attempt, succeeded on retry)
11. /answer/12132599 (repeating tasks)
12. /answer/6084644 (calendar settings)

support.google.com/accounts: /answer/32047 (language on the web).

Failed: /calendar/answer/3718891 (retrieval error, no page content returned; nothing from it used).

### Chunk 05 — Google Calendar API documentation (01:32)

developers.google.com:

1. /workspace/calendar/api/guides/recurringevents
2. /workspace/calendar/api/concepts/events-calendars
3. /workspace/calendar/api/guides/event-types
4. /workspace/calendar/api/v3/reference/freebusy/query (empty body)
5. /workspace/calendar/api/v3/reference/events

### Chunk 06 — Synthesis (no retrieval)

No retrieval. It restates chunks 01 to 05 only.

### Non-evidence reads (grounding for the app-side design sections)

- raw.githubusercontent.com/Agono0/learning-hub/main/README.md (01:27) — retrieved to ground the app-side design sections. Not used as evidence about any product.
- github.com/Agono0/learning-hub (01:27, empty) and api.github.com/repos/Agono0/learning-hub/contents/docs (01:27, no content). Neither returned usable content. No repository content was written, cloned or executed at any point.

## 5. Domains that appeared only as search-result excerpts

These appeared only inside public search-index excerpts and were never retrieved: adawatly.com, apps.apple.com, techsoma.me, 21notion.com, reddit.com, github.com (other repositories), opensunsama.com, dupple.com, caltimate.com, zapier.com, itechguides.com, novacal.io, helpcompare.com, community.thomasjfrank.com, super.so, tiswa.app, grasppy.com, dev.to, linkedin.com, medium.com, kibtar.com.

None of their content is cited in any chunk. Two points where an excerpt prompted a line of inquiry: that Notion supports Arabic with RTL, and that an Open Sunsama clone exists under a non-commercial licence. For the first I retrieved the official Notion help pages and cited those. For the second I read no code; chunk 01 states that a clone exists under a non-commercial licence and that its source was not read, and labels the basis.

## 6. Timing honesty

- **Sunsama:** research and drafting came first; the terms page was retrieved at 01:30, after chunk 01 had been delivered at 01:28. The licence line was amended afterwards and the file resent. The terms check was **after** the first delivery, not before retrieval.
- **Motion:** same shape. Terms retrieved 01:30; chunk 02 delivered 01:29. Checked **after** delivery, then amended and resent.
- **Notion Calendar:** terms attempted at 01:30, **before** chunk 03 was delivered at 01:31. It returned no readable text.
- **Google (both chunks):** no terms check at all, before or after. Unknown.
- **robots.txt:** never checked, on any domain, at any time.

## 7. Artifact-to-domain dependency

| Artifact                  | Depends on                                                                   | Lines (own wc -l) |
| ------------------------- | ---------------------------------------------------------------------------- | ----------------- |
| 01-sunsama.md             | help.sunsama.com, www.sunsama.com/terms                                      | 303               |
| 02-motion.md              | www.usemotion.com (help + terms), docs.usemotion.com (attempted, no content) | 251               |
| 03-notion-calendar.md     | www.notion.com (help, product page, terms attempt)                           | 218               |
| 04-google-calendar.md     | support.google.com (calendar + accounts)                                     | 210               |
| 05-google-calendar-api.md | developers.google.com                                                        | 156               |
| 06-synthesis.md           | none (restates 01 to 05)                                                     | 91                |

## 8. Open unknowns, stated as unknowns

1. robots.txt status for all nine domains: unknown, never checked.
2. Terms for support.google.com, developers.google.com, github.com, raw.githubusercontent.com, api.github.com, help.sunsama.com, docs.usemotion.com: unknown, no clause held.
3. Notion terms: the page returned no readable text, so whether a relevant clause exists is unknown.
4. Whether any help-centre page carries its own reuse restriction separate from the corporate terms: unknown, not checked.
5. Whether the terms linked from the footer of each Google help page would add restrictions beyond the API terms: unknown, not read.
