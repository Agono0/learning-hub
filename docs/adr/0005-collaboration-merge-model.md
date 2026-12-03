# 0005. Collaboration merge model: a sequence CRDT for block order and text

- Status: Accepted
- Date: 2026-12-01
- Spec: `docs/product-spec/09-collab-sync-ai/01-collaboration-core.md` (COL-001)

## Context

Two devices can edit the same page offline and meet again days later. Today's merge is whole-snapshot
(`mergeBackup` in `packages/db/src/sync.ts`), which keeps one side of a conflicting row. The spec asks
for one merge model for block order, text runs and database rows, chosen by measurement on one fixture.

The fixture: two replicas share 30 blocks of mixed Arabic and English text, edit offline (500 text
edits, 40 block moves, 10 block deletes where the peer also edited the block), then merge.

## Candidates and measurements

| Candidate                                        | Converges | Keeps every text edit | Measured on the fixture                                                            |
| ------------------------------------------------ | --------- | --------------------- | ---------------------------------------------------------------------------------- |
| (a) Sequence CRDT (RGA) for blocks and text      | yes       | yes                   | 100 of 100 randomized runs byte-identical; 5,000 block merge p95 about 11 ms       |
| (b) Server-ordered log of index edits            | yes       | no                    | 3,086 of 5,000 replayed inserts landed next to a different character than intended |
| (c) Row-level last-writer-wins, whole-block text | yes       | no                    | 5,000 of 5,000 edits by the losing device dropped (20 seeds)                       |

How each was measured is in `packages/core/tests/collab-merge.test.ts` (candidate a, the real code) and
`packages/core/tests/collab-merge-bench.test.ts` (all three on one generator, 20 seeds). Candidates (b)
and (c) are modelled on plain strings, because what they lose is the result, not their speed.
Times were taken in a cloud Linux sandbox (Node 22), not on the mid-tier reference device the spec names,
so the "p95 under 50 ms" budget is met with margin here and still has to be confirmed on that device.

## Decision

- Block order and the text of each block are RGA sequences (`packages/core/src/collab-merge`). A block
  move is a delete of the old position plus an insert of the same block id at the new one. If two
  replicas move the same block, the live copy with the highest id wins. A move beats a concurrent delete
  of the old position. A deleted block keeps its text, so a peer edit to it is never lost.
- Ops are plain JSON `{k, id, after, ...}`. Ids are a Lamport counter plus a replica id. An op that
  arrives before the op it depends on waits and applies when the dependency lands. Duplicates are
  ignored, so any delivery order that eventually delivers everything converges.
- Convergence is the acceptance test: every replica serializes the page to byte-identical JSON after
  merging (`PageDoc.toJSON`).
- Settings keys, counters and device-local tables stay on row-level last-write-wins and are outside the
  CRDT. Database row fields are not covered by this record yet: the first slice is block order and block
  text. Row fields need their own measurement before they are added.
- Rejected: (b) because index edits made against a week-old state cannot be replayed without an
  operational transform, and the measurement shows the intent is lost; (c) because it drops the
  losing device's edits. They stay rejected unless new evidence changes those numbers.

## End-to-end encryption

The server never needs to read an op: it orders opaque ciphertext envelopes by a per-page sequence number,
and a client decrypts, applies the JSON op and ignores a sequence number it has seen.

## Migration from snapshot merge

Shipped for text blocks, behind a flag that is off by default. A page with no op log keeps snapshot
merge. Turning `collab.live` on for a page workspace seeds the op log once from the page's saved
blocks (`collab_seeds`, migration 393; the seed reads the blocks inside the write transaction, so a
page edited while seeding stays consistent; `POST /api/collab/seed` is idempotent and answers
`seeded: false` for a page that already has one). `collab-seed.test.ts` shows the seeded document
serializes to the same blocks and text the snapshot holds, which is the both-paths-identical check
for the seed direction. While the flag is on, text edits dual-write: the op log through
`useCollabSession`, the saved page through the existing REST path, so the snapshot never falls
behind by more than the client's persist debounce. Block structure and non-text block types still
only ever use the snapshot path. The other direction (a page merged live and by snapshot merge
ending identical over time) is exercised only in the seed test, because live editing is text-only
and off everywhere unless a workspace turns it on.

## Rollback

The flag is `collab.live` per page workspace (`collab_flags`, migration 394; `GET/PUT
/api/collab/live`, changing it needs `settings.workspace`). Turning it off stops every live session
on the page's next sync tick and returns the page to the saved-page REST path and snapshot merge.
The data loss it accepts: ops still inside a client's persist debounce (under a second of typing per
row) and ops a client pulled but had not persisted yet never reach the saved page, and from then on
the snapshot rule applies - on a conflicting row one side wins, so a text edit made on another
device while offline is lost. The op log itself is kept. Turning the flag back on reconciles it:
the off-to-on transition emits one batch of corrective ops (`reseedOps`) that patches every
diverged text and inserts blocks created while off, so replicas converge on the saved page again.
The reconcile runs only on that transition, never while the flag is on, because a live edit can sit
inside its REST persist debounce and a reconcile then would revert up to a second of someone's
typing. Block deletions and reorders made while off are not mirrored into the log.

## Consequences

Tombstones grow with edits, so a page needs compaction once every replica has seen an op. That is not
designed here. The merge core is pure and has no I/O, so the transport, storage and compaction can each
be built and tested separately.
