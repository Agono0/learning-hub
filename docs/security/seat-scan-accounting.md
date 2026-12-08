# The seat scan: what it measures, and what its numbers have said

`apps/web/tests/fixtures/workspace-seat-baseline.json` is a ratchet. Every row in it is a handler
the seat rule still reads as taking a workspace id - from the body, the query or the path - and
checking no seat against it. A fresh row fails the gate; a row that is fixed is deleted.

This page exists because the count in that file has changed four times and the reason each time was
the same: the scanner was measuring something narrower than the sentence describing it. A JSON file
cannot carry a comment, so the accounting lives here.

## What the rule is

A handler that takes a workspace id from the request and checks no seat against it can act in a
workspace the caller has no standing in. The scan is a static read of the handler tree; it does not
run anything. Two ports of the same rule exist: `apps/web/tests/helpers/seat-scan.ts` for the tests,
and `apps/web/tests/helpers/seat-scan-port.py` for reading the tree by hand.

## The current count, derived from the file rather than from a run

At main `d8540a18b`, the baseline's `measuredAt.sha` is `45e7c6884` and it holds **32 rows**:

- **30 carried.** Their `removedBy` reads "no PR yet - carried from the previous baseline, read and
  classify". These are rows nobody has fixed or classified yet.
- **2 attributed.** `cards/[id]/route.ts` PATCH (`#6656`) and `capture/items/[id]/accept/route.ts`
  POST (`#6659`).
- **7 of the 30 are the pin-only idiom**, said in the row itself: `decks/[id]/daily-goal` GET and
  PUT, `decks/[id]/history` GET, `decks/[id]` DELETE and PATCH, `decks/doctor` GET and POST. A pin
  comparison refuses a key pinned to another workspace but never asks for a seat, so it reads as
  guarded while asking nothing about the caller's membership.

## What changed at `d69ba2219`, and the arithmetic

Read from the two versions of the file, not from a scanner run:

- before: **51 rows**; after: **32 rows**
- **19 removed, 0 added** - so 51 - 19 = 32
- the 19 that left: `ai/feynman/grade` POST, `automations/dry-run` POST, `curriculum/import` POST,
  `decks` POST, `dual-coding/cards` POST, `exam-dates/[id]/reminders` PUT, `exam-dates/[id]` PATCH,
  `exam-dates` POST, `f/[publicId]/submit` POST, `f/[publicId]/upload` POST, `forms/[id]/publish`
  POST, `import` POST, `invites/accept` POST, `marketplace` POST, `public/pages/[token]` GET,
  `representations/translation-deck` POST, `self-explanation/cards` POST, `share/[token]` GET,
  `social/shared-decks` POST

The `measuredAt.note` written in that change says the count "moved from 52 to 32". **52 is wrong by
one**: the previous version of this file held 51 rows, and 19 removed from 51 is 32. The note is
corrected to 51 in the same commit as this page.

The same note says "22 rows are fresh and deliberately stay out of this file - all 22 are the
pin-only idiom". That sentence cannot be checked from the file, and the file contradicts it: seven
rows carrying the pin-only note are inside it. What the file does show is that 19 rows left when the
scanner narrowed and no row was added.

## The number sets that are superseded, and why each was wrong

- **54** - the count recorded at `1024d37cd` under the older, wider rule, which read any mention of a
  workspace id as "takes a workspace id from the request". It counted handlers that take the
  workspace from the principal, where no request names a workspace to mismatch.
- **52** - the note at `d69ba2219`. Off by one against the previous file's 51 rows.
- **3 fixed and proved live, 8 pin-only, 41 unclassified** - a classification recorded on 7 December
  in a correction. It is not reproducible from this file, and the file carries no such
  classification; the 7 rows above are the pin-only ones the file itself names.

## There is no GHSA advisory

A reference to `GHSA-mpxf-qgx8-q94g` may appear in older notes and issue bodies. **It does not
exist.** The identifier was recorded on 5 December for a draft advisory that was never created, and
the repository's advisory list is empty on a token that holds the advisory scope. Do not spend a
request looking for it.

## What this page does not claim

It is an accounting of the file, not a verdict on the 32 handlers. Each row still has to be read and
classified, which is what the "read and classify" note in `removedBy` asks for.
