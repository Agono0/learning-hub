# Target plan: 100,000 lines of spec

Set by the product owner on 2026-11-29 01:23 (raised from 50,000). This file is a plan and a ledger. It does not count toward any unique total. Rules stay the same: real distinct entries with acceptance checkboxes, no padding, no templated filler, no copied AGPL code, honest counts.

## How lines are counted

- **Raw**: every markdown line under `docs/product-spec`, including verbatim research.
- **Own spec**: lines in the numbered area folders (02 to 15, plus index files), written by us.
- **Unique research**: research lines that carry source-specific deltas after the audits. Only bro's side can give this number, and it is always lower than the raw research count. Duplicate mechanics count once.
- The headline number we report is raw, with own spec and unique research beside it. We never present raw as unique.

## Snapshot at plan time

- Raw 22,991 lines, 147 files. Own spec about 5,750. Research about 17,200, of which 3,694 are Wonderspace files with no unique credit and about 1,700 are gap, audit and bookkeeping files with no feature credit.
- To reach 100,000 raw, about 77,000 more real lines are needed. At about 8 lines per numbered entry with acceptance checkboxes, that is roughly 9,500 entries. That volume is only honest if the feature space is that large. Where an area runs out of distinct features, we stop writing it and say so, rather than pad.

## Product list to research (widening)

Already covered: Obsidian, Notion, AppFlowy, Logseq, Anytype, Roam, Tana, Capacities, Craft, Heptabase, Coda, Airtable, AFFiNE, RemNote, Anki, Mochi, Quizlet, Brainscape, Memrise, Busuu, Duolingo, Khan Academy, Coursera, edX, Readwise, Wonderspace.

To add, by category:

- PKM and notes: Evernote, OneNote, Bear, Apple Notes, Google Keep, Joplin, Standard Notes, SiYuan, Trilium, Outline, Slite, Confluence, Amplenote, Reflect, Mem, Remnote competitors (Dendron, Foam), Zettlr, Notable, Simplenote, Notesnook, Capacities peers, Workflowy, Dynalist, Org-mode, Emacs Org-roam.
- Flashcards and SRS: Anki variants (AnkiDroid, AnkiMobile), Quizlet peers (Cram, StudyStack, Chegg Prep), Remnote, Orbit, Mnemosyne, SuperMemo, Memrise peers, Clozemaster, Lingq, Pimsleur, Babbel, Rosetta Stone, Drops, Lingodeer, Hello Chinese, Arabic apps (Arabic by Nemo, Madinah Arabic apps, Almaany dictionaries, Alif Baa apps), Kitsun, WaniKani, Bunpo.
- Study planners and exam prep: Notion study templates, Todoist, Forest, Focusmate, StudyBunny, Shovel, MyStudyLife, Quizlet Learn, UWorld, Magoosh, Khan test prep, Examtopics, Thanaweya Amma and Egyptian exam platforms (Nagwa, Edfa, Tutorials), Gulf and Levant platforms, Duolingo English Test, Kaplan, ProProfs.
- LMS and course tools: Moodle, Canvas, Blackboard, Google Classroom, Teachable, Thinkific, Kajabi, Udemy, Skillshare, Udacity, Masterclass, Open edX, Kolibri, Alison, FutureLearn, Edraak, Rwaq, Nafham.
- Whiteboard and canvas: Miro, FigJam, Excalidraw, tldraw, Milanote, Obsidian Canvas peers, Muse, Concepts.
- Task and project: Todoist, TickTick, Things, Asana, Linear, ClickUp, Trello, Basecamp, Height, Motion, Sunsama, Akiflow, Habitica, Notion Calendar, Fantastical, Cron.
- Reading and read-later: Pocket, Instapaper, Matter, Omnivore, Raindrop, Zotero, Readwise Reader, Kindle notes, Apple Books, Hypothesis, Perusall.
- Language learning: see flashcards list, plus Tandem, HelloTalk, iTalki, Speak, ELSA, Lingvist, Anki-for-languages tooling.
- Open-source alternatives: Joplin, SiYuan, Trilium, Outline, AppFlowy, AFFiNE, Logseq, Anytype, Standard Notes, Docmost, Focalboard, Vikunja, Super Productivity, Anki, Mnemosyne, Org mode, Foam, Dendron. License is checked per project before any idea is credited. AGPL and strong copyleft projects are ideas only.
- Mobile-first and Arabic-market: apps with strong mobile UX and Arabic or RTL support, including local education apps and super-apps. Each gets a note on RTL, Hijri and Arabic search support as observed, labeled unknown where not documented.

## Feature categories we still lack (new spec areas)

Each becomes a folder with entries and acceptance checkboxes. Line budgets are targets, not promises.

| Area                                                    | Folder            | Target lines |
| ------------------------------------------------------- | ----------------- | -----------: |
| Editor and blocks, deeper                               | 02                |        8,000 |
| Databases and formulas, deeper                          | 03                |        9,000 |
| Pages, workspace, navigation                            | 04                |        5,000 |
| Linking, graph, canvas, whiteboard                      | 05                |        6,000 |
| Page designer and layout                                | 06                |        3,000 |
| Design systems and marketplace                          | 07                |        3,000 |
| Ambient, focus, planner, habits                         | 08                |        6,000 |
| Collaboration, comments, AI                             | 09                |        7,000 |
| Learning: cards, SRS, courses, exams                    | 10                |       12,000 |
| Permissions, security, privacy                          | 11                |        4,000 |
| History, sync, offline                                  | 12                |        4,000 |
| Settings, i18n, RTL, Arabic, calendars, accessibility   | 13                |        5,000 |
| Forms, sites, automations, integrations, API            | 14                |        5,000 |
| Plans, admin, export, import                            | 15                |        3,000 |
| Mobile and native behaviors                             | 16                |        4,000 |
| Capture: clipper, email-in, share extension, OCR, voice | 17                |        3,000 |
| Reading and annotation (PDF, EPUB, web)                 | 18                |        4,000 |
| Study planning and exam prep                            | 19                |        4,000 |
| Courses and LMS features                                | 20                |        5,000 |
| Social, groups, leagues, tutoring                       | 21                |        3,000 |
| Observability, performance, testing, release            | 22                |        3,000 |
| Traceability and decision records                       | 99 and decisions/ |        2,000 |
| Research (unique plus verbatim)                         | research/         |         rest |

Rows 02 to 22 total about 98,000 own spec lines if every budget is filled. That is the honest ceiling for own spec at these budgets, and it is a stretch. If distinct features run out, the budget row is closed with a note and the shortfall is reported.

## Working rules for each batch

1. Pick an area, list real features from the research and the repo baseline, mark the baseline `[x]`, `[~]`, `[ ]` against packages and apps.
2. Write numbered entries with acceptance checkboxes and an edge case or failure mode where it exists.
3. Mark `[unverified]` where research does not back an entry.
4. No vendor numbers adopted as ours. Competitor behavior appears only with a citation to a research file.
5. Regenerate `99-traceability.md` each batch.
6. Report raw, own spec and unique research separately. #206 stays Draft, no main merge until the owner says.
