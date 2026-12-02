# Reserved migration numbers

Read this before you choose a number. Take one above the ceiling in the table, or ask for one, rather than picking the next number that looks free. A number that looks free is usually a number another branch was already given in conversation.

Read it from `origin/main` (`git show origin/main:docs/migrations/reserved.md`), not from your own branch. A branch cut before the last change to this file carries the table as it was then: one lane read "the next number is 508" from its own tree after this file on main already said 511, which is the same stale-row failure this file exists to stop, one level down.

Lanes read this file and never write it. It has one writer, the lane that keeps the shared-file resolution map, and it changes in a map pass or in a fix PR. A file that fifteen branches edit at once is a conflict generator, and this one has to be right.

| number | owner                                        | state                                                 |
| ------ | -------------------------------------------- | ----------------------------------------------------- |
| 495    | slice 8                                      | `access-revision`, pushed; also present on #1400's branch |
| 496    | #697 `feat/l26-sync-settings`                | `peer-sync-mode` moved off 423; no migration at 490 or above on that branch, so the row is unverified |
| 497    | chain B `batch/learning-hub-share-lifecycle` | `channel-close`, file `497-channel-close.ts` on the branch |
| 498    | slice 5                                      | `vault_id` and `vault_name` on the erase log, pushed  |
| 499    | chain B                                      | `channel-source-deck`, file `499-channel-source-deck.ts` |
| 500    | chain B                                      | `channel-audience`, file `500-channel-audience.ts`    |
| 501    | lane 11                                      | `card_reports`                                        |
| 502    | chain B                                      | `deck-change-log`, file `502-deck-change-log.ts`      |
| 503    | main (#1360)                                 | `lesson-progress-learner`, merged `4c042394c`         |
| 504    | main (#1384)                                 | `marketplace-moderators`, merged `53627dc71`; this number had been reserved for `share-channel-invite-expiry`, which is withdrawn from it |
| 505    | chain B and #1400, collision                 | COLLISION, live: chain B `505-subscription-end.ts`, #1400 `505-page-grants-and-members.ts` |
| 506    | main (#1194)                                 | `search-index`, merged `acf7a1fd6`                    |
| 507    | #1378 `batch/search-shared-content`          | `saved-search-scope`, file `507-saved-search-scope.ts` |
| 508    | #1378 `batch/search-shared-content`          | `pages-no-copy`, file `508-pages-no-copy.ts`          |
| 509    | #1387 `batch/vault-surfaces`                 | `vault-shred-log-vault`, keeps 509                    |
| 510    | #1393 `feat/search-shared-scope` (slice 4)   | `search-index-scope`, re-cut off 509 at `a35b665b8`   |
| 511    | #1072 `feat/l6-learning-capture-12`          | `annotation-log`, renumbered onto 511, pushed `a2c020d0f` |
| 512    | #1072 `feat/l6-learning-capture-12`          | `highlight-trash`, same pass, pushed `a2c020d0f` |
| 513    | #1072 `feat/l6-learning-capture-12`          | `highlight-shown-snooze`, same pass, pushed `a2c020d0f` |
| 514    | #1072 `feat/l6-learning-capture-12`          | `source-position-word`, same pass, pushed `a2c020d0f` |
| 515    | #1400 `batch/l5-permissions`                 | taken                                                 |

A row whose state says **withdrawn** records a reservation that gave its number back. The number is free again and the work needs a new one above the ceiling. Withdrawn reservations keep their row so that a freed number is visibly freed rather than silently reused, and so the next lane reading the table sees why the number it wants is not the one a thread three hours ago offered.

Two rows were checked against the tree, not against an older copy of this file, and one of them had already gone wrong. 504 read `share-channel-invite-expiry`, written and waiting, while main's 504 on disk was `marketplace-moderators` from #1384. That is the failure mode this file is worst at: a stale row reads as authoritative and sends the next lane to a number that is taken. `share-channel-invite-expiry` is withdrawn from 504 and needs a number above the ceiling. 505 is a live collision between chain B's `505-subscription-end.ts` and #1400's `505-page-grants-and-members.ts`, and both branches are pushed, so one of them has to move before either merges.

Numbers missing from this table are not free numbers. The table records allocations, not the tree: 460 to 463 sit in the gap below 495, allocated to branches that never wrote a row here, and no file with those numbers is on main. A number below the ceiling with no row is unrecorded, not available, which is the opening rule applied to the gap.

The next number to hand out is 516. 515 is #1400's. 511 to 514 are #1072's four, renumbered onto them in one pass at `a2c020d0f`. 508 is #1378's `pages-no-copy`. 509 was taken twice in one pass, by #1387's `509-vault-shred-log-vault` and #1393's `509-search-index-scope`, before either was in this table. It is resolved: #1387 keeps 509 and #1393 renamed to `510-search-index-scope.ts` with `id: 510` at `a35b665b8`, so 510 is theirs and nothing else takes it. Rows 503, 504 and 506 are main's own, merged as #1360, #1384 and #1194. Rows 505, 507 and 508 are on pushed heads; 505 is on two of them, which is the collision above. Two lanes picked a number off this file's stale row tonight: 504 before it was allocated, and 507 by slice 4 after, which is why this table is on main rather than only on a resolution map.

## 498, and why this file exists

498 was allocated twice in one night. Slice 5 took it for two columns on the erase log, and chain B had already pushed an audience/reach table on the same number. Both were pushed before either lane knew about the other, so it was a real collision and not a plan: two different migrations on one id. It resolved by slice 5 keeping 498 and chain B renumbering to 500.

That was the third collision of the night, after 423 and 490, and the pattern in all three is the same. The number was assigned in a conversation instead of read from a list. A thread from three hours ago is not visible to a lane opening a branch; this file is, because it is in the tree that lane just cloned.

## 490, retired

490 carried two different migrations at once: a copy of `peer-sync-mode` that a renumber pass moved there from 423, and a `closed_at` migration chain B had put on the same number. The peer-sync-mode copy lands on 496 with #697, and the heads that carried the 490 copy drop it once that lands. Nothing new takes 490.
