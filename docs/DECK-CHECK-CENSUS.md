# A scoped read is never used as a check anywhere except on decks

Written 2026-12-08 while working #2421. Read on `origin/main` `eef305d46`.

That sentence is the whole finding. `requireDeckInWorkspace` in `apps/web/src/server/deck-scope.ts`
is the only place a request's own id is compared against the caller's workspace on the read side,
and it is called by the deck family and by the writers that learned to call it. Everywhere else a
route reads a row by id and then decides. When it forgets to decide, nothing in the type system, the
tests or the schema notices, because a card written into another workspace's deck carries that
deck's workspace: the row looks scoped in the tenancy data.

This file records what the two scans found, what was fixed, and what is left.

## The read side: no empty screen

A workspace predicate on a read exists in exactly two places in the tree: `decks`, through
`sameDeckWorkspace`, and `scenes`, through its repo (own rows plus the built-ins). No other content
table is read through its workspace column. That is why a read-side census comes out at zero: the
routes do not filter by workspace, they refuse by it.

The thirteen workspace-scoped reads and what an empty result does:

| site | on empty |
| --- | --- |
| `curriculum/skills/weakness-v2:175` | creates a "Decomposed Cards" deck |
| `decks/route:43` | the name is free, create |
| `self-explanation/cards:62` | find-or-create the deck |
| `dual-coding/cards:56` | find-or-create the deck |
| `representations/translation-deck:55` | find-or-create the deck |
| `ai/feynman/grade:109` | find-or-create "Teach-backs" |
| `import:127` | unique-name probe |
| `share/import:82`, `:89` | find-or-create the deck |
| `reading/exposure:77` | `resolveDeckId` null, then 404 `deck_not_found` |
| `reading/exposure:84` | first deck, else create "Vocabulary" |
| `exam-attempts/[id]/oral:131` | behind a scoped attempt read that 404s; empty answers are true |
| `packages/db/src/repos/scenes.ts:52` | collection read, empty is legitimate |

**That zero was a scan artifact, and it is worth recording as one.** The scan looked for `select`
chains whose `where` mentions `workspaceId`. The reads in the open list below never mention it at
all - they take a deck id from the body and filter cards by it - so the scan could not see them. A
zero from a scan that cannot see a shape is not evidence about that shape.

None of them shows a person an empty screen where a refusal belongs. Two answer an error, one is
gated by a scoped read that errors, one is a collection where empty is the truth.

### The find-or-create group, nine sites

The nine rows above that create a deck when the lookup finds nothing are a class of their own, and
not a defect of this one. A scoped find-or-create does not refuse and does not answer empty: it
invents a target. A caller naming a deck that is not theirs gets a *new* deck, silently, instead of
an answer about the one they named. Whether that is right depends on the surface - for a
learner-facing "add a card" it is a convenience, for an import it hides a wrong id - so it is
recorded and counted here rather than changed.

## The write side: fifteen routes that never asked

A handler that takes a deck id or a card id from the request body and writes through it, without
checking that id against the caller, is the hole this work found. Fifteen were fixed:

| routes | what they wrote | PR |
| --- | --- | --- |
| `curriculum/skills/weakness-v2` (two ids) | cards into a deck named by `deckId` or by `originalCardId` | #7304 |
| `highlights/cards`, `notes`, `curriculum/exam/simulator`, `cards/bulk-replace`, `import/undo`, `mindmaps/[id]/cards`, `exam-prep/accept` | cards, a note, a replace, an undo, an import, a plan | #7306 |
| `review`, `review/undo`, `review/attempt-image`, `cognitive/dual-coding`, `retrieval-forgetting`, `audio/tmr/cues`, `cognitive/load` | a grade, an undo, an attempt image, an analysis, a dismissal, a cue, a telemetry row | #7307 |

The card routes go through `requireCardInWorkspace`, added in #7307. It answers 404
`card_not_found` for a card in another workspace and for a card that does not exist, because a 403
for the first and a 404 for the second would tell a stranger which ids are real.

## What is left, and the gate

`apps/web/tests/deck-check-baseline.test.ts` scans every `route.ts` under
`apps/web/src/server/handlers` for a body deck or card id and for the check, and fails when a
handler that skips the check is not on its list. The list can only shrink: a row that stops being an
offender fails the second test, and the third test names the open holes so the count cannot grow
quietly.

Twenty-seven handlers are on it today. Each carries a written reason, one of: `checked inline` (the
handler compares the workspace itself), `documented install-level` (the community layer's own string
id, or a copy that is install-level by a comment naming #2421), `gated` (behind a scoped read that
refuses), `open` (a real hole), `unverified` (not read yet, and it says so).

Every row has now been read, and the count moved in the direction that matters: **eighteen are
open**. Three are `checked inline`, three are `documented install-level`, three are `gated`, and
none is left `unverified`.

The eighteen, grouped by what the id reaches:

- **writes through it (six):** `ai/feynman/grade:45` (cards into a body-named deck), `share/import:77`
  (cards into `targetDeckId`), `share-channels:855` (publishes a body-named deck), `anki/connect:49`
  (an Anki mapping for any card), `audio/circadian/commute:71` (a session recorded against a deck),
  `reading/sq3r:74` (cards created into a body-named deck).
- **reads a card by id (five):** `curriculum/practice:35` (grades an exercise on it),
  `games:76` (schedules it), `tutor/voice-session:87` (grounds a tutor turn in it),
  `reading/highlights:228` (links a highlight to it), `exam-attempts/drill:72` and
  `exam-profiles/[id]/attempts:66` (draw a paper over body deck ids).
- **reads cards for a number or a plan (seven):** `exam-packs:72`, `exam-prep/plan:86`,
  `fsrs/optimize:45`, `interference:112`, `retention-planner:49`, `workload:90`. These return a
  count, a plan or a forecast, not the cards, but the read behind it is not scoped.

The reason the second and third groups are real: `examPoolForDecks` in
`packages/db/src/repos/exam-profiles.ts:471` filters on `inArray(cards.deckId, deckIds)` and
`eq(cards.suspended, false)`, with no workspace predicate. A body deck id draws a paper from
another workspace's cards.

None of the eighteen is fixed here. They are counted, named and pinned by the gate, which is what
this file is for; each fix is its own small PR with its own failing test.

## How to re-run the scans

The check scan is the gate: `npx vitest run tests/deck-check-baseline.test.ts` from `apps/web`.

The scoped-read scan is a source grep: a `select(` chain whose `where` mentions `workspaceId`, over
`apps/web/src/server/handlers`, twelve sites, plus the scenes repo.

## What the scope-spent check found

A route that threads a workspace into a callee is not scoped unless the callee spends that scope on
the row it reads or writes. Checked on main `3b9e78684`, one callee at a time, for the routes this
work calls fixed. Four of them fail it. Each is labelled by how sure the reading is.

- **highlights/cards** (high confidence). `createCardsFromHighlights` reads the highlight by id with
  no workspace filter, and that highlight's text becomes the card's default back, so a caller can
  copy another workspace's highlight into their own deck and read it back. `highlights` has no
  workspace column of its own; it reaches one through `sourceId`, so the join to `sources` is the
  only way in. Fixed in its own PR.
- **notes POST** (high confidence). `createNote` spends the scope on the note row and the bullets,
  then resolves a wikilink by title across every workspace, writes a `note_links` row pointing at
  that note, and returns its id in `links[]`. Not this lane's file: #7329 and #7331 are in
  `packages/db/src/repos/notes.ts`.
- **exam-prep/accept** (high confidence). It checks every deck in `body.deckIds`, but that list is
  optional and omitted means every deck, which `loadReadinessInputs` takes without a workspace. So
  the open `exam-prep/plan` row is reached by a second route, and the count below is one short.
- **self-explanation/cards** (medium). The dedupe read of `cards.sourceKey` is unscoped, but
  `cards_source_key_idx` is a unique index on `sourceKey` alone, so one workspace's card already
  blocks another workspace's export - a silent skip today. Scoping that read on its own answers
  `SQLITE_CONSTRAINT_UNIQUE` as a 500 instead, so the fix is a composite unique index on
  `(workspaceId, sourceKey)`, the shape `decks_workspace_name_idx` already uses. That is a
  migration, not a predicate, and it is not in any of the tenancy PRs.
