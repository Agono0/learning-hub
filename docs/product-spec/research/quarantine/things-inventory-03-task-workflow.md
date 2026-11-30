> QUARANTINED (Things Cloud scraping clause, 2026-11-29): no credit, no reuse, no retrieval. Provenance kept.

> EVIDENCE: Things, docs only. Mechanic comparisons against Todoist and TickTick are the author's. Credit only deltas.

# Family (d) chunk 3: Things (Cultured Code) — task workflow & recurrence mechanics

- Product: Things 3 by Cultured Code GmbH & Co. KG (Stuttgart, Germany). Apple-only (Mac, iPhone, iPad, Watch, Vision).
- License/terms: proprietary. Exact observed source: Things Cloud Terms of Service, https://culturedcode.com/terms/ (retrieved 2026-11-29). Verbatim license clause: "Cultured Code gives you a personal, non-assignable, non-exclusive, limited license to use the Software provided to you by Cultured Code as part of the Service. ... You may not (or permit anyone else to) copy, modify, rent, loan, distribute, sell, lease, sublicense, assign, grant a security interest in or otherwise transfer any right in any part of the Service or Software, nor may you reverse engineer, decompile, or otherwise attempt to extract the source code of the Software, unless expressly permitted or required by law." Not GPL/AGPL (no copyleft license text found on the pages fetched). Ideas/docs only; no code copying.
- Version pin: no version pin available; retrieved 2026-11-29. Release-specific facts below cite Things 3.23 (blog post dated 2026-08-19) where the source states a version.
- Testing: nothing in this chunk was tested by me. "Source-stated" = what the official page says; anything else is marked [U].
- Sources: official culturedcode.com support articles and blog only; exact URLs at the end of each section and in the source list at the bottom. All retrieved 2026-11-29.

## Dedup vs held prior chunks (same-family comparison, not boilerplate)

Prior chunks held and delivered by this agent: d1 (Todoist), d2 (TickTick).

| Mechanic           | Todoist (d1)                                | TickTick (d2)                                                   | Things (d3)                                                                                                                |
| ------------------ | ------------------------------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Recurrence         | NL due-date rules, regenerate on completion | repeat settings incl. from-completion, calendar view of repeats | template + generated copies; two patterns (after completion / regular); complete-early & Make Exception/Update Rule (3.23) |
| Subtasks           | real sub-tasks with own dates/assignees     | real sub-tasks                                                  | checklists only (no dates/assignees per item); projects/areas/headings for structure                                       |
| Priorities         | P1-P4 flags                                 | High/Medium/Low/None                                            | no priority field at all; tags are the official priority workflow                                                          |
| Reminders          | time & location reminders (plan-gated)      | multiple reminders per task, persistent options                 | one reminder per to-do, tied to start date only, never to deadlines; snooze presets                                        |
| NL dates           | English-centric NL everywhere               | NL in quick add                                                 | NL in When/Deadline pickers; 8 named languages; no Arabic                                                                  |
| Calendar           | calendar integration + calendar layout      | calendar view + subscription                                    | read-only Apple Calendar mirror, per device, no two-way, no to-do export to calendar                                       |
| Sharing/assignment | full collaboration, assignees               | shared lists, assignees                                         | none; deprecated Contacts never notifies the contact; delegation only via Mail to Things                                   |
| Capture            | quick add, email-to-task                    | quick add, email                                                | Quick Entry + Autofill, Share Sheet, paste-to-to-dos (100-row cap), Mail to Things (100 emails/24h)                        |
| Import/export      | CSV/template export                         | import from other apps                                          | import from Reminders/MS To Do; URL scheme + JSON; no CSV export found in the pages fetched                                |

Things overlaps d1/d2 on the family (recurrence, capture, reminders, calendar) but the model differs at the data level (start date vs due date; template+copies; no priority field; no collaboration), so the sections below stand as comparison material, not duplicates.

---

## 1. Date model: When (start date) vs Deadline, and the default lists

Source-stated behavior (https://culturedcode.com/things/support/articles/2803579/ and https://culturedcode.com/things/support/articles/4001304/):

- Every to-do belongs to exactly one default list: Today (with optional This Evening section), Upcoming, Anytime, Someday. Default lists cannot be renamed, removed, or reordered. Inbox and Logbook are also default lists (not date-based).
- The When field is a start date, not a due date: "a start date in Things merely indicates the day on which you want to begin work on a to-do." Setting a future When moves the item to Upcoming ("hibernation"); on that date it automatically moves to Today. Clearing When assigns the to-do to Anytime.
- The date picker offers shortcuts: Today, This Evening, Someday; picking a calendar date assigns Upcoming.
- Deadline is a separate field ("the date by which you must finish the to-do"). To-dos with a deadline but no start date stay active in Anytime; official guidance is to add a start date some days before the deadline if the work takes longer than a day.
- Today acts as a cross-app filter: any to-do whose start date, deadline, or repeating rule matches today appears there. This Evening moves items to a bottom section of Today.
- Special lists reachable via Quick Find: Tomorrow (next day's planned to-dos) and Deadlines (all items with a deadline, chronological).
- Upcoming shows the next 7 days individually at the top, then further dates; drag-and-drop onto a day changes the start date.
- Projects with a future start date disappear from the sidebar until that date. Anytime mirrors sidebar grouping (loose to-dos on top, then grouped by parent; empty parents hidden). Today items show in Anytime with a yellow star.
- Logbook archives completed/cancelled items indefinitely.

Parameters/fields per to-do (observed across articles): title, notes (Markdown-styled), checklist items, tags, When (start date), reminder time (attached to When), deadline, parent (project/area/heading), repeating rule. No duration field, no priority field, no assignee field.

Edge cases (source-stated): projects "disappearing" from the sidebar is expected hibernation behavior for future-dated or Someday projects (FAQ, https://culturedcode.com/things/support/articles/2967034/). No alphabetical sorting anywhere; manual drag ordering only (same FAQ).

### Proposed place in our app (design only, not from source)

- Data model: separate `start_on` (date) and `due_on` (date) columns rather than one overloaded due date; `evening: bool` for the This Evening split; `someday: bool` as a state orthogonal to dates.
- Screen: a Today screen computed as a query (start_on = today OR due_on = today OR repeat fires today), not a stored list, so no per-item daily migration job is needed.
- API needs: `PATCH /tasks/{id}` accepting start_on/due_on/evening/someday; a server rule that start_on arrival surfaces the task in Today queries.

Acceptance criteria (unexecuted): (a) a task with start_on tomorrow does not appear in Today today and does appear tomorrow; (b) clearing start_on leaves the task visible in the undated/active list; (c) a task with only due_on stays in the active list before the deadline.

## 2. Recurrence engine: templates, copies, two patterns

Source-stated behavior (https://culturedcode.com/things/support/articles/2803564/, https://culturedcode.com/things/support/articles/3743733/, blog https://culturedcode.com/things/blog/2026/08/repeating-to-dos-refined/ for 3.23 changes):

- Architecture: every repeating to-do or project is backed by a template holding the rule plus title, notes, tags, checklist. Each occurrence is a copy generated from the template. Editing a copy does not propagate; only template edits affect future copies. Generated copies show a grey repeat icon (3.23).
- Two patterns:
  - After completion: next copy is scheduled N days/weeks/months/years after the current copy is completed. If you complete late, the interval re-anchors to the actual completion date ("the repeating pattern adapts... to ensure the duration between repeats stays the same"). First copy appears in Today immediately; to start later you reschedule that first copy.
  - Regular (daily/weekly/monthly/yearly): a new copy is created on schedule whether or not the previous copy was completed. Weekly/monthly/yearly patterns allow selecting exact days (e.g. Mon-Fri only, every 3rd Tuesday). Regular patterns support an end date; after-completion patterns do not.
- Selected-days rules: for weekly/monthly/yearly, add multiple days via the pattern dialog (e.g. only weekdays; every 3rd Tuesday of the month).
- Repeating projects: a whole project can repeat (after completion or regularly); the project itself is the template. A to-do inside a repeating project cannot have its own repeat rule.
- Deadlines on repeats: template option "Add deadlines" sets the deadline to the repeat day; a "days earlier" number moves the to-do's appearance earlier (example in source: repeat on the 15th, days earlier = 5, to-do appears on the 10th with deadline on the 15th).
- Template operations: Edit Rule, Create Next Copy (spawn the next occurrence early to work on it ahead of time), Show Previous Copy, Pause (stop generating until resumed), Resume, Stop (template becomes a regular to-do). Pause/resume/stop work on multi-selections; rule edits do not.
- Repeating list (via Quick Find "repeating"): groups loose items first, then items under their project/area; sorted by next occurrence, soonest first; paused/waiting templates at the bottom.
- 3.23 (2026-08-19) changes: repeating to-dos have a normal checkbox and can be completed before they reach Today (next copy scheduled per the existing rule); rescheduling a regular-schedule copy prompts Make Exception (move only this copy) vs Update Rule (all future copies follow the new date); after-completion items move with no prompt; all copies show the grey repeat icon; pause/resume/stop became batch operations. 3.23 requires macOS 13.3 / iOS & iPadOS 16.4 / watchOS 9.1 / visionOS 26.

Edge cases (source-stated):

- Daily fixed-schedule items stack: miss a day and multiple copies accumulate in Today.
- Checklist items inside a template cannot be checked off; only inside a generated copy.
- A to-do that is already a copy cannot be made repeating (the Repeat menu option is hidden); a to-do inside a repeating project cannot repeat independently.
- Completing early: check off the template or scheduled copy in Upcoming.
- "My changes don't stick" = user edited a copy instead of the template (documented FAQ).

### Proposed place in our app (design only)

- Data model: `repeat_templates` table (rule JSON: kind=after_completion|regular, interval, unit, days[], ends_on, deadline_offset_days) separate from `tasks`; each generated task stores `template_id` and `occurrence_of` date. Never copy-edit back into the template.
- Screen: a Repeating management list sorted by next occurrence with pause/resume/stop batch actions; reschedule dialog offering exception vs rule-update only for regular rules.
- API needs: `POST /repeat_templates`, `POST /repeat_templates/{id}/pause|resume|stop`, `POST /repeat_templates/{id}/spawn-next`; a scheduler job that materializes copies.

Acceptance criteria (unexecuted): (a) after-completion rule re-anchors to actual completion date; (b) regular rule generates a copy even if the previous is incomplete; (c) pausing a template produces no new copies until resumed; (d) exception move leaves the rule unchanged; (e) deadline_offset_days shifts appearance, not the deadline.

## 3. Reminders

Source-stated (https://culturedcode.com/things/support/articles/2803585/):

- A reminder is set via When and reminds you to start a task: it is attached to a start date. "Reminders can only be attached to start dates, not deadlines" (NL article). Deadlines cannot have reminders at all (Q&A: "Can deadlines have a reminder? No, not at this time.").
- Not persistent: "Reminders are not alarms. They won't keep 'ringing' after the initial notification."
- Snooze presets: 15 minutes, 1 hour, 3 hours, or until the next day.
- One reminder time per to-do [U: the article describes setting "a reminder"; no multiple-reminder UI is described in the pages fetched].
- Cannot sort to-dos by reminder time; cannot customize notification sound (both Q&A "No, not at this time").
- Fastest entry is NL ("tomorrow at 2pm"); manual entry via + Add Reminder inside the to-do or ⌘ Cmd S.

### Proposed place in our app (design only)

- Data model: `remind_at` timestamp nullable on task, valid only when start_on is set (enforce in API, not just UI).
- Notification layer: single push at remind_at with snooze actions 15m/1h/3h/next-day.

Acceptance criteria (unexecuted): (a) API rejects remind_at without start_on and on deadline-only tasks; (b) snooze reschedules the notification exactly once per selection.

## 4. Natural language input

Source-stated (https://culturedcode.com/things/support/articles/9780167/):

- NL sets start dates, reminders, deadlines inside the When and Deadline pickers (⌘ Cmd S; deadline ⇧ Shift ⌘ Cmd D). On iPhone/iPad/Vision, deadline NL requires a hardware keyboard; When/Reminder NL works on all platforms.
- Supported languages, verbatim list from source: "English, German, French, Italian, Spanish, Russian, Chinese, and Japanese." Arabic is not in this list (observed on the page).
- Abbreviated input is supported ("you don't need to completely spell out words").
- Documented grammar examples (source table): `tod…` → Today; relative dates (tomorrow, Monday, next week); `10-3` → October 3 (region-dependent date format); `10-3 9` → 9AM/PM on Oct 3; `2p` → 2PM reminder; `17d` → 17 days from today (w/mo/y for weeks/months/years); `17d from jul9` or `jul9 + 17d` → offset from a named date; `wed jul…` → pick any Wednesday in July from suggestions; `3rd wed jul…` → third Wednesday in July; `3rd wed jul 2026`; `last fri jul…`.
- Reminders can only be attached to start dates, not deadlines (constraint enforced by the parser's context).

### Proposed place in our app (design only)

- One shared date-parsing service used by quick add, When picker, and API; return structured {date, time?, kind: start|deadline} so reminders-from-NL only attach to start dates.
- Grammar to support at minimum: relative days, ordinal-weekday-of-month ("3rd wed jul"), offsets ("17d from jul9"), region-aware numeric dates.

Acceptance criteria (unexecuted): parser passes the source's example table verbatim for English; `17d from jul9` and `jul9 + 17d` produce identical results.

## 5. Checklists, notes, and structure (subtask model)

Source-stated (https://culturedcode.com/things/support/articles/4438545/, https://culturedcode.com/things/support/articles/2803569/, https://culturedcode.com/things/support/articles/2803581/):

- Checklists are the only sub-item type: items inside a to-do with checkboxes. No per-item dates, reminders, tags, or assignees described anywhere in the pages fetched. Structure above the to-do: headings inside projects; projects inside areas.
- Notes support Markdown: **bold**, _italic_, ::highlight::, # Headings; the syntax characters stay visible (Q&A: syntax cannot be hidden). Bullets: `-`, `*`, `+`, `•`, `1.`; indent with Space at line start or ⌘ Cmd ]. Styling does not render in to-do titles or project/area names (deliberate, to keep lists tidy).
- No attachments of any kind ("Images, or attachments of any kind, are not supported at this time"); workaround is pasting a cloud URL. No text color; links always shown full-length.
- Find in Text searches within one note (Mac: also Find & Replace; iPhone/iPad: notes of to-dos only, no replace).
- Paste-to-structure (capture article): pasting multi-line text into a list creates one to-do per row; pasting into a Title field makes row 1 the title and cascades the rest into notes; pasting into a Checklist field makes one checklist item per row. Bullet prefixes are stripped. Hard cap: 100 rows per paste operation (anti-accident measure).
- Templates (no built-in template feature; official workaround): keep a project/to-do in Someday tagged "Template", duplicate when needed; dates do not adjust on duplication; an official Apple Shortcut duplicates a template project into Today.

### Proposed place in our app (design only)

- Data model: checklist as ordered child rows of a task (no task fields), distinct from real sub-tasks; decide explicitly which of the two (or both) our app needs, since Things survives with checklists + headings instead of sub-tasks.
- Paste parser: split on newlines, strip bullet prefixes, cap at 100 rows, cascade overflow into notes when pasting into a title.

Acceptance criteria (unexecuted): pasting 101 rows is rejected or truncated at 100 with a notice; pasting "- a\n- b" into a checklist yields two clean items.

## 6. Priorities via tags (no priority field)

Source-stated (https://culturedcode.com/things/support/articles/3289315/, https://culturedcode.com/things/support/articles/2803581/):

- Things has no priority levels. The official priority workflow is tags: recommended to start with a single Important tag ("a simpler workflow... you don't have to constantly evaluate where to-dos fall on a subjective scale of importance"); manual drag ordering inside Today is the other prioritization mechanism.
- Tag mechanics: predefined starter tags (Home, Office, Errand, Important, Pending); free creation; tags can be nested/grouped (drop one tag on another); per-tag keyboard shortcuts; Tag Picker (⇧ Shift ⌘ Cmd T); drag-and-drop tagging; multi-select batch tagging.
- Tag inheritance: tagging a project or area applies the tag to all items inside; inherited tags are not displayed on the item itself but match filters and search.
- Filtering: a filter bar per list offers only tags actually used in that list; multi-tag filter is AND ("to-dos that contain all of the tags"); clearing returns the full list.
- Tag lists: Quick Find for a tag name jumps to a dedicated list of everything carrying that tag, grouped by parent list; widgets can pin a tag-filtered view.

### Proposed place in our app (design only)

- Decide: explicit priority field (d1/d2 model) vs tag-only (Things model). If tags: support parent-tag inheritance in filter queries, per-list tag filter bars limited to tags present in that list, and AND semantics for multi-tag filters.

Acceptance criteria (unexecuted): inherited tag matches filter/search but is visually distinguishable from direct tags; multi-tag filter returns only items matching all selected tags.

## 7. Capture: Quick Entry, Share Sheet, paste, Mail to Things, Shortcuts, URL scheme

Source-stated (https://culturedcode.com/things/support/articles/2803569/, https://culturedcode.com/things/support/articles/2908262/, https://culturedcode.com/things/support/articles/2803573/):

- Quick Entry with Autofill (Mac only): global entry from any app; Autofill grabs a link to the current website, email, or file so the to-do links back to the source; can file directly into lists and under headings.
- Share Sheet (OS share extension): plain text and links only; unsupported content (photos, PDFs) makes the OS omit Things from the share menu. Sharing a Finder file stores a link to the local path, not the file.
- Drag & drop from Mail, Safari, Finder, Messages, Maps; plain text only.
- Paste rules: see section 5 (100-row cap, bullet stripping, title/checklist cascade).
- Mail to Things: enable in Things Cloud settings; generates a private unique `@things.email` address; email subject becomes the to-do title, body becomes the note; lands in Inbox with a link back to the original email (when forwarded from iPhone). Hard limits (verbatim from source): emails longer than 4,000 characters are truncated; plain text only (formatting lost "unless it is Markdown"); attachments ignored; no way to set tags or any metadata via email; maximum 100 emails per rolling 24-hour period, excess emails permanently discarded, and "the sender receives no confirmation that an email has been processed or discarded". Disabling and re-enabling rotates the address; the old address stops working immediately. Suggested delegation path: give the address to a trusted partner so they can create to-dos in your Inbox.
- Import to Inbox: Things can display and import items from Apple Reminders and Microsoft To Do.
- Apple Shortcuts: documented actions plus a gallery (e.g. Duplicate Template Project).
- URL scheme (things:///): commands add, add-project, update, update-project, show, search, version, json, add-json. add accepts title, notes, when, deadline, tags, checklist-items, list-id etc.; update requires an auth token; add-json imports a batch of items from a JSON payload (developer-oriented). This is the supported integration surface; there is no public REST API (FAQ: "Things does not provide a public API at this time"), and the FAQ warns against third-party apps that read the database or Things Cloud directly (names Amie as unsafe, with data-loss reports).

### Proposed place in our app (design only)

- Inbound-email capture service: per-user private addresses, subject→title/body→note mapping, rolling rate limit with silent-drop policy made explicit in the UI, Markdown kept, attachments rejected with a stated rule.
- Deep-link/URL API as a low-cost integration surface before a full REST API.

Acceptance criteria (unexecuted): 101st email in 24h is discarded and the counter rolls; a 4,001-character body is stored truncated at 4,000; address rotation invalidates the old address immediately.

## 8. Calendar integration (read-only mirror)

Source-stated (https://culturedcode.com/things/support/articles/2803583/):

- Connects to Apple Calendar only; Google/Exchange/Outlook events must first sync into Apple Calendar. Events appear at the top of Today and inline in Upcoming.
- Display only, mirrored locally per device: "We don't sync your calendar data, we only display it locally. That's why you have to enable calendar integration on each device separately."
- No export: "you can't send to-dos from Things to Apple Calendar" (official workaround: an Apple Shortcut to block time).
- Widgets cannot show calendar events (technical limitation stated).

### Proposed place in our app (design only)

- A read-only calendar lane inside Today/Upcoming, kept clearly separate from tasks (no two-way sync in v1); per-device or per-account toggle.

Acceptance criteria (unexecuted): toggling a calendar off removes its events from Today without touching tasks; tasks never write back to the calendar source.

## 9. Sharing, assignment, collaboration

Source-stated (https://culturedcode.com/things/support/articles/2803571/):

- The Contacts feature (assign a to-do to a contact's list, Mac only) is deprecated: "this feature will be deprecated in a future release. We recommend using Tags for contacts' names instead." Critically: "assigning a to-do to a contact in Things does not send that person any information – only you can see what to-dos you've assigned to them."
- No shared lists, real-time collaboration, comments, or assignees are described in any of the pages fetched (support index https://culturedcode.com/things/support/, FAQ 2967034, capture article 2803569, tags article 2803581). The only delegation path found is Mail to Things (section 7). Family Sharing mentioned on the support site (article 9450433) concerns App Store purchase sharing, not list sharing.
- No public API (FAQ, section 7).

### Proposed place in our app (design only)

- If our app needs assignment, Things shows the minimal viable version (a name label with zero notification) and its failure mode (deprecated in favor of tags); a real assignment feature needs notifications, which Things deliberately avoids.

Acceptance criteria (unexecuted): none proposed beyond noting the deliberate single-user scope.

## 10. Arabic / RTL / i18n observations

- Observed: NL input language list is English, German, French, Italian, Spanish, Russian, Chinese, Japanese (https://culturedcode.com/things/support/articles/9780167/) — Arabic is absent from this list (observed on the page).
- Observed: notes-article keyboard shortcuts "are localized" per keyboard language (4438545); no Arabic-specific note on the pages fetched.
- RTL layout, Arabic UI localization, Arabic search, Hijri calendar: unknown — not found in the pages fetched (support index, FAQ, NL article). [U]

---

## Source list (all retrieved 2026-11-29)

1. https://culturedcode.com/terms/ — Things Cloud Terms of Service (license clause)
2. https://culturedcode.com/things/support/ — support index
3. https://culturedcode.com/things/support/articles/2803564/ — Using Repeating To-Dos
4. https://culturedcode.com/things/support/articles/3743733/ — Choosing a Repeat Pattern
5. https://culturedcode.com/things/blog/2026/08/repeating-to-dos-refined/ — Things 3.23 blog
6. https://culturedcode.com/things/support/articles/2803579/ — Scheduling To-Dos in Things
7. https://culturedcode.com/things/support/articles/2803585/ — Setting a Reminder
8. https://culturedcode.com/things/support/articles/9780167/ — Using Natural Language Input
9. https://culturedcode.com/things/support/articles/2693493/ — How to Work With Templates
10. https://culturedcode.com/things/support/articles/4438545/ — Writing Notes in Things
11. https://culturedcode.com/things/support/articles/2803569/ — Adding To-Dos From Other Apps
12. https://culturedcode.com/things/support/articles/2908262/ — Using Mail to Things
13. https://culturedcode.com/things/support/articles/2803573/ — Things URL Scheme
14. https://culturedcode.com/things/support/articles/2803583/ — Connecting Your Calendars
15. https://culturedcode.com/things/support/articles/2967034/ — Frequently Asked Questions
16. https://culturedcode.com/things/support/articles/4001304/ — Today, Upcoming, Anytime, Someday in depth
17. https://culturedcode.com/things/support/articles/3289315/ — How to Prioritize To-Dos in Things
18. https://culturedcode.com/things/support/articles/2803581/ — Using Tags
19. https://culturedcode.com/things/support/articles/2803571/ — Using Contacts (deprecated assignment)
20. https://culturedcode.com/things/support/articles/9450433/ — "This App is No Longer Shared With You" (purchase sharing, not list sharing)
