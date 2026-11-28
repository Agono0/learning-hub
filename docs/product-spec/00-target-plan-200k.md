# Target plan: 200,000 lines of spec

Set by the product owner on 2026-11-29 (50,000, then 100,000 at 01:23, then 200,000 at 01:27). This file is a plan and a ledger. It does not count toward any unique total. Rules stay the same: real distinct entries with acceptance checkboxes, no padding, no templated filler, no copied AGPL code, honest counts.

## How lines are counted

- **Raw**: every markdown line under `docs/product-spec`, including verbatim research.
- **Own spec**: lines in the numbered area folders (02 to 15, plus index files), written by us.
- **Unique research**: research lines that carry source-specific deltas after the audits. Only bro's side can give this number, and it is always lower than the raw research count. Duplicate mechanics count once.
- The headline number we report is raw, with own spec and unique research beside it. We never present raw as unique.

## Snapshot at plan time

- Raw 22,991 lines, 147 files. Own spec about 5,750. Research about 17,200, of which 3,694 are Wonderspace files with no unique credit and about 1,700 are gap, audit and bookkeeping files with no feature credit.
- To reach 200,000 raw, about 177,000 more real lines are needed. Entries now use the full template in `00-entry-template.md` at about 30 to 45 lines each, so that is roughly 4,500 to 5,500 full entries. The old short entries would not reach 200k without padding. That volume is only honest if the feature space is that large. Where an area runs out of distinct features, we close it with a note and add a new area, rather than pad.

## Product list to research (widening)

Already covered: Obsidian, Notion, AppFlowy, Logseq, Anytype, Roam, Tana, Capacities, Craft, Heptabase, Coda, Airtable, AFFiNE, RemNote, Anki, Mochi, Quizlet, Brainscape, Memrise, Busuu, Duolingo, Khan Academy, Coursera, edX, Readwise, Wonderspace.

To add, by category:

- PKM and notes: Evernote, OneNote, Bear, Apple Notes, Google Keep, Joplin, Standard Notes, SiYuan, Trilium, Outline, Slite, Confluence, Amplenote, Reflect, Mem, Remnote competitors (Dendron, Foam), Zettlr, Notable, Simplenote, Notesnook, Capacities peers, Workflowy, Dynalist, Org-mode, Emacs Org-roam.
- Flashcards and SRS: Anki variants (AnkiDroid, AnkiMobile), Quizlet peers (Cram, StudyStack, Chegg Prep), Remnote, Orbit, Mnemosyne, SuperMemo, Memrise peers, Clozemaster, Lingq, Pimsleur, Babbel, Rosetta Stone, Drops, Lingodeer, Hello Chinese, Arabic apps (Arabic by Nemo, Madinah Arabic apps, Almaany dictionaries, Alif Baa apps), Kitsun, WaniKani, Bunpo.
- Study planners and exam prep: Notion study templates, Todoist, Forest, Focusmate, StudyBunny, Shovel, MyStudyLife, Quizlet Learn, UWorld, Magoosh, Khan test prep, Examtopics, Thanaweya Amma and Egyptian exam platforms (Nagwa, Edfa, Tutorials), Gulf and Levant platforms, Duolingo English Test, Kaplan, ProProfs.
- LMS and course tools: Moodle, Canvas, Blackboard, Google Classroom, Teachable, Thinkific, Kajabi, Udemy, Skillshare, Udacity, Masterclass, Open edX, Kolibri, Alison, FutureLearn, Edraak, Rwaq, Nafham.
- Whiteboard and canvas: Miro, FigJam, Excalidraw, tldraw, Milanote, Obsidian Canvas peers, Concepts.
- Task and project: Todoist, TickTick, Things, Asana, Linear, ClickUp, Trello, Basecamp, Height, Motion, Sunsama, Akiflow, Habitica, Notion Calendar, Fantastical, Cron.
- Reading and read-later: Pocket, Instapaper, Matter, Omnivore, Raindrop, Zotero, Readwise Reader, Kindle notes, Apple Books, Hypothesis, Perusall.
- Language learning: see flashcards list, plus Tandem, HelloTalk, iTalki, Speak, ELSA, Lingvist, Anki-for-languages tooling.
- Open-source alternatives: Joplin, SiYuan, Trilium, Outline, AppFlowy, AFFiNE, Logseq, Anytype, Standard Notes, Docmost, Focalboard, Vikunja, Super Productivity, Anki, Mnemosyne, Org mode, Foam, Dendron. License is checked per project before any idea is credited. AGPL and strong copyleft projects are ideas only.
- Mobile-first and Arabic-market: apps with strong mobile UX and Arabic or RTL support, including local education apps and super-apps. Each gets a note on RTL, Hijri and Arabic search support as observed, labeled unknown where not documented.

## Feature categories we still lack (new spec areas)

Each becomes a folder with entries and acceptance checkboxes. Line budgets are targets, not promises.

| Area                                                                 | Folder            | Target lines |
| -------------------------------------------------------------------- | ----------------- | -----------: |
| Editor and blocks                                                    | 02                |       14,000 |
| Databases, formulas, views                                           | 03                |       16,000 |
| Pages, workspace, navigation, search                                 | 04                |        9,000 |
| Linking, graph, canvas, whiteboard                                   | 05                |       10,000 |
| Page designer and layout                                             | 06                |        5,000 |
| Design systems and marketplace                                       | 07                |        5,000 |
| Ambient, focus, planner, habits                                      | 08                |       10,000 |
| Collaboration, comments, AI                                          | 09                |       12,000 |
| Learning: cards, SRS, courses, exams                                 | 10                |       20,000 |
| Permissions, security, privacy                                       | 11                |        7,000 |
| History, sync, offline                                               | 12                |        7,000 |
| Settings, i18n, RTL, Arabic, calendars, notifications, accessibility | 13                |        9,000 |
| Forms, sites, automations, integrations, API                         | 14                |        9,000 |
| Plans, admin, export, import                                         | 15                |        5,000 |
| Mobile, native, accessibility, performance                           | 16                |        8,000 |
| Capture: clipper, email-in, share extension, OCR, voice              | 17                |        6,000 |
| Reading, annotation, ink, PDF, EPUB, citations                       | 18                |        8,000 |
| Study planning and exam prep                                         | 19                |        7,000 |
| Courses and LMS: assessment, gradebook, completion, SCORM, LTI       | 20                |       12,000 |
| Social, groups, leagues, tutoring                                    | 21                |        5,000 |
| Observability, performance, testing, release                         | 22                |        5,000 |
| Brainstorm layer: original ideas (labeled original idea)             | 23                |        6,000 |
| Arabic-first and regional exam systems                               | 24                |        5,000 |
| Traceability and decision records                                    | 99 and decisions/ |        4,000 |
| Research (unique plus verbatim)                                      | research/         |         rest |

Rows 02 to 24 total about 205,000 own spec lines if every budget is filled. That is a stretch ceiling, and several budgets will be closed early with a note. If distinct features run out, the budget row is closed with a note and the shortfall is reported.

## Working rules for each batch

1. Pick an area, list real features from the research and the repo baseline, mark the baseline `[x]`, `[~]`, `[ ]` against packages and apps.
2. Write numbered entries with acceptance checkboxes and an edge case or failure mode where it exists.
3. Mark `[unverified]` where research does not back an entry.
4. No vendor numbers adopted as ours. Competitor behavior appears only with a citation to a research file.
5. Regenerate `99-traceability.md` each batch.
6. Report raw, own spec and unique research separately. #206 stays Draft, no main merge until the owner says.

## Bilingual rule

English is the canonical text. Arabic is a faithful translation of each English entry, kept in a mirrored `ar/` tree with the same relative paths and the same entry ids, so ids align and `diff` between a spec file and its `ar/` twin is easy. Ids, paths, code, table names and technical terms stay in English inside the Arabic. English and Arabic lines are counted separately and reported separately. `99-traceability.md` flags every file and entry not yet translated. Arabic is written after the English entry is stable, in batches, area by area. See `ar/README.md`.

## Target raised to 1M+ (Ag, WhatsApp, Nov 29 01:38)

The message says the minimum target for "features" is now 1M+. The unit is not stated. The plan keeps three separate numbers and never mixes them:

1. Raw markdown lines in docs/product-spec (includes verbatim research and bro's proposals).
2. Own spec lines in full-template entries (written by us, verified against the repo).
3. Distinct feature entries (one id per feature or sub-feature, deduplicated, no padding).

Honest state at 01:38: raw about 36k lines, own spec about 6.8k lines, about 360 entries in the full template. One million distinct features is not reachable by honest writing at this rate (a full-template entry is about 30 to 45 lines). If the unit is raw lines, 1M is a scale-up of about 28 times. If the unit is distinct features, no number of lines gets there without padding or templated filler, and that stays off the table.

Scaling plan, to be confirmed with Ag on the unit:

- More parallel writer lanes, one per area folder, each with the repo facts for its area, writing full-template entries only.
- Bro keeps producing sourced chunks and proposals. These count in raw and in their own labeled counts, not as own spec.
- A generator for structure is allowed only when each entry carries a distinct, checkable rule (for example per-field validation rules, per-block-type behaviors, per-setting entries). Entries that differ only by a name are not counted.
- Every report states the three numbers above plus the count of entries that passed a duplicate check.
