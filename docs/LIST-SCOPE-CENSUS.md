# The list routes that pass no scope at all: 578 calls, 355 of them work

Written 2026-12-08 while working #7089. Read on `origin/main` `650c18a25`.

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

## What was measured

| | |
| --- | --- |
| list routes read (GET, no id in the path, calling a repository) | 394 |
| callee calls in them that take no scope at all | 578 |
| distinct callees | 476 |
| distinct tables those callees read | 331 |

## What the 578 are

The question that decides whether a call is work is what the row it reads carries. A table with an
owner column can take a predicate; a table without one cannot, and no call-site fix will make it.

| bucket | calls | what it means |
| --- | --- | --- |
| table carries `workspace_id`, tenancy decision already recorded as `workspace` | 101 | unblocked: decision made, column exists, only the call site stands in the way |
| table carries `workspace_id`, family has not landed a decision | 72 | a predicate is possible; whether it should be applied is undecided |
| table has no `workspace_id` but a person column on the row | 182 | scopable by that column, not by workspace; needs a judgement per family |
| table has neither a workspace nor a person column | 141 | no predicate can be written on the row |
| callee's body contains no `.from(` at all | 70 | guards, mappers, formatters - nothing read |
| install-level by recorded decision | 2 | deck presets, saved selections |
| alias or variable, not a table | 10 | `cardsTable` is `cards`, `extensionsTable` is `extensions`, `row` and `page` are variables |

355 of the 578 can be scoped on the row itself. That is the number this census stands behind, and it
is the number a plan should be built on rather than the 580.

## By family

The families with a scope to spend, largest first. "decided" is the unblocked tranche; "ws" is a
`workspace_id` without a decision; "person" is a person column.

| family | calls | scopable | decided | ws | person | nothing | no read |
| --- | --- | --- | --- | --- | --- | --- | --- |
| curriculum | 89 | 74 | 12 | 1 | 61 | 11 | 3 |
| social | 64 | 40 | 3 | 0 | 37 | 20 | 4 |
| reading | 21 | 16 | 4 | 7 | 5 | 0 | 0 |
| arena | 16 | 14 | 2 | 0 | 12 | 0 | 2 |
| review | 17 | 11 | 11 | 0 | 0 | 0 | 6 |
| world | 10 | 10 | 8 | 0 | 2 | 0 | 0 |
| search | 14 | 8 | 0 | 7 | 1 | 2 | 4 |
| dashboard | 8 | 7 | 5 | 2 | 0 | 1 | 0 |
| focus | 8 | 6 | 0 | 6 | 0 | 2 | 0 |
| plans | 7 | 6 | 0 | 5 | 1 | 0 | 1 |
| leagues | 21 | 5 | 5 | 0 | 0 | 11 | 1 |
| marketplace | 9 | 5 | 0 | 1 | 4 | 3 | 1 |

The families with nothing on the row to scope, and the calls each spends on them: `templates` 5,
`elaborative-interrogation` 5, `sync` 5, `journal` 4, `prototype-exemplar` 3, `dialectic` 3, `backup` 3,
and twenty-five families at one or two calls each.

## Two examples, read line by line

`/api/decks` calls `getDeckSummaries` (`packages/db/src/repos/stats.ts:240`), which selects
`decks.workspaceId` and then reads `from(decks) ... groupBy(decks.id)` with no `where` clause, while
`createDeck` writes `workspaceId` (`packages/db/src/repos/cards.ts:53`). The list is every workspace's
decks, and the row already carries the column that would separate them.

`/journal` reads `journal_entries`, which has no owner column of any kind - not a workspace, not a
user - so no predicate can be written and no gate can see it. That is a schema gap rather than a
call-site fix, and it is the sharpest thing in the 141.

## Reachable, and not counted

Some of the 141 reach a person one foreign key away: `habit_logs.habitId` to `habits.workspaceId`,
`focus_session_notes.sessionId` to `focus_sessions.actorId`. They are not counted above, because the
hop rests on matching a column name to a table name rather than on reading the query, and a census
that guesses is worth less than one that stops. If they are taken, they come one at a time, by hand,
each with its own line here.

## What this does not say

It does not say that each of the 355 is a leak. It says a predicate is possible on the row and none is
applied at the call site. Some of the 182 person-column calls read rows that are shared on purpose - a
leaderboard, a friend list, a guild roster - and scoping those by the caller would be wrong; those need
a decision per family, the same way the tenancy file records one per table. The 101 decided calls are
the ones where the decision is already made and only the code is behind.
