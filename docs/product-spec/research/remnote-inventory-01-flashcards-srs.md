# RemNote flashcards and spaced repetition — docs-only research chunk

> Terminology correction (from `remnote-inventory-02-rems-references-queues.md` section 0): this chunk's section 2 called a bullet a "Rem". That term was not in the fetched sources, which say "bullet". Treat the parenthetical as unsupported.

Area: RemNote → flashcards, spaced repetition scheduling (chunk 14). Peer priority: learning-specific detail for Learning Hub. Claim tags: `[V]` source-verified, `[D]` dated/version-bound, `[I]` inferred, `[U]` unknown.

## 1. Sources and fetch measurements

All times measured with the shell `date` command around the call on 2026-11-29 ~00:55 EET; not estimated.

| #   | URL                                                                                    | Status                                                                        | Measured time                                |
| --- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | -------------------------------------------- |
| R1  | https://help.remnote.com/en/articles/8663109-flashcard-basics                          | Fetched (dated 2026-09-02)                                                    | 177 ms wall clock, 4-URL batch with R2/R3/R4 |
| R2  | https://help.remnote.com/en/articles/6022755-getting-started-with-spaced-repetition    | Fetched ("updated over 2 weeks ago")                                          | same batch                                   |
| R3  | https://help.remnote.com/en/articles/6026144-the-anki-sm-2-spaced-repetition-algorithm | Fetched ("updated today")                                                     | same batch                                   |
| R4  | https://help.remnote.com/en/articles/6958056-custom-schedulers                         | Fetched (dated 2026-08-17)                                                    | same batch                                   |
| R5  | https://help.remnote.com/en/articles/6025481-creating-flashcards                       | Fetched ("updated over a week ago")                                           | 169 ms                                       |
| —   | https://help.remnote.com/en/articles/6033946-creating-flashcards                       | INACCESSIBLE: CRAWL_NOT_FOUND (wrong article ID guess; R5 is the correct one) | 729 ms                                       |
| —   | two `web_search` calls to find articles                                                | succeeded                                                                     | 261 ms and 269 ms                            |

## 2. Flashcard model — cards live inside the notes [V R1, R5]

- Any bullet (a "Rem") in the knowledge base can become a flashcard; cards are created inline in the text, not in a separate deck database. [V R1]
- Creation is syntax-driven: `>>` or `==` = Basic card (forward), `<<` reverse, `<>` bidirectional, `=-` no card. `::` = Concept card (bidirectional by default, name shown bold, uppercase convention), `:>`/`:<` forward/reverse-only. `;;` = Descriptor card (attribute of the parent Concept, italic, forward by default, lowercase convention), `;<` reverse, `;<>` bidirectional. [V R5]
- `{{`...`}}` (or select text + cloze button or `{` key) = Cloze (fill-in-the-blank) occlusion; multiple occlusions in one bullet can be hidden all together or one per card. [V R5]
- Multiple-choice: type `A)` after a Basic card (`==A)`); answer A is correct by default, answers are shuffled each practice, additional correct answers can be toggled by clicking letters or `/mcr` (correct) / `/mcw` (incorrect). [V R5]
- Image occlusion: Ctrl+click (Cmd+click on Mac) an image. [V R5]
- Multi-line (list/set) cards: triple the trigger character (`>>>`) or press Enter after the double; back can reveal items all at once or one by one. [V R5]
- Appending `-` to the trigger disables the card immediately (e.g. `>>-`). [V R5]
- Context rule: during practice a card shows all ancestor bullets of the card's bullet as context (Basic cards include ancestor back-sides; Concept cards do not). [V R5]
- Cards can also be generated with AI from pasted text, and cloze and Basic/Concept/Descriptor cards can coexist on one bullet. [V R1, R5]

## 3. Practice flow [V R1, R2]

- Two modes: Practice with Spaced Repetition (only due cards) and Practice All (all cards in a topic regardless of due status). [V R1]
- Due definition: a card is due when RemNote estimates a 10% chance it has been forgotten. [V R2]
- Entry points: global practice queue from the Flashcard Home (Practice button + due count in the sidebar); document-specific queue from the flashcard counter in a document's upper-right corner (main button = spaced repetition; drop-down = Practice All Flashcards). [V R1, R2]
- Answer checking can be self-graded or "Type in Answer" (typed answer compared automatically). [V R2]
- Ratings: Forgot (repeats within a few minutes), Hard, Good, Easy; each button shows the next due time if chosen. Keyboard shortcuts per button; Skip Card records no rating and reshows the card in an hour. [V R2]
- Documented design intent: the algorithm targets ~10% forgetting at review time, which RemNote equates to ~95% retention at any moment; "Good" is expected ~75% of the time. [V R2]
- Goals/streaks: default streak goal of 10 cards/day; streaks tracked with a seven-day bar chart on the Flashcard Home; push notifications for unmet goals (Settings > Notifications). The day's actual target can differ from the configured goal (lower if fewer cards needed, higher near an exam). [V R2]
- Mobile: iOS/Android app at no additional cost; after revealing the answer, swipe right = remembered, left = forgot. [V R2]
- Exam scheduler is referenced (temporarily boost retention for an exam) but not detailed on these pages. [V R2]

## 4. Default scheduler: Anki SM-2 [V R3]

- Three phases: Learning (fixed steps, e.g. `30m,2h,2d`; Forgot returns to step 1; Hard repeats at half the next step's time; Good advances; Easy graduates with a configurable easy interval), Exponential (main phase), Relearning (after a lapse; re-enters Exponential at last interval × lapse multiplier, default 0.1). [V R3]
- Exponential phase math: next interval = current interval × Interval Factor. Ease starts at 230% (Starting Ease) and updates per rating: Forgot → factor = Lapse Interval Multiplier, ease −20 points, card goes to Relearning; Hard → factor 1.2, ease −15; Good → factor = current ease, ease unchanged; Easy → factor = ease × Easy Bonus (default 1.3), ease +15. Ease floor: 130% minimum. [V R3]
- A global Interval Multiplier (default 1) scales all intervals; small random noise is added so same-day-introduced cards do not cluster. [V R3]
- Overdueness bonus: when reviewed late and answered non-Forgot, part of the lateness is credited to the interval — defaults 25% (Hard), 50% (Good), 100% (Easy), each a separate parameter. [V R3]
- Learn-ahead limit: at the end of a queue, learning-phase cards may be shown up to 15 minutes early by default (Settings > Flashcards > Learn Ahead Limit). [V R3]

## 5. Custom schedulers [V R4]

- A scheduler = algorithm + parameters. The Global Default Scheduler covers every card without a specific assignment; other schedulers attach to documents or folders. Resolution walks up the outline from the card's bullet until it finds a scheduler, else falls back to the global default. [V R4]
- Assignment via omnibar/slash command ("Customize Spaced Repetition Scheduler") on a document, or Settings > Schedulers > "Add Documents or Folders". [V R4]
- Shipped algorithms: Exponential (legacy proprietary, fixed exponential steps, not customizable, no longer recommended), Anki SM-2 (interval+ease, many parameters), FSRS (machine-learning algorithm by Jarrett Ye; difficulty + stability instead of ease + interval; key user parameter is target retention percentage; remaining parameters are trained/optimized automatically against review history rather than hand-chosen). [V R4]
- Plugin-added scheduling algorithms are possible, or users can write their own. [V R4]
- Docs warn against configuring custom schedulers before months of use. [V R4]

## 6. Overlap notes

- Earlier delivered chunks cover other products (Obsidian, Notion, Logseq, Wonderspace, AppFlowy), but shared flashcard and SRS primitives overlap Anki, Mochi and Quizlet, so only RemNote-specific deltas get credit. [I]
- Concept/Descriptor framework and tagging detail belong to the RemNote rems/references chunk, not this one (queued next); flashcard syntax for them is here because it is card creation.
- Anki comparison is assigned to the other worker; this chunk notes only what RemNote's own docs state about its SM-2 implementation, no independent Anki claims.

## 7. Proposed Learning Hub design hints (proposal — NOT RemNote documentation)

- Data model hint (proposal): cards as syntax-tagged annotations on ordinary notes (`front >> back`, `{{cloze}}`), not a separate card store — creation cost approaches zero. [I]
- Data model hint (proposal): per-card state {phase, step, interval, ease/difficulty, stability, due time} plus per-card scheduler resolution by outline ancestry with a global default. [I]
- Data model hint (proposal): rating buttons that show their computed next-due time before selection, making the algorithm legible to the user. [I]
- Data model hint (proposal): a due-ness threshold defined probabilistically (due when recall probability drops to ~90%) rather than by fixed buckets. [I]
- Data model hint (proposal): habit scaffolding separate from scheduling — streak goal (small, e.g. 10 cards/day) distinct from the daily learning goal, with a practice-history chart. [I]
- Data model hint (proposal): pluggable scheduler interface (built-in SM-2-like and FSRS-like implementations) with parameters trainable from review history. [I]

## 8. Proposed acceptance checks (proposed tests only)

- [ ] Typing `question >> answer` marks the bullet as a forward flashcard; `<<` and `<>` flip directionality.
- [ ] `Term :: definition` yields a bold concept with bidirectional cards by default.
- [ ] Two occlusions in one bullet can be configured to hide individually (two cards) or together (one card).
- [ ] A new card rated Forgot repeats within minutes; rated Good on a mature card, the interval multiplies by the card's current ease.
- [ ] Ease never drops below the documented floor (130%) even after repeated Forgot ratings.
- [ ] Reviewing late and pressing Easy credits the full overdueness into the next interval by default.
- [ ] Assigning a custom scheduler to a folder applies it to cards in that folder's descendants; cards elsewhere keep the global default.
- [ ] The practice queue only shows cards at or past their due threshold, and Practice All shows every card in scope.

## 9. Unknown / not covered here

- Exam scheduler mechanics (referenced, not fetched). [V R2]
- Flashcard statistics article and prioritization detail (queued for the queues/practice chunk). [U]
- FSRS article internals beyond the summary in the Custom Schedulers page. [U]
- Exact rating keyboard shortcuts and the per-parameter SM-2 settings list beyond those quoted. [U]
- Which of these features are paywalled — pricing is a separate planned chunk. [U]
