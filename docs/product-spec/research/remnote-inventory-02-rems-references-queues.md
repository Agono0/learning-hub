# RemNote outlines, references/tags/portals, priorities, queues, exams — docs-only research chunk

Area: RemNote → references/rems + queues (chunk 15). Claim tags: `[V]` source-verified, `[D]` dated/version-bound, `[I]` inferred, `[U]` unknown.

## 0. Correction to chunk 14

Chunk 14 §2 called a bullet "a 'Rem'". That term was not in the fetched sources; the pages say "bullet". Treat the parenthetical as unsupported. ("Rem" is RemNote's usual term elsewhere, but per the tagging rule it was not verified from the cited pages.)

## 1. Sources and fetch measurements

All times measured with the shell `date` command around the call on 2026-11-29 ~00:56 EET; not estimated.

| #   | URL                                                                                                    | Status                               | Measured time                        |
| --- | ------------------------------------------------------------------------------------------------------ | ------------------------------------ | ------------------------------------ |
| Q1  | https://help.remnote.com/en/articles/6634227-what-s-the-difference-between-references-tags-and-portals | Fetched (dated 2026-08-21)           | 193 ms wall clock, 5-URL batch Q1–Q5 |
| Q2  | https://help.remnote.com/en/articles/8196578-outlines-and-terminology                                  | Fetched (dated 2026-08-21)           | same batch                           |
| Q3  | https://help.remnote.com/en/articles/7950982-setting-priorities-and-disabling-flashcards               | Fetched ("updated over 2 weeks ago") | same batch                           |
| Q4  | https://help.remnote.com/en/articles/7925835-the-flashcard-home                                        | Fetched (dated 2026-08-20)           | same batch                           |
| Q5  | https://help.remnote.com/en/articles/9101991-preparing-for-an-exam                                     | Fetched (dated 2026-08-21)           | same batch                           |
| —   | two `web_search` calls to find articles                                                                | succeeded                            | 246 ms and 237 ms                    |

## 2. Outline model and terminology [V Q2]

- RemNote is outline-based: documents are bullet hierarchies. Indent = Tab (one level at a time), outdent = Shift+Tab; default outdent preserves parent/child relations by moving the bullet up/down (Settings > Editor offers "Google-Docs Style" that changes relations instead). [V Q2]
- Collapse/expand is display-only EXCEPT inside a portal: only flashcards directly visible in a portal count toward that document's practice, so collapsing a bullet in a portal excludes its descendants' cards. [V Q2]
- Family terminology defined: child/parent (exactly one level), descendant/ancestor (one or more), sibling, top-level bullet (no parent; normally documents or reusable concepts). [V Q2]
- Knowledge base topology: all top-level hierarchies together; hierarchies are not sealed — bullets across hierarchies connect via references, tags, portals. [V Q2]
- Zooming: any bullet can become a document-like view (title + descendants, ancestors in a breadcrumb). Bullets marked as folder or document are "zoom points": navigating via search or a reference zooms to the closest ancestor zoom point and highlights the target. [V Q2]
- Moving a bullet: Ctrl+Alt+M (Cmd+Opt+M on Mac); an option turns it into a top-level bullet. [V Q2]

## 3. References vs Tags vs Portals [V Q1]

All three relate bullets and create backlinks (a numbered "References" bubble on the target); differences:

- Reference (`[[` or `@`): a plain link to another bullet (blue text, click to navigate). Implies "B is related to A". [V Q1]
- Tag (`##`): the tagged bullet is a type of the tag (Keyboard is a type of Hardware). Also gives the tagged bullet access to properties and templates defined by the tag. [V Q1]
- Portal (`((`): live-transcluded window showing another bullet (optionally with descendants) inside a different document; edits propagate to the original and all portals; marked with a blue left bar (full border when cursor inside). Analogous to transclusion/mirrors elsewhere. [V Q1]

## 4. Priorities and disabled cards [V Q3]

- Five document priority levels applied to all cards in the document: Exam (shown before all others), Currently Studying (due cards first in the global queue), Maintaining (after Currently Studying dues), No Priority (after Maintaining), Paused (never queued, but its due schedules keep running so unpausing later resumes accurately). Pausing a document also pauses portal-visible cards in it (but not collapsed-in-portal ones). [V Q3]
- Effective priority when a card sits in multiple documents: (1) Exam beats everything except Paused; (2) No Priority always loses; (3) otherwise the closest ancestor document with a priority wins; (4) for placements via portals/sources, the highest of Currently Studying > Maintaining > Paused wins. [V Q3]
- Disabling single cards: uncheck Enable Cards in the preview menu, Ctrl+Alt+F (Cmd+Opt+F), or type `-` after the arrow; while reviewing, "Disable this card" / "Disable all N cards from this bullet" (keys B / F). Bulk: select bullets, `/practice` or `/fp`, toggle Practice Flashcard Bidirectionally. [V Q3]
- Disable Descendant Cards powerup (`/ddc`): disables a whole subtree without making it a Paused document (not listed in the Flashcard Home's paused documents, and does NOT affect portal cards — Paused does). Blocks individual re-enabling while applied. [V Q3]

## 5. Flashcard Home and daily queue [V Q4]

- Sidebar "Flashcards" opens the Flashcard Home: Today's Goal box with Practice [X] Cards button (global queue), weekly practice graph, streak and daily goals (streak goal first, then full daily goal). Shortcut to jump straight to the queue: Shift+Ctrl+L (Shift+Cmd+L on Mac), or click the due count in the sidebar. [V Q4]
- Documents section lists all documents/folders sorted by priority with per-document Practice buttons; a Stats tab has weekly history, total time, answer-choice breakdown. [V Q4]
- With an exam configured: exams top the document list; an Exams tab shows dates and projected daily workload; new material sits in a separate "Learn New Content"/"Cards to Learn" section under Today's Goal; falling behind triggers a warning banner with a suggested goal adjustment or Catch-Up Period; clicking an exam opens its study-plan timeline. [V Q4]

## 6. Exam scheduler [V Q5]

- Pro feature (first exam free to try). Set an exam date on a document or folder, pick a study plan, and the schedule reshapes around the date. [V Q5]
- Scheduling changes vs the base scheduler: exam cards prioritized first; a Final Review Period reshows EVERY card in the last few days whether due or not; new and due cards can be practiced as separate sessions (Review Separation). [V Q5]
- Setup parameters: study material scope (current doc/folder plus extras), exam date, expected new-card rate per week, handling of never-practiced cards, Final Review toggle, daily goal (auto-computed from total cards), study days of the week (off days don't build backlog), "Ensure Mastery" (requires two correct answers in a row; a miss pulls the card earlier), and an advanced choice of which spaced-repetition scheduler the exam uses. [V Q5]
- Study periods: Learning Period (always present; a card leaves it after two repetitions), Catch-Up Period (clears a starting backlog at a raised daily goal), Final Review Period. [V Q5]
- Progress: Exam Progress bar counts remaining practices (100 cards × 4 repetitions = 400 practices); pre-existing practice history counts toward progress instead of resetting. [V Q5]
- Convenience tools: exam calendar on the Exams tab, automatic daily-goal recalculation when cards are added (asks before large changes), reminder notifications (Settings > Notifications), Multiple-Choice Mode for learning new content (labeled an AI feature), learning order choice (document order vs shuffle). [V Q5]
- Multiple exams: Exams tab lists dates with estimated per-day card counts; exact due counts are not predictable because they depend on recall at practice time. [V Q5]

## 7. Overlap notes

- Chunk 14 covers card syntax, ratings, SM-2/FSRS schedulers; this chunk covers structure, linking, prioritization, queues and exams. The Learn-ahead/rating math stays in chunk 14; the exam scheduler's per-exam scheduler override (§6) cross-references chunk 14 §5.
- Logseq journals and graph chunk covers a different product, but shared primitives (references, queues, daily notes) count once. Only RemNote-specific deltas get credit.
- Within RemNote: no delivered chunk yet covers portals/references; this is the first. [I]

## 8. Proposed Learning Hub design hints (proposal — NOT RemNote documentation)

- Data model hint (proposal): one unit of content (the bullet) reused across three relationship primitives — link, is-a tag (with property/template inheritance), and live transclusion — each generating backlinks from a single reference record. [I]
- Data model hint (proposal): priority as a per-document enum resolved per card with explicit multi-placement precedence rules, and a Paused state that keeps schedule clocks running. [I]
- Data model hint (proposal): an exam entity (date, scope, plan parameters, study periods) that overlays rather than replaces the base scheduler: priority boost, new/due session split, and a final-review sweep. [I]
- Data model hint (proposal): zoom points — any node can be promoted to a document-like view; navigation resolves to the nearest ancestor zoom point. [I]
- Data model hint (proposal): daily goal as an adaptive computed value (exam load, backlog, chosen study days) with a separate small streak goal for habit maintenance. [I]

## 9. Proposed acceptance checks (proposed tests only)

- [ ] `[[x]]`, `##x`, `((x))` produce link, type-tag, and live-embedded copy respectively; all three appear in the target's backlink bubble.
- [ ] Editing inside a portal updates the source bullet and every other portal.
- [ ] A card in a Maintaining document and a Currently Studying portal is queued as Currently Studying.
- [ ] Pausing a document removes its cards (including portal-visible ones) from all queues while their intervals keep accruing.
- [ ] Collapsing a bullet inside a portal excludes its descendants' cards from that document's practice session.
- [ ] Setting an exam date moves those cards ahead of Currently Studying cards and adds a final-review sweep in the days before the date.
- [ ] Deselecting a study day redistributes due cards across remaining days without a next-day backlog spike.
- [ ] With Ensure Mastery on, a card needs two consecutive correct answers before counting as mastered.

## 10. Unknown / not covered here

- "Understanding the Exam Scheduler" and "Goals and Streaks" articles (referenced, not fetched). [U]
- Tag properties/templates detail (only the one-line mention in Q1). [U]
- How document membership of a flashcard is computed beyond the portal rule ("How does RemNote decide what flashcards are part of a document?" referenced, not fetched). [U]
