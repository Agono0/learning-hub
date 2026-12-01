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

Not built yet. The plan: pages gain a version column; a page with no op log keeps snapshot merge; the
first collaborative open seeds the op log from the page's current blocks and text, and from then on
the op log is the source of truth for that page. A test must show a page merged by both paths ends
identical before the first page is switched. Until that step ships, nothing in the app reads the op log.

## Rollback

A per-page flag returns a page to snapshot merge. The data loss it accepts is the snapshot rule: on a
conflicting row one side wins, so a text edit made on the other device while offline is lost. The flag is
not in code yet; it is added with the transport that first reads the op log.

## Consequences

Tombstones grow with edits, so a page needs compaction once every replica has seen an op. That is not
designed here. The merge core is pure and has no I/O, so the transport, storage and compaction can each
be built and tested separately.
