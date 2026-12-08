# The list routes that pass no scope at all: 578 calls, 292 of them work

Written 2026-12-08 while working #7089. Read on `origin/main` `650c18a25`, corrected the same day.

`scripts/check-list-scope.mjs` counts one thing: a list route that hands a workspace or an actor to a
repository function that never spends it. It deliberately does not count the other shape - a list route
whose repository function takes no scope at all - because a number nobody can move is not a gate. It
prints that number instead. This file is what is behind the print.

**This is a read of the tree, not a gate's output.** No check was run to produce it: the lane is under
a standing order of no local runs, so the enumeration below was done by reading the files at
`650c18a25` with a script of my own. The check itself prints 580 calls; my read gives 578. The two
differ in how a callee name is resolved to a body - the check searches exported functions only, my
reader also matches a non-exported `function <name>(` anywhere in the tree, so on a name that exists
both ways the two disagree about which body they are describing. Two calls out of 580 is that
difference, and neither number has been confirmed by a run.

## Correction: the first version of this file counted the wrong table

The first version bucketed a call by *any* table its callee touched. That is wrong for exactly the
callees that matter. `listCourses` reads `cards` (through `courseLessons`) and `certificates`, both of
which carry a workspace column and a recorded decision, and then lists `courses`, which carries
neither - so the call was filed as "unblocked" on the strength of a table it does not list. It reported
101 unblocked calls, 12 of them in curriculum.

The table below buckets a call by the first `.from(` in the callee's body, which is the table it lists.
Under that rule the unblocked tranche is 35, not 101, and curriculum has one, not twelve - and that one,
`notUndoneReview`, is not a read at all: it builds an SQL fragment that callers put in a `where`, so its
apparent `.from(` comes from the code after it. It is a false positive of my reader, not a finding.

## What was measured

| | |
| --- | --- |
| list routes read (GET, no id in the path, calling a repository) | 394 |
| callee calls in them that take no scope at all | 578 |
| distinct callees | 476 |
| distinct tables those callees read | 331 |

## What the 578 are

The question that decides whether a call is work is what the row it lists carries. A table with an
owner column can take a predicate; a table without one cannot, and no call-site fix will make it.

| bucket | calls | what it means |
| --- | --- | --- |
| table carries `workspace_id`, tenancy decision already recorded as `workspace` | 35 | unblocked: decision made, column exists, only the call site stands in the way |
| table carries `workspace_id`, family has not landed a decision | 56 | a predicate is possible; whether it should be applied is undecided |
| table has no `workspace_id` but a person column on the row | 201 | scopable by that column, not by workspace; needs a judgement per family |
| table has neither a workspace nor a person column | 213 | no predicate can be written on the row |
| callee's body contains no `.from(` at all | 70 | guards, mappers, formatters - nothing read |
| install-level by recorded decision | 2 | deck presets, saved selections |
| alias or variable, not a table | 1 | `cardsTable`, which is `cards` |

292 of the 578 can be scoped on the row itself. That is the number this census stands behind, and it is
the number a plan should be built on rather than the 580.

## By family

Largest first. "decided" is the unblocked tranche; "ws" is a `workspace_id` without a decision;
"person" is a person column.

| family | calls | scopable | decided | ws | person | nothing | no read |
| --- | --- | --- | --- | --- | --- | --- | --- |
| curriculum | 89 | 66 | 1 | 1 | 64 | 20 | 3 |
| social | 64 | 41 | 1 | 0 | 40 | 19 | 4 |
| arena | 16 | 14 | 1 | 0 | 13 | 0 | 2 |
| world | 10 | 9 | 0 | 0 | 9 | 1 | 0 |
| review | 17 | 8 | 6 | 0 | 2 | 3 | 6 |
| reading | 21 | 6 | 0 | 5 | 1 | 15 | 0 |
| search | 14 | 6 | 0 | 5 | 1 | 4 | 4 |
| plans | 7 | 6 | 0 | 3 | 3 | 0 | 1 |
| online | 12 | 5 | 0 | 0 | 5 | 7 | 0 |
| marketplace | 9 | 5 | 0 | 1 | 4 | 3 | 1 |
| admin | 9 | 5 | 0 | 1 | 4 | 1 | 3 |
| me | 7 | 5 | 0 | 1 | 4 | 1 | 1 |

The families with nothing on the row to scope, and the calls each spends on them: `planner` 10,
`elaborative-interrogation` 6, `templates` 5, `sync` 5, `journal` 4, `context-variability` 4, and
forty-odd families at one to three calls each.

## Two examples, read line by line

`/api/decks` calls `getDeckSummaries` (`packages/db/src/repos/stats.ts:240`), which selects
`decks.workspaceId` and then reads `from(decks) ... groupBy(decks.id)` with no `where` clause, while
`createDeck` writes `workspaceId` (`packages/db/src/repos/cards.ts:53`). The list is every workspace's
decks, and the row already carries the column that would separate them.

`/journal` reads `journal_entries`, which has no owner column of any kind - not a workspace, not a
user - so no predicate can be written and no gate can see it. That is a schema gap rather than a
call-site fix, and it is the sharpest thing in the 213.

## Curriculum is not a workspace question

`courses` (`packages/db/src/schema/04-curriculum.ts:33`) carries no `workspace_id`. What it carries is
`ownerActorId` (the verified account that created it, null for everything made before the column),
`publishedAt` ("listed and enrolable only once published; null means draft"), `retiredAt` and
`enrollmentMode`. So the curriculum family is not "a course list that reads every workspace's rows";
it is a catalogue whose visibility rule is ownership and publication, and `listCourses`
(`packages/db/src/repos/learning.ts:205`) reads `from(courses)` with no predicate on either, while
using its `learner` argument only for certificates and lesson progress.

That needs a decision about what the catalogue is, not a predicate: whether a learner sees every
published course in the install, or only the courses of their own workspace's teachers, or only the
courses they are enrolled in. It is recorded here as an open question rather than answered by a patch.

## Reachable, and not counted

Some of the 213 reach a person one foreign key away: `habit_logs.habitId` to `habits.workspaceId`,
`focus_session_notes.sessionId` to `focus_sessions.actorId`. They are not counted above, because the
hop rests on matching a column name to a table name rather than on reading the query, and a census
that guesses is worth less than one that stops. If they are taken, they come one at a time, by hand,
each with its own line here.

## What this does not say

It does not say that each of the 292 is a leak. It says a predicate is possible on the row and none is
applied at the call site. Some of the 201 person-column calls read rows that are shared on purpose - a
leaderboard, a friend list, a guild roster - and scoping those by the caller would be wrong; those need
a decision per family, the same way the tenancy file records one per table.
