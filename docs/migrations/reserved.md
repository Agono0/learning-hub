# Reserved migration numbers

Read this before you choose a number. Take one above the ceiling in the table, or ask for one, rather than picking the next number that looks free. A number that looks free is usually a number another branch was already given in conversation.

Read it from `origin/main` (`git show origin/main:docs/migrations/reserved.md`), not from your own branch. A branch cut before the last change to this file carries the table as it was then: one lane read "the next number is 508" from its own tree after this file on main already said 511, which is the same stale-row failure this file exists to stop, one level down.

Numbers are allocated, not chosen, and the allocation and the row are one commit.

Ask the integration lead for a number and get it in writing. Then write your own row here and your migration under that number in the same commit, and nothing else in this file. Nobody picks a number themselves, and nobody writes another lane's row.

This replaces the single-writer rule that used to stand here ("lanes read this file and never write it"). That rule made the file correct and the process wrong: one writer for a file every lane needs becomes a queue, and a queue nobody honours at 04:00 produces exactly what it produced tonight, five numbers taken twice in one evening and two lanes reading a stale row from their own branch. Central allocation keeps the number unique without the queue, because the only thing that has to be serial is the allocation, not the row. The row is written by the lane that owns it, in the same commit as the migration, so a number cannot be claimed without a file and a file cannot land without a row.

| number | owner                                            | state                                                                                                  |
| ------ | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| 495    | slice 8                                          | access-revision migration, pushed                                                                      |
| 496    | #697 `feat/l26-sync-settings`                    | `peer-sync-mode` moved off 423                                                                         |
| 497    | chain B `batch/learning-hub-share-lifecycle`     | `closed_at` moved off 490, pushed                                                                      |
| 498    | slice 5                                          | `vault_id` and `vault_name` on the erase log, pushed                                                   |
| 499    | chain B                                          | `source_deck_id` on `share_channel_manifests`, pushed                                                  |
| 500    | chain B                                          | audience/reach table, renumbering off 498                                                              |
| 501    | lane 11                                          | `card_reports`                                                                                         |
| 502    | chain B                                          | `deck_change_log` for 10.52                                                                            |
| 503    | main (#1360)                                     | `lesson-progress-learner`, merged `4c042394c`                                                          |
| 504    | main                                             | `share-channel-invite-expiry`, written, patch waiting                                                  |
| 505    | chain B                                          | `share-channel-subscription-unsubscribe`, USB-001 r4                                                   |
| 506    | main (#1194)                                     | COL-122 search index, merged `acf7a1fd6`                                                               |
| 507    | slice 4                                          | `saved-searches`, COL-125, renumbered off 504                                                          |
| 508    | #1378 `feat/l2-saved-search-scope`               | `pages-no-copy`, in play on a pushed head                                                              |
| 509    | #1387 `batch/vault-surfaces`                     | `vault-shred-log-vault`, keeps 509                                                                     |
| 510    | #1393 `feat/search-shared-scope` (slice 4)       | `search-index-scope`, re-cut off 509 at `a35b665b8`                                                    |
| 511    | #1072 `feat/l6-learning-capture-12`              | `annotation-log`                                                                                       |
| 512    | #1072 `feat/l6-learning-capture-12`              | `highlight-trash`                                                                                      |
| 513    | #1072 `feat/l6-learning-capture-12`              | `highlight-shown-snooze`                                                                               |
| 514    | #1072 `feat/l6-learning-capture-12`              | `source-position-word`                                                                                 |
| 515    | #1400 `batch/l5-permissions`                     | `page-grants-and-members`                                                                              |
| 516    | #1426 `batch/rel-diagnostics-privacy` (draft)    | `planned-block-zone`                                                                                   |
| 525    | #1465 `feat/planner-day-fit`                     | `planner-day-store`, claimed in #1456                                                                  |
| 528    | #1466 `feat/exam-recovery-history`               | `exam-attempt-diacritics-policy`, renumbered 526 -> 528 at merge: 526 is digest runs                   |
| 517    | #1058 `feat/L5g`                                 | anonymous share-link reads, allocated 03 Dec                                                           |
| 518    | #1238 `feat/rebuild-deck-export-policy`          | deck export permission, allocated 03 Dec                                                               |
| 629    | section 3 slice S2                               | capture_queue, allocated 04 Dec                                                                        |
| 519    | #1197 `feat/l7c-site-nav-embeds`                 | `site-nav-redirects`, allocated 03 Dec (renumbered off 458)                                            |
| 566    | #1509 `feat/rmd-005-missed-catchup`              | `reminder-catchup-acks`, renumbered 528 -> 566 at merge (528 is main's exam attempt diacritics policy) |
| 520    | #1197 `feat/l7c-site-nav-embeds`                 | `site-search-notfound`, allocated 03 Dec (renumbered off 459)                                          |
| 553    | #1463 `plan/spec-19-scheduling-slippage` (draft) | `plan-history`, renumbered 527 -> 553 at merge: main's 527 is review approvals                         |
| 554    | main (#1873)                                     | `terms`, merged `8b09a8f0c`                                                                            |
| 555    | main (#1879)                                     | `invoices` and `invoice_lines`, records only                                                           |

| 543 | #1352 `feat/l9d-tutor-notes` | `session-notes-followups`, renumbered off 456 at merge: 456 is deck-presets; 543 allocated 03 Dec |

| 544 | #1651 `feat/fpf-forms-prefill` | `form-prefill`, renumbered off 530 at merge: 530 is document positions; 544 allocated 03 Dec |

| 545 | #1767 `a4/c8-workspace-admin` | `member-end-date`, renumbered off 536 at merge: 536 is certificate-learner-key; 545 allocated 03 Dec |
| 547 | #1646 `feat/lwd-001-weekly-pattern` | `deck-weekly-pattern`, renumbered off 530 (main took 530), from the 547-560 block |
| 548 | #1365 `feat/share-channel-hosting` | `channel-close`, renumbered into the 547-560 block |
| 549 | #1365 `feat/share-channel-hosting` | `channel-source-deck`, renumbered into the 547-560 block |
| 550 | #1365 `feat/share-channel-hosting` | `channel-audience`, renumbered into the 547-560 block |
| 551 | #1365 `feat/share-channel-hosting` | `deck-change-log`, renumbered into the 547-560 block |
| 552 | #1365 `feat/share-channel-hosting` | `subscription-end`, renumbered into the 547-560 block |
| 561 | #1438 `batch/community-catalogue` | `party-raids`, SOC-1404, renumbered 518 -> 561 at merge: 518 is deck export |
| 562 | #1438 `batch/community-catalogue` | `event-results`, SOC-1406, renumbered 519 -> 562 |
| 563 | #1438 `batch/community-catalogue` | `group-link-previews`, SOC-1707, renumbered 520 -> 563 |
| 564 | #1438 `batch/community-catalogue` | `course-share-links`, LMS-147, renumbered 521 -> 564 |
| 565 | #1438 `batch/community-catalogue` | `theme-collections`, MKT-1400, renumbered 522 -> 565 |
| 608 | #1791 `feat/exam-workspace-scope` | `exam-workspace-scope`, renumbered 543 -> 608 (543 is session-notes-followups, 607 learner-study-state) |
| 609 | `feat/billing-hand-settlements` | `invoice-settlements`, MKP-001, renumbered 607 -> 609 at merge: 607 is `learner-study-state`, 608 is `exam-workspace-scope` |
| 610 | `feat/unit-c7` (#1789) | `online-themes`, MKT-701, renumbered 537 -> 610 at merge: main passed 537 long ago |
| 620 | #2025 `feat/capture-conversion` | `capture-conversion`, CNV-001/CNV-007, renumbered 619 -> 620 at merge: lane 19's `619-capture-mail.ts` merged at `035ed139` first |
| 632 | section 3 slice S11 `feat/s3-camera-batch` | `capture-attachments`, capture attachments, allocated 04 Dec |
| 640 | section 4 slice S11 `feat/section-4-design` | `capture-private-context`, CAP-27, allocated 04 Dec |
| 641 | section 4 slice S24 `feat/section-4-design` | `capture-provenance`, CAP-35, allocated 04 Dec |
| 642 | section 4 slice S56 `feat/section-4-design` | `drop-api-tokens`, drops the fake `api_tokens` table from 097; taken from the section 4 run after 641, no written allocation, integrator to confirm |
| 661 | section 6 slice S6-D `feat/section-6-product-areas` | `s6d-page-shell`, PAGE-2 change digest and dismissals, allocated 04 Dec |
| 662 | section 6 slice S6-E | `workspace-rules`, WS-1 suspension, legal hold, terms and acceptances, allocated 04 Dec |
| 663 | section 6 slice S6-E | `limit-warning-ledger`, WS-2, allocated 04 Dec |
| 664 | section 6 slice S6-E | `invite-mail-events`, WS-2, allocated 04 Dec |
| 665 | section 6 slice S6-B | `ink-search`, SRCH-1 handwriting opt-in and recognized text, allocated 04 Dec |
| 666 | section 6 slice S6-I | `database-structure-lock`, LEARN-1, allocated 04 Dec |
| 667 | section 6 slice S6-I | `course-authoring`, LEARN-2 changelog, release note, feedback inbox, allocated 04 Dec |
| 668 | section 6 slice S6-I | `item-reports`, LEARN-2 wrong-answer reports, allocated 04 Dec |
| 669 | section 6 slice S6-J | `plan-shares`, LIB-1 plan shares and invites, allocated 04 Dec |
| 670 | section 6 slice S6-J | onboarding state `workspace_members.onboarded_at`, `onboarding_tips` (LIB-2, ONB-1), reserved |
| 671 | section 6 slice S6-I | `database-property-conversions`, LEARN-1 property type change with undo, allocated 04 Dec |
| 672 | section 6 slice S6-L | `workspace-subscriptions`, SUB-1 subscription row, allocated 04 Dec |
| 673 | section 6 slice S6-Q | `ink-regions`, ZNE-001..008 ink region table, allocated 04 Dec |
| 674 | section 6 slice S6-F | `operator-actions`, OPS-1 operator console action record, allocated 04 Dec |
| 676 | section 6 slice S6-L | `capture-snapshot`, SNAP-1 snapshot retention, allocated 04 Dec |
| 677-679 | section 6 slice S6-T | reserved for ZNE-004 and ZNE-005, unused numbers are returned, allocated 04 Dec |
| 680-682 | section 6 slice S6-U | reserved for SET-3 readers and bulk share, unused numbers are returned, allocated 04 Dec |
| 684 | section 6 slice S6-AC | `audio-pack-marketplace`, AUDIO-1 sound pack listings and versions, allocated 04 Dec (685 taken by S6-AE) |
| 685 | section 6 slice S6-AE | `vault-at-rest-log`, ENC-062 at-rest conversion log, allocated 04 Dec |
| 686 | section 6 slice S6-AD | `plan-copies`, LIB-1 copy into account, allocated 04 Dec (688 returned unused; 687 taken by S6-AN) |
| 687 | section 6 slice S6-AN | `placement-results`, ONB-1 learner placement (LMS-081), allocated 04 Dec |
| 689 | section 6 slice S6-X | `history-cap`, VRS-007 note_system_settings.history_cap_bytes, allocated 04 Dec |
| 690 | section 6 slice S6-X | `relation-edges`, KNW-531 page_relation_edges with a backfill from page_relations, allocated 04 Dec |
| 691 | section 6 slice S6-AJ | `external-link-checks`, PAGE-2 external link check results, allocated 04 Dec |
| 692 | section 6 slice S6-AJ | `home-prefs`, PAGE-2 home layout and pinned cards, allocated 04 Dec |
| 693 | section 6 slice S6-AJ | `workspace-home-notes`, PAGE-2 the home note, allocated 04 Dec |
| 694 | section 6 slice S6-AJ | `workspace-human-ids`, PAGE-2 the workspace human id format, allocated 04 Dec |
| 696 | section 6 slice S6-AM | `settings_sync_writes`, SET-2 sync log, allocated 04 Dec |
| 711 | link storage lane `feat/link-aliases-711` | `page-aliases`, KNW-282: the normalized form of every alias on `workspace_page_aliases`, allocated 05 Dec |
| 712 | link storage lane `feat/link-aliases-711` | `link-card-targets`, KNW-320: the (kind, id) index a card's reference list reads, lands after 711, allocated 05 Dec |
| 713 | `feat/skill-graph-editor` | `skill-subject-graph`, KNW-351 skill graph editor (three new tables), allocated 05 Dec in the 710-716 block |
| 723 | #4464 `recut/4305` | `account-deletion`, the four deletion tables (requests, runs, pauses, audit), allocated 06 Dec, successor of #4305 |
| 726 | #4464 `recut/4305` | `course-owner`, nullable `owner_actor_id` on `courses` so the deletion pause can be read, allocated 06 Dec |
| 717 | main (#4342) | `form-key-unique`, atomic form and course-copy writes with unique form keys, landed `6f775053b58`, row backfilled 06 Dec |
| 718 | main (#3933) | `party-raids-workspace`, party raids scoped to a workspace, landed `75d2b0d4a1f`, row backfilled 06 Dec |
| 722 | this lane `recut/3741-template-updates` (#4497) | `template-updates-change-log-and-merge`, spec 49.05 VTB-500 to VTB-540: release level, change note, tagged entries and generated summary, post-publish status (withdrawn, yanked) and the rights confirmation, plus the install check state, small-update preference, applied-update status and the pre-update snapshot table, all additive with defaults, reserved 06 Dec |
| 725 | main (#3959) | `invite-accepted-identity`, who accepted a workspace invite is written by the server, landed `9ca036d5a7d`, row backfilled 06 Dec |
| 727 | main (#3217) | `xp-dedupe`, lesson XP awarded once per completion cycle, landed `c35f684a458`, row backfilled 06 Dec |
| 728 | main (#4025) | `source-trash-workspace`, landed `da0fc0c14f9`, row backfilled 06 Dec |
| 732 | #4507 `recut2/vault-versions` | `vault-item-versions`, the versions a private vault item keeps, allocated 06 Dec to the re-cut of #4454 |
| 730 | #4407 `recut/4407-plan-share-snapshot` | `plan-share-snapshot`, one nullable `snapshot` TEXT column on `plan_shares`, moved 725 -> 730 because main holds 725 (`invite-accepted-identity`), allocated 06 Dec |
| 735 | #4509 `recut2/announcements-735` | `announcement-delivery`, moved 717 -> 733 -> 735 because 733 is #4452 and 734 is #4320, allocated 06 Dec to the re-cut of #4374 |
| 720 | #4510 `recut2/reading-inbox` | `reading-inbox`, the reading queue and its two indexes, allocated 06 Dec to the re-cut of #4388 |
| 736 | #4508 `recut2/task-templates` | `task-templates`, moved 729 -> 736 because 729 is claimed twice, here and the draft #4457, allocated 06 Dec to the re-cut of #4363; preserved during serialized main recovery |
| 737 | #4320 `recut/4320-queue-indexes-737` | `queue-indexes`, the two indexes the hot reads were missing, renumbered off 717 because main holds it (`form-key-unique`) |
| 741 | #3728 `feat/spec-20-courses-lms-feedback-offline-insight` | `exam-attempt-learner`, one nullable `learner_id` on `course_exam_attempts`, allocated 06 Dec in the 741-744 block |
| 742 | #3728 `feat/spec-20-courses-lms-feedback-offline-insight` | `exam-attempt-passed-nullable`, `course_exam_attempts.passed` becomes nullable, allocated 06 Dec |
| 743 | #3728 `feat/spec-20-courses-lms-feedback-offline-insight` | `exam-attempt-deleted-at`, one nullable `deleted_at` on `course_exam_attempts`, allocated 06 Dec |
| 744 | #3728 `feat/spec-20-courses-lms-feedback-offline-insight` | `exam-attempt-answers`, one nullable JSON answers column on `course_exam_attempts`, allocated 06 Dec |
| 745 | #4419 `recut/3716-row-page-templates` | `database-templates` and `row-templates`, DBS-075..084 and DBS-344..353, moved 721 -> 745 because 720 and 722 landed on main while it was open, allocated 06 Dec |
| 746 | sweep `recut/study-break-minutes-746` | `study-session-break-minutes`, one nullable integer `break_minutes` on `study_sessions`, allocated 06 Dec (revive of the 727 head, which collided with main's `xp-dedupe`) |
| 747 | #4457 `feat/guild-members-unique-alias` | `guild-members-unique-alias`, one unique index on `guild_members.alias`, moved 729 -> 747 because main's ids run to 746; it refuses to run while two rows share an alias and names them rather than deleting, merging or renaming a row, allocated 06 Dec |
| 748 | sweep `fix/focus-protocol-record` | `focus-session-protocol`, one nullable JSON column `protocol` on `focus_sessions`, allocated 06 Dec (#2311: the five pre-session toggles record what was true at the start) |

| 724 | #3742 `feat/plan-calendar-export-dst` | `plan-import-source-uid`, allocated to this lane; nullable UID column and unique index on planned_blocks |
| 751 | `fix/reading-inbox-workspace-scope` | `reading-queue-workspace-url-key`, replace global URL uniqueness with per-workspace URL identity, allocated 07 Dec 2026 |
| 764 | #5407 `fix/commute-request-id` | `commute-request-id`, one nullable `request_id` on `circadian_audio_sessions` with a unique index; moved 750 -> 764 because main holds 750 (`intake-owner`), allocated 08 Dec 2026 |

517 and 518 were allocated on 03 Dec to #1058 and #1238. 519 to 522 were allocated to #1318 the same night and released again before it merged: #1318 turned out to duplicate #1072's four tables, so #1072 keeps 511 to 514 and #1318 rebases with no migrations of its own, and 460 to 463 retire with the move it no longer needs. #1438 had claimed 518 to 522 on its head; 518 is #1238's, 519 and 520 are #1197's and the ceiling is 547, so its five took 561 to 565 from the 561-575 block and it renumbered before merging. The ceiling on main is 506, the allocated ceiling is 518, and the next number to hand out is 519. 508 is #1378's `pages-no-copy`. 509 was taken twice in one pass, by #1387's `509-vault-shred-log-vault` and #1393's `509-search-index-scope`, before either was in this table. It is resolved: #1387 keeps 509 and #1393 renamed to `510-search-index-scope.ts` with `id: 510` at `a35b665b8`, so 510 is theirs and nothing else takes it. Six numbers above the old ceiling were already on heads when these rows were written: 511 to 514 are one lane's four migrations on #1072, 515 is #1400, 516 is a draft. Each has a single owner and none collides with another head, so they are recorded rather than renumbered. Rows 503 and 506 are main's own, merged as #1360 and #1194. 554 is main's own too, merged as #1873. Two lanes picked a number off this file's stale row tonight: 504 before it was allocated, and 507 by slice 4 after, which is why this table is on main rather than only on a resolution map.

Verified against the tree on 03 Dec: 504 on disk is `504-marketplace-moderators.ts` (#1384, merged `53627dc71`), so the `share-channel-invite-expiry` reservation on 504 is withdrawn and that work needs a number above the ceiling; 505 has no file on main, and both chain B's `505-subscription-end.ts` and #1400's `505-page-grants-and-members.ts` are pushed, so 505 is a live collision.

## 498, and why this file exists

498 was allocated twice in one night. Slice 5 took it for two columns on the erase log, and chain B had already pushed an audience/reach table on the same number. Both were pushed before either lane knew about the other, so it was a real collision and not a plan: two different migrations on one id. It resolved by slice 5 keeping 498 and chain B renumbering to 500.

That was the third collision of the night, after 423 and 490, and the pattern in all three is the same. The number was assigned in a conversation instead of read from a list. A thread from three hours ago is not visible to a lane opening a branch; this file is, because it is in the tree that lane just cloned.

## 490, retired

490 carried two different migrations at once: a copy of `peer-sync-mode` that a renumber pass moved there from 423, and a `closed_at` migration chain B had put on the same number. The peer-sync-mode copy lands on 496 with #697, and the heads that carried the 490 copy drop it once that lands. Nothing new takes 490.
| 753 | `fix/turn-in-assignment-teachers-and-withdraw-scope` | `page-assignments`, the assignment row that owns a turn-in's teachers and deadline (#5695); above the ceiling at 752, allocated in writing by the integration lead 07 Dec 2026 |
| 754 | #2421 `feat/content-tenancy-expand` | `content-tenancy-expand`, one nullable `workspace_id` on the thirteen content tables of `schema/01-content.ts` (MIG-002 expand step, backfilled only when the install has exactly one workspace), allocated 07 Dec 2026 |
| 755 | `feat/coherence-priming-record` | `priming-sessions`, one table and one index for the paced-breathing sessions the Coherence studio now records; the next free number above main's 754, allocated 07 Dec 2026 |
| 757 | `fix/deck-workspace-write` | `deck-name-per-workspace`, the unique deck-name index moves from `(name)` to `(workspace_id, name)` so two workspaces can each hold the same deck name (#2421); no data fix, the old index was stricter; allocated 07 Dec 2026 |
| 760 | #6955 `feat/scenes-workspace-dimension` | `scenes-workspace-dimension`, `scenes` rebuilt with a `NOT NULL` `workspace_id` and `scene_slots`/`scene_prefs` given a nullable one, every row stamped with the resolved workspace (the install's own `local` when there is no workspace or no scene row to attribute, and an abort rather than a pick when several workspaces hold scene rows) (#6955); allocated 08 Dec 2026, landed 08 Dec 2026 as `95f6c96d2` |
| 763 | #7088 `fix/planner-moved-block-survives` | `planned-block-moved-marker`, three nullable columns on `planned_blocks` (`moved_from_date`, `moved_from_start_minute`, `moved_at`) so a block a person moved survives a rebuild; allocated 08 Dec 2026 |
| 765 | #6819 `reauth/saved-search-run-quota` | `saved-search-runs`, one row per served saved-search run, the counter the monthly `saved_search_runs_monthly` cap reads (COL-435, USE-001); refused runs write no row, so the counter cannot move on a refusal; the draft carried 758, which is `merge-report-error-code` on main, and 763/764 are unallocated but this took the number the batch plan recorded; allocated 08 Dec 2026 |
| 766 | #2421 `feat/actor-content-expand` | `actor-content-expand`, one nullable `workspace_id` on the seven tables that hold a person's own rows (`goals`, `habits`, `quotes`, `ideas`, `palaces`, `focus_allowlists`, `focus_blocklist`) plus a nullable `actor_id` on the two focus tables (MIG-002 expand step for the tables 754 did not cover; backfilled only when the install has exactly one workspace, `actor_id` never backfilled), allocated 08 Dec 2026 |
| 767 | #7287 `feat/audit-principal-chain` | `audit-chain-scope`, the audit chain key becomes `(scope, scope_key)` with a nullable `workspace_id`, so a certificate revocation can be keyed to its learner and a pass mark to its course; one table rebuild, both indexes rebuilt on the chain key, both append-only triggers recreated. Took 767 rather than 766 because 766 is allocated to the content expand (#2421) and main's highest landed migration is 765; allocated 08 Dec 2026 |
| 768 | #5493 `fix/session-routes-workspace-scope` | `focus-session-workspace-scope`, one nullable `workspace_id` and one index on `focus_session_records` so the session routes can say whose record they read or delete; no backfill, a row written before the column stays the install's and is not handed to a workspace; moved 766 -> 768 before landing: 766 is the content expand (#7337) and 767 the audit chain's, allocated 08 Dec 2026 |
| 769 | #2421 `feat/exam-packs-workspace` | `offline-exam-packs-workspace`, one nullable `workspace_id` on the forty-one tables of `schema/57-offline-exam-packs-spec-24-07-are-086-to-are.ts` that hold a person's own rows (MIG-002 expand step for the family; backfilled only when the install has exactly one workspace, otherwise the column stays NULL); the other eighteen tables in that file stay install-level on purpose and the migration names each with the reason it is not a workspace's row. Took 769: 766 is the content expand, 767 the audit chain's and 768 the focus-session record's, allocated 08 Dec 2026 |
| 761 | #6956 `feat/feature-flags-workspace` | `feature-flags-workspace`, one table rebuild: `feature_flags` gains a required `workspace_id` and its key becomes `(workspace_id, name)`, because SQLite cannot alter a primary key. Every existing row is stamped with the install's one workspace, or with `'local'` when the install holds no workspace row (the id a single-device install reads); several workspaces with flag rows refuse before any DDL and name the rows, because on such an install no read asks for `'local'` and the stamp would move every flag out of every workspace's reach. The store's readers and writers now take the workspace and no read path treats `'local'` as every workspace. No index beyond the implicit key existed to recreate. Took the number 760's own comment already reserved for it; allocated 08 Dec 2026 |
| 771 | #7052 `feat/scene-builtins-per-workspace` | `scene-builtins-per-workspace`, three table rebuilds so a built-in scene is one row per workspace: `scenes` keyed on `(workspace_id, id)` with the id unchanged (a stable id survives a workspace move and every saved reference keeps working), `scene_slots` on `(workspace_id, slot)` and `scene_prefs` on `(workspace_id, scene_id)` with `workspace_id` required, so hiding a built-in in one workspace does not hide it in another. Existing built-in rows are copied into every other workspace that does not hold them; slot and hidden rows that predate the required column are stamped with the install's one workspace, or `'local'` when it holds none or several. The three indexes 045/303 and 56 created are recreated after each rename. Took 771 because 770 is the curriculum expand on its own branch; allocated 08 Dec 2026 |
| 772 | #6092 `fix/restore-honours-purge` | `page-purge-ledger`, one new table `page_purges` keyed `(workspace_id, page_id)` holding the title, the trash operation and the time of every purge. No backfill: a purge that happened before this migration left no marker and cannot be reconstructed, so the ledger starts where the code that writes it starts. The table is kept across a Full Replace (`RESTORE_KEEPS_TABLES`) and re-applied to the restored data, and the vault import reads it before it writes. Took 772: 771 is the scene built-ins on its own branch; allocated 08 Dec 2026 |
| 770 | #7366 `fix/curriculum-tenancy` | `curriculum-tenancy-expand`, one nullable `workspace_id` on the twenty-one tables of the curriculum family that had none (`exam_dates` has carried one since 608), backfilled only when the install holds exactly one workspace, plus a decision for all twenty-two tables in `schema/tenancy.ts`; took 770 because 768 was allocated twice in one evening - #5493 landed as `focus-session-workspace-scope` and the tenancy lane, which had also written 768, moved to 769 - so this moved 768 -> 770 rather than sit one below a number another lane was about to land; allocated 08 Dec 2026 |
| 773 | #5493 `fix/session-notes-workspace-scope` | `focus-session-note-workspace-scope`, one nullable `workspace_id` and one index on `focus_session_notes` so the note routes can say whose note they read, edit or delete; the backfill copies a session's workspace onto the notes that have that session and leaves an unattached note null, because nothing else on the row says whose it is. Took 773: this first went up as 769, which landed on main as the offline exam packs' (#2421) while the pull request was open; 770 is the curriculum expand's on its own branch, and 771 and 772 are the scene built-ins' and the purge ledger's; allocated 08 Dec 2026 |
| 774 | #7072 `fix/mastery-workspace-scope` | `mastery-key-workspace`, the mastery row's key moves from `skill_id` alone to the skill inside a workspace: `mastery_skill_idx` is dropped and replaced by two partial unique indexes, `mastery_skill_install_uq` on `(skill_id)` where `workspace_id` is NULL and `mastery_skill_scope_uq` on `(workspace_id, skill_id)` where it is not, because SQLite treats every NULL as distinct and the install-scope row still has to be one per skill. No backfill and no learner column: a row with no workspace stays the install's own. Took 774: 773 is the session note's and 770-772 are the curriculum expand, the scene built-ins and the purge ledger; allocated 08 Dec 2026 |
| 775 | #7636 `fix/project-tenancy` | `promoted-project-workspace-backfill`, one data backfill and no DDL: a `projects` row promoted from an idea takes that idea's `workspace_id`, where the project has none of its own and the idea has one. Until #7636 the promotion inserted the row with no workspace at all, so a project grown from a workspace's idea was attributed to the install's own rows and disappeared from the workspace's list; the link that recovers it is `projects.idea_id`, so the attribution is recovered rather than invented. A project with no idea, or an idea with no workspace, is left untouched. How many rows it touches is not knowable from the repository; the count is the rows with a null workspace and a non-null idea workspace. Took 775: 774 is the mastery key's, landed, and 770-773 are the curriculum expand, the scene built-ins, the purge ledger and the session note's; allocated 08 Dec 2026 |
| 776 | #7626 `feat/billing-quotes` | `billing-quotes`, one new table `billing_quotes` keyed on its own id, holding the workspace, the number, the plan, the seats, the period and the lines, so a quote is its own document and takes no number from the invoice sequence: it writes no `invoices` row and starts no subscription when it is accepted. Additive and idempotent. Took 776 rather than 775, which it was written as: 775 is the promotion backfill's (#7636, landed first), so the branch was renumbered at land time - file, `id`, import and registry entry. Allocated 08 Dec 2026 |
| 777 | #7580 `feat/course-staff-grant-scope` | `course-staff-grants`, one new table `course_staff_grants` keyed on `(course_id, actor_id)` holding who granted it and when, so `courses.staff` stops being a licence on every course and becomes a seat that names the courses it covers. No backfill: a staff holder who has never been granted a course keeps nothing, and the install owner grants the first one on each course, because the owner arm of `courseRoleForWrite` is what makes an unstaffed course staffable at all. Additive and idempotent. Took 777: 776 is the billing quotes' and 770-775 are the curriculum expand, the scene built-ins, the purge ledger, the session note's, the mastery key's and the promotion backfill's; allocated 08 Dec 2026 |
