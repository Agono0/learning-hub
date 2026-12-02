# Reserved migration numbers

Read this before you choose a number. Take one above the ceiling in the table, or ask for one, rather than picking the next number that looks free. A number that looks free is usually a number another branch was already given in conversation.

Lanes read this file and never write it. It has one writer, the lane that keeps the shared-file resolution map, and it changes in a map pass or in a fix PR. A file that fifteen branches edit at once is a conflict generator, and this one has to be right.

| number | owner                                                             | state                                                              |
| ------ | ----------------------------------------------------------------- | ------------------------------------------------------------------ |
| 495    | slice 8                                                           | access-revision migration, pushed                                  |
| 496    | #697 `feat/l26-sync-settings`                                     | `peer-sync-mode` moved off 423                                     |
| 497    | chain B `batch/learning-hub-share-lifecycle`                      | `closed_at` moved off 490, pushed                                  |
| 498    | slice 5                                                           | `vault_id` and `vault_name` on the erase log, pushed               |
| 499    | chain B                                                           | `source_deck_id` on `share_channel_manifests`, pushed              |
| 500    | chain B                                                           | audience/reach table, renumbering off 498                          |
| 501    | lane 11                                                           | `card_reports`                                                     |
| 502    | chain B                                                           | `deck_change_log` for 10.52                                        |
| 503    | main (#1360)                                                      | `lesson-progress-learner`, merged `4c042394c`                      |
| 504    | main                                                              | `share-channel-invite-expiry`, written, patch waiting              |
| 505    | chain B                                                           | `share-channel-subscription-unsubscribe`, USB-001 r4               |
| 506    | main (#1194)                                                      | COL-122 search index, merged `acf7a1fd6`                           |
| 507    | slice 4                                                           | `saved-searches`, COL-125, renumbered off 504                      |
| 508    | #1378 `feat/l2-saved-search-scope`                                | `pages-no-copy`, in play on a pushed head                          |
| 509    | #1387 `batch/vault-surfaces` and #1393 `feat/search-shared-scope` | double-allocated: `vault-shred-log-vault` and `search-index-scope` |
| 510    | held                                                              | for whichever of #1387 or #1393 does not land first on 509         |

The next number to hand out is 511. 508 is #1378's `pages-no-copy`. 509 was taken twice in one pass: #1387 pushed `509-vault-shred-log-vault` and #1393 pushed `509-search-index-scope` before either was in this table. The first of them to land keeps 509 and the other re-cuts its migration as 510, which is held for it; nothing else takes 510. Rows 504, 505 and 507 are decided and owned but not yet visible on a pushed head. Rows 503 and 506 are main's own, merged as #1360 and #1194. Two lanes picked a number off this file's stale row tonight: 504 before it was allocated, and 507 by slice 4 after, which is why this table is on main rather than only on a resolution map.

## 498, and why this file exists

498 was allocated twice in one night. Slice 5 took it for two columns on the erase log, and chain B had already pushed an audience/reach table on the same number. Both were pushed before either lane knew about the other, so it was a real collision and not a plan: two different migrations on one id. It resolved by slice 5 keeping 498 and chain B renumbering to 500.

That was the third collision of the night, after 423 and 490, and the pattern in all three is the same. The number was assigned in a conversation instead of read from a list. A thread from three hours ago is not visible to a lane opening a branch; this file is, because it is in the tree that lane just cloned.

## 490, retired

490 carried two different migrations at once: a copy of `peer-sync-mode` that a renumber pass moved there from 423, and a `closed_at` migration chain B had put on the same number. The peer-sync-mode copy lands on 496 with #697, and the heads that carried the 490 copy drop it once that lands. Nothing new takes 490.
