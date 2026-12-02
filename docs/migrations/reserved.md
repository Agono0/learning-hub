# Reserved migration numbers

Read this before you choose a number. Take one above the ceiling in the table, or ask for one, rather than picking the next number that looks free. A number that looks free is usually a number another branch was already given in conversation.

Read it from `origin/main` (`git show origin/main:docs/migrations/reserved.md`), not from your own branch. A branch cut before the last change to this file carries the table as it was then: one lane read "the next number is 508" from its own tree after this file on main already said 511, which is the same stale-row failure this file exists to stop, one level down.

The lane that takes a number writes its row here, in the same commit that uses it. The resolution map pass still runs, but it reconciles the table against what is on disk rather than being the only writer.

The rule changed on 2026-12-02 because a single-writer rule left the table stale: it still said 511 was next while 511 through 517 were already allocated, three lanes picked a number from it, and one collision is still being untangled. A row written by the lane that owns the number costs one merge conflict at worst; a row nobody wrote costs a collision. The information being right matters more than the file being written by one hand.

| number | owner                                        | state                                                 |
| ------ | -------------------------------------------- | ----------------------------------------------------- |
| 495    | slice 8                                      | access-revision migration, pushed                     |
| 496    | #697 `feat/l26-sync-settings`                | `peer-sync-mode` moved off 423                        |
| 497    | chain B `batch/learning-hub-share-lifecycle` | `closed_at` moved off 490, pushed                     |
| 498    | slice 5                                      | `vault_id` and `vault_name` on the erase log, pushed  |
| 499    | chain B                                      | `source_deck_id` on `share_channel_manifests`, pushed |
| 500    | chain B                                      | audience/reach table, renumbering off 498             |
| 501    | lane 11                                      | `card_reports`                                        |
| 502    | chain B                                      | `deck_change_log` for 10.52                           |
| 503    | main (#1360)                                 | `lesson-progress-learner`, merged `4c042394c`         |
| 504    | main                                         | `share-channel-invite-expiry`, written, patch waiting |
| 505    | chain B                                      | `share-channel-subscription-unsubscribe`, USB-001 r4  |
| 506    | main (#1194)                                 | COL-122 search index, merged `acf7a1fd6`              |
| 507    | slice 4                                      | `saved-searches`, COL-125, renumbered off 504         |
| 508    | #1378 `feat/l2-saved-search-scope`           | `pages-no-copy`, in play on a pushed head             |
| 509    | #1387 `batch/vault-surfaces`                 | `vault-shred-log-vault`, keeps 509                    |
| 510    | #1393 `feat/search-shared-scope` (slice 4)   | `search-index-scope`, re-cut off 509 at `a35b665b8`   |

The ceiling is 520: take the next free number at or below it, and write your row in the same commit. This file no longer names a "next number", because a named next number is what three lanes took tonight while 511 to 517 were already allocated. 508 is #1378's `pages-no-copy`. 509 was taken twice in one pass, by #1387's `509-vault-shred-log-vault` and #1393's `509-search-index-scope`, before either was in this table. It is resolved: #1387 keeps 509 and #1393 renamed to `510-search-index-scope.ts` with `id: 510` at `a35b665b8`, so 510 is theirs and nothing else takes it. Rows 504, 505 and 507 are decided and owned but not yet visible on a pushed head. Rows 503 and 506 are main's own, merged as #1360 and #1194. Two lanes picked a number off this file's stale row tonight: 504 before it was allocated, and 507 by slice 4 after, which is why this table is on main rather than only on a resolution map.

## 498, and why this file exists

498 was allocated twice in one night. Slice 5 took it for two columns on the erase log, and chain B had already pushed an audience/reach table on the same number. Both were pushed before either lane knew about the other, so it was a real collision and not a plan: two different migrations on one id. It resolved by slice 5 keeping 498 and chain B renumbering to 500.

That was the third collision of the night, after 423 and 490, and the pattern in all three is the same. The number was assigned in a conversation instead of read from a list. A thread from three hours ago is not visible to a lane opening a branch; this file is, because it is in the tree that lane just cloned.

## 490, retired

490 carried two different migrations at once: a copy of `peer-sync-mode` that a renumber pass moved there from 423, and a `closed_at` migration chain B had put on the same number. The peer-sync-mode copy lands on 496 with #697, and the heads that carried the 490 copy drop it once that lands. Nothing new takes 490.
