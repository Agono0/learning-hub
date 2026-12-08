# The 275 pull requests the owner cannot see: what main does not have
Written 2026-12-08. Companion to `docs/INVISIBLE-BRANCHES.md` (pull request #8569, merged).
An account the owner cannot see opened pull requests here. Their records are invisible: `404` on the API and nothing in the web UI, while their commits and `refs/pull/<n>/head` stay public. 275 numbers have a head ref and no visible record. This file measures how much of that work main already has.
## The chain, each step correcting the one before it
1. `git ls-remote origin "refs/pull/*/head"` gave 6919 refs. 275 of those numbers have no visible pull request record.
2. `git merge-base --is-ancestor <head> origin/main` said 29 heads are in main's history and 246 are not. Ancestry proves work is in. It cannot prove work is out: main lands work as single-parent squash commits, so a head that landed is still "not an ancestor".
3. `git cherry -v origin/main <head>` on the 246 found 137 branches whose every patch is already in main by patch id.
4. Matching subjects after stripping the trailing `(#NNNN)` found 17 more, landed as squashes.
5. Comparing changed files by blob found 2 more whose content matches main exactly.
6. `GET /repos/Agono0/learning-hub/compare/main...<head>` for all 275 reports `ahead_by: 0` for exactly the 29 from step 2. The other 246 report commits main lacks by reachability, which is the same 246. The endpoint agrees with ancestry and cannot tell a rebase from new work either, so the count of branches carrying work main lacks comes from steps 3 to 5, not from `ahead_by`.
7. Since step 5 the landing lane merged 7 of the 90, and 2 more proved contained and 2 superseded. 79 still carry work main lacks.
## The counts
| | branches |
|---|---|
| invisible pull request numbers | 275 |
| in main, API reports `ahead_by: 0` | 29 |
| in main by patch id | 137 |
| in main by squash subject | 17 |
| in main by identical content | 2 |
| **carrying work main lacks, before today's landings** | **90** |
| of those, landed today through the landing lane | 7 |
| of those, contained on inspection | 2 |
| of those, superseded | 2 |
| **still carrying work main lacks** | **79** |
205 commits across the 90. By head date: 32 on 2026-12-08, 51 on 2026-12-07, 7 on 2026-12-06. The 79 split 21, 51, 7.
Nothing was deleted. Every branch and every `refs/pull/<n>/head` from the survey is still on the remote.
## The 79 by family
| family | branches | what it is | example |
|---|---|---|---|
| i18n and Arabic copy | 18 | catalog keys, Arabic forms and the gates that count them | #4472 `chore(i18n): add the exam-sim a16 subset, which the gate counts as sta` |
| server, db and capability names | 14 | the capability a route or write asks for, and audit-chain data | #5767 `fix(db): a replay that reads stale history no longer overwrites a revi` |
| web | 13 | page and card behaviour, keys pinned to a workspace, direction utilities | #4506 `perf(web): the about page takes its number formatter from the core i18` |
| gates and tooling | 11 | the check-* scripts, the gate map and the fail-on-findings harness | #4529 `fix(tooling): the Arabic gate reads the argument a digit is actually i` |
| docs | 8 | in-tree documentation of a gate, a route table or a roadmap | #4885 `docs(ci): say in the workflow what the gate checks and how the waterma` |
| a11y, style and one audio import | 4 | small single-file fixes | #4476 `fix(audio): remove double type modifier from migrated output import` |
| extension and render tooling | 4 | the popup catalogs, the preview harness and the render sweep | #5998 `fix(render-preview): drop the harness entry for the deleted /reading/t` |
| regenerated catalogs | 3 | generated subsets and the gate map rebuilt on a rebased tree | #5775 `chore: regenerate the page-trash catalog subset on the rebased tree` |
| render proofs and route tests | 3 | one render proof per flow, and a pinned redirect | #5815 `test(focus): a render proof for the flow card with nothing measured (#` |
| a branch whose tip is a merge | 1 | its own commits are the limiter fix underneath | #5646 `Merge main into the crash-endpoint branch: key the limiter on the plat` |

## The 79 in full
| # | head | head date | new commits | subject |
|---|---|---|---|---|
| 4472 | `189106c` | 2026-12-06 | 2 | chore(i18n): add the exam-sim a16 subset, which the gate counts as stale |
| 4476 | `c1d1982` | 2026-12-06 | 2 | fix(audio): remove double type modifier from migrated output import |
| 4477 | `50a1b24` | 2026-12-06 | 1 | feat(i18n): the tasks page, rows, sheet and finish-day speak Arabic |
| 4506 | `927996f` | 2026-12-06 | 1 | perf(web): the about page takes its number formatter from the core i18n subpath, not the barrel |
| 4529 | `761b464` | 2026-12-06 | 2 | fix(tooling): the Arabic gate reads the argument a digit is actually in, and its tests prove both directions |
| 4556 | `d284207` | 2026-12-06 | 1 | fix(i18n): drop the duplicate tags nav keys from the L3 lane |
| 4885 | `6c6275e` | 2026-12-06 | 4 | docs(ci): say in the workflow what the gate checks and how the watermark moves |
| 5465 | `bb91755` | 2026-12-07 | 2 | fix(check): the unused ceiling sits at the tree's count, 1504 exports and 79 files |
| 5473 | `f86c7fa` | 2026-12-07 | 2 | chore(gates): refresh the gate map for check-source-literals |
| 5646 | `d6d5a07` | 2026-12-07 | 2 | Merge main into the crash-endpoint branch: key the limiter on the platform's hop, and regenerate the route artefacts |
| 5767 | `3bffbdb` | 2026-12-07 | 1 | fix(db): a replay that reads stale history no longer overwrites a review graded during the merge (#5664) |
| 5775 | `6345a00` | 2026-12-07 | 9 | chore: regenerate the page-trash catalog subset on the rebased tree |
| 5785 | `ef17f08` | 2026-12-07 | 2 | chore: regenerate the surface catalogs, manifests and gate map on the merged tree |
| 5800 | `732745c` | 2026-12-07 | 2 | test(i18n): the bidi fixture stops borrowing a real catalog sentence |
| 5801 | `abcc66c` | 2026-12-07 | 1 | chore: regenerate the surface catalogs, manifests and gate map on the merged tree |
| 5807 | `9256eab` | 2026-12-07 | 4 | docs(browser-render): the width a frame must not impose, with the numbers |
| 5815 | `057059b` | 2026-12-07 | 6 | test(focus): a render proof for the flow card with nothing measured (#2258) |
| 5819 | `158aef7` | 2026-12-07 | 6 | test(courses): a render proof that the teaching save sends no presentation half |
| 5882 | `6e12725` | 2026-12-07 | 2 | docs(telemetry): the analytics consent needs the switch a person can see |
| 5888 | `09dd542` | 2026-12-07 | 2 | chore(gates): prune the two caller-baseline lines whose modules now have readers |
| 5890 | `c257581` | 2026-12-07 | 2 | fix(gates): a baseline date moves only when something measured it |
| 5897 | `be263c8` | 2026-12-07 | 2 | fix(tests): the surface-lane manifest declared app/settings twice (2239) |
| 5901 | `15a07f8` | 2026-12-07 | 2 | fix(a11y): the saved-view delete control reaches the touch minimum, and the baseline tightens |
| 5919 | `65b3e82` | 2026-12-07 | 1 | chore(gates): the unused-exports ceiling is true, and twelve exports stop being exported |
| 5934 | `9491fe4` | 2026-12-07 | 4 | fix(server): the course declaration sits with the body that runs (#2817) |
| 5991 | `4cbc758` | 2026-12-07 | 1 | refactor(a11y): delete a11y/settings.ts, whose behaviours now have live homes (5906) |
| 5994 | `8ae12de` | 2026-12-07 | 2 | fix(i18n): the readiness line joins in the reader's punctuation, and its digits follow the preference |
| 5995 | `d95e4ba` | 2026-12-07 | 1 | fix(server): the audit routes name audit.read at the identity call, so the refusal says what is missing |
| 5998 | `0d983f9` | 2026-12-07 | 1 | fix(render-preview): drop the harness entry for the deleted /reading/tools page |
| 6000 | `2142ace` | 2026-12-07 | 1 | fix(server): the exam routes name exam.read or exam.sit, so a key can reach them at all |
| 6001 | `90d6254` | 2026-12-07 | 3 | test(web): the hand-set assertion reads the call the card makes |
| 6142 | `0e3f145` | 2026-12-07 | 4 | fix(i18n): the ingest studio's save button and card headings are catalog copy (5347) |
| 6143 | `59f3947` | 2026-12-07 | 4 | test(routes): pin the /pages redirect so a config rewrite cannot drop it (2349) |
| 6144 | `9bb4f44` | 2026-12-07 | 2 | fix(web): the document-replacing crash screen states its language (5669) |
| 6145 | `4817a4e` | 2026-12-07 | 1 | i18n: five dynamic key calls become literals, on top of current main (5837) |
| 6146 | `d81967c` | 2026-12-07 | 2 | docs(land-ready): the landing battery names the pre-land checks |
| 6263 | `f8cccd9` | 2026-12-07 | 1 | fix(web): a refused rename or revoke says so, and the device list stays |
| 6534 | `f57d6d1` | 2026-12-07 | 1 | fix(templates): a rollback is the owner's session, not a key with content.edit |
| 6535 | `e497889` | 2026-12-07 | 1 | fix(reports): closing a report asks channel.moderate, before the lookup |
| 6537 | `d9ca4e6` | 2026-12-07 | 1 | fix(billing): the settings write asks billing.manage, not the read capability |
| 6538 | `663350b` | 2026-12-07 | 1 | fix(world): the actor is the principal, not the constant 'default' |
| 6539 | `75101b9` | 2026-12-07 | 1 | fix(worklog): a task title a spreadsheet would evaluate exports as text |
| 6540 | `147b242` | 2026-12-07 | 1 | fix(vault): the health marks ask the capability their effect names |
| 6542 | `b662f67` | 2026-12-07 | 1 | fix(web): the platform runtime heading and the retry assertions read from the catalog |
| 6543 | `9d9886e` | 2026-12-07 | 2 | fix(web): the version list's compare range, the retry assertion, and a gate that read a call as text |
| 6546 | `15a0ede` | 2026-12-07 | 1 | fix(i18n): the five platform settings pages speak Arabic (#2743) |
| 6548 | `c76b3ca` | 2026-12-07 | 1 | fix(i18n): a count of zero says today, not "in 0 days" |
| 6656 | `8a642ad` | 2026-12-07 | 1 | fix(web): a card addressed by id is refused to a key pinned to another workspace |
| 6659 | `1afb8d7` | 2026-12-07 | 1 | fix(web): the capture inbox is the install's own, so a pinned key cannot accept from it |
| 6660 | `270c8ac` | 2026-12-07 | 2 | test(web): the exclusion cases are written out, not generated from the list they guard |
| 6780 | `d027998` | 2026-12-08 | 1 | refactor(keys): the key-route table splits into a key verdict and a session verdict (#6771) |
| 6788 | `110ab64` | 2026-12-07 | 1 | fix(web): two physical direction utilities become logical, so check:direction is green |
| 6789 | `c0e723d` | 2026-12-07 | 1 | test(web): the clear-all cases drive the page instead of grepping it |
| 6792 | `a8dda7f` | 2026-12-07 | 2 | docs(core): tutor.practice has no scope, so the tutor is session-only in practice |
| 6799 | `a532603` | 2026-12-07 | 2 | docs(gates): totalDrift's comment says what the code does (6800) |
| 6802 | `f9f0eeb` | 2026-12-07 | 2 | test(web): each seat entry says whether the check is missing or the repo already makes it |
| 6813 | `6f87f52` | 2026-12-07 | 1 | fix(vault): the epoch read is a session's, and a key is told so |
| 6816 | `ace2d4e` | 2026-12-07 | 2 | fix(vault): the epoch write is a session's too, and the dead check goes with it |
| 6818 | `9fcf0d6` | 2026-12-07 | 1 | test(gates): the parse-order scan reads a consult in the read's own arguments |
| 6863 | `7fedde7` | 2026-12-08 | 2 | docs(keys): the key-route page states both columns and the numbers it generates (6771) |
| 6989 | `6744988` | 2026-12-08 | 5 | test(s4m): pin the 211 keys the model studios' Arabic adds (#2457) |
| 6990 | `3f935c7` | 2026-12-08 | 5 | i18n(s4m): Arabic for the four practice studios, and the eight literals SkillsStudio still printed (#2457) |
| 6991 | `f613d73` | 2026-12-08 | 4 | i18n(s4m): Arabic for the Ontological Shift studio, and its test's count (#2457) |
| 6992 | `c3eca62` | 2026-12-08 | 4 | i18n(s4m): Arabic for the Dual-Process studio, and its test's count (#2457) |
| 6993 | `2686e9f` | 2026-12-08 | 3 | i18n(s4m): Arabic for the four recall studios, which had none (#2457) |
| 6994 | `ea30a27` | 2026-12-08 | 4 | test(s4m): the already-keyed page as the page tranche's regression case (#2457) |
| 6997 | `106c2a3` | 2026-12-08 | 1 | fix(extension): the catalogs the popup imports resolve again, and the 93 keys it asks for exist in both languages (#6756) |
| 7144 | `106c2a3` | 2026-12-08 | 1 | fix(extension): the catalogs the popup imports resolve again, and the 93 keys it asks for exist in both languages (#6756) |
| 7145 | `2ff423e` | 2026-12-08 | 5 | fix(i18n): the consistency view's numbers follow its translator (5127) |
| 7153 | `6190424` | 2026-12-08 | 27 | test(i18n): the refresh label assertion reads #7156's key from the catalog instead of typing its English |
| 7430 | `4f5e9ff` | 2026-12-08 | 1 | docs(roadmap): sections 1, 2, 3 and 5 carry their verdicts, and the board is true in both directions |
| 7489 | `3295614` | 2026-12-08 | 1 | test(gates): check-ink-on-fill takes LH_GATE_ROOT, and the harness proves it fails |
| 7490 | `6eb8f30` | 2026-12-08 | 1 | test(gates): check-access-declarations takes LH_GATE_ROOT, and the harness reads its exit code |
| 7493 | `64776e0` | 2026-12-08 | 1 | fix(db): the audit chain's workspace is nullable, and the client-meta switch needs one |
| 7495 | `f3868e0` | 2026-12-08 | 1 | feat(render-sweep): the sweep photographs client children, one row each |
| 7496 | `52ee24c` | 2026-12-08 | 1 | fix(web): the copy that names an optional value renders only when there is one |
| 7576 | `7ae9be3` | 2026-12-08 | 1 | style: prettier over the hand-written tree; the generated subsets are regenerated, not formatted (#3419) |
| 7850 | `9c5d131` | 2026-12-08 | 7 | i18n(ar): s4-ar-studios passive and good (15 values) |
| 8220 | `a27c98e` | 2026-12-08 | 1 | chore(gate-map): regenerate the gate map from the tree it describes |

## All 275, with the API compare and the verdict
| # | head | ahead_by | behind_by | verdict |
|---|---|---|---|---|
| 4468 | `6f6d49b` | 1 | 4113 | in main (patch-id) |
| 4469 | `2bb41e0` | 1 | 4117 | in main (patch-id) |
| 4470 | `1865169` | 1 | 4113 | in main (squash subject) |
| 4471 | `508aee5` | 1 | 4119 | in main (patch-id) |
| 4472 | `189106c` | 2 | 4119 | carries work main lacks |
| 4473 | `ec97b28` | 1 | 4119 | in main (patch-id) |
| 4475 | `09bfccb` | 1 | 4119 | in main (patch-id) |
| 4476 | `c1d1982` | 2 | 4123 | carries work main lacks |
| 4477 | `50a1b24` | 1 | 4113 | carries work main lacks |
| 4478 | `c5cd78c` | 1 | 4113 | in main (squash subject) |
| 4495 | `5e54d92` | 1 | 4113 | in main (patch-id) |
| 4498 | `b201a15` | 1 | 4113 | in main (patch-id) |
| 4499 | `b3b40bf` | 1 | 4113 | in main (patch-id) |
| 4506 | `927996f` | 1 | 4113 | carries work main lacks |
| 4521 | `39514ed` | 2 | 4082 | in main (patch-id) |
| 4522 | `0d74929` | 1 | 4082 | in main (patch-id) |
| 4529 | `761b464` | 3 | 4079 | carries work main lacks |
| 4532 | `0a346ad` | 4 | 4079 | in main (squash subject) |
| 4553 | `0930753` | 1 | 4068 | in main (squash subject) |
| 4554 | `e901625` | 1 | 4068 | in main (patch-id) |
| 4555 | `7a4834c` | 1 | 3954 | in main (patch-id) |
| 4556 | `d284207` | 1 | 3946 | carries work main lacks |
| 4861 | `4cb9183` | 2 | 3645 | in main (patch-id) |
| 4881 | `8062f2f` | 1 | 3632 | in main (patch-id) |
| 4885 | `6c6275e` | 4 | 3632 | carries work main lacks |
| 5397 | `b705cad` | 1 | 3487 | in main (patch-id) |
| 5408 | `41cce53` | 1 | 3483 | in main (patch-id) |
| 5411 | `dea24f6` | 1 | 3478 | in main (patch-id) |
| 5465 | `bb91755` | 2 | 3473 | carries work main lacks |
| 5473 | `f86c7fa` | 2 | 3467 | carries work main lacks |
| 5646 | `d6d5a07` | 2 | 3317 | carries work main lacks |
| 5686 | `56ebba8` | 1 | 3265 | in main (patch-id) |
| 5690 | `221439a` | 1 | 3251 | in main (patch-id) |
| 5692 | `b4377d1` | 1 | 3262 | in main (patch-id) |
| 5704 | `750def8` | 1 | 3251 | in main (patch-id) |
| 5705 | `f11e8e8` | 1 | 3251 | in main (patch-id) |
| 5737 | `06bada4` | 1 | 3223 | in main (patch-id) |
| 5738 | `2f2db83` | 2 | 3223 | in main (patch-id) |
| 5755 | `20bfa47` | 1 | 3187 | in main (patch-id) |
| 5759 | `2432076` | 1 | 3195 | in main (patch-id) |
| 5760 | `8bd71d4` | 1 | 3180 | in main (patch-id) |
| 5762 | `aebc2a8` | 1 | 3198 | in main (patch-id) |
| 5766 | `690affe` | 1 | 3190 | in main (patch-id) |
| 5767 | `3bffbdb` | 1 | 3190 | carries work main lacks |
| 5772 | `28d75cd` | 1 | 3187 | in main (patch-id) |
| 5775 | `6345a00` | 9 | 3151 | carries work main lacks |
| 5783 | `fd991e3` | 1 | 3177 | in main (patch-id) |
| 5785 | `ef17f08` | 4 | 3061 | carries work main lacks |
| 5789 | `4046984` | 1 | 3177 | in main (patch-id) |
| 5792 | `a85deb4` | 1 | 3175 | in main (patch-id) |
| 5793 | `10b525e` | 1 | 3177 | in main (patch-id) |
| 5795 | `ea6dcf4` | 2 | 3177 | in main (identical content) |
| 5796 | `105cc99` | 10 | 3155 | in main (squash subject) |
| 5800 | `732745c` | 2 | 3162 | carries work main lacks |
| 5801 | `abcc66c` | 2 | 3156 | carries work main lacks |
| 5807 | `9256eab` | 5 | 3161 | carries work main lacks |
| 5815 | `057059b` | 6 | 3155 | carries work main lacks |
| 5817 | `450bd55` | 1 | 3162 | in main (patch-id) |
| 5818 | `c4db7d6` | 1 | 3162 | in main (patch-id) |
| 5819 | `158aef7` | 6 | 3155 | carries work main lacks |
| 5830 | `91bd1fe` | 1 | 3140 | in main (patch-id) |
| 5834 | `8648d46` | 1 | 3140 | in main (patch-id) |
| 5840 | `b65deaf` | 1 | 3140 | in main (patch-id) |
| 5842 | `92624d5` | 1 | 3140 | in main (patch-id) |
| 5845 | `beb0d9f` | 1 | 3162 | in main (patch-id) |
| 5846 | `012d5fc` | 1 | 3131 | in main (patch-id) |
| 5853 | `f47876c` | 1 | 3131 | in main (patch-id) |
| 5854 | `6221bbe` | 1 | 3129 | in main (patch-id) |
| 5856 | `3c9c711` | 1 | 3162 | in main (patch-id) |
| 5857 | `fccc6fc` | 1 | 3129 | in main (patch-id) |
| 5858 | `34c1e07` | 1 | 3162 | in main (patch-id) |
| 5859 | `faba6b7` | 2 | 3117 | in main (patch-id) |
| 5860 | `3602ff8` | 1 | 3129 | in main (patch-id) |
| 5862 | `3bdf3ec` | 1 | 3129 | in main (patch-id) |
| 5864 | `46d0fdf` | 1 | 3129 | in main (patch-id) |
| 5867 | `c4906c8` | 1 | 3162 | in main (patch-id) |
| 5870 | `f161d51` | 1 | 3129 | in main (patch-id) |
| 5873 | `477a8ec` | 1 | 3129 | in main (patch-id) |
| 5874 | `13eaea0` | 1 | 3129 | in main (patch-id) |
| 5876 | `8dee7e2` | 1 | 3129 | in main (patch-id) |
| 5877 | `df8a6ad` | 1 | 3162 | in main (patch-id) |
| 5878 | `2a6551b` | 1 | 3126 | in main (patch-id) |
| 5879 | `d39a550` | 1 | 3117 | in main (patch-id) |
| 5882 | `6e12725` | 2 | 3103 | carries work main lacks |
| 5888 | `09dd542` | 2 | 3159 | carries work main lacks |
| 5890 | `c257581` | 2 | 3117 | carries work main lacks |
| 5892 | `91c2259` | 1 | 3159 | in main (patch-id) |
| 5897 | `be263c8` | 2 | 3103 | carries work main lacks |
| 5899 | `7fa5387` | 1 | 3103 | in main (patch-id) |
| 5901 | `15a07f8` | 2 | 3117 | carries work main lacks |
| 5905 | `a1851f6` | 1 | 3104 | in main (patch-id) |
| 5919 | `65b3e82` | 1 | 3102 | carries work main lacks |
| 5920 | `3325d12` | 1 | 3102 | in main (patch-id) |
| 5922 | `5d300ba` | 1 | 3095 | in main (patch-id) |
| 5929 | `7596459` | 1 | 3102 | in main (patch-id) |
| 5931 | `380a7b9` | 1 | 3095 | in main (patch-id) |
| 5932 | `8556abf` | 1 | 3095 | in main (patch-id) |
| 5933 | `54a1a09` | 2 | 3095 | in main (squash subject) |
| 5934 | `9491fe4` | 4 | 3172 | carries work main lacks |
| 5940 | `f415137` | 1 | 3100 | in main (patch-id) |
| 5957 | `7dd8abb` | 2 | 3041 | in main (patch-id) |
| 5970 | `d737141` | 1 | 3039 | in main (patch-id) |
| 5977 | `bed9d6b` | 1 | 3037 | in main (patch-id) |
| 5980 | `7627024` | 1 | 3100 | in main (patch-id) |
| 5985 | `97a0bb0` | 1 | 3044 | in main (patch-id) |
| 5986 | `bfc7ee4` | 1 | 3100 | in main (patch-id) |
| 5990 | `881d8b0` | 1 | 3044 | in main (patch-id) |
| 5991 | `4cbc758` | 1 | 3036 | carries work main lacks |
| 5993 | `f3979b3` | 1 | 3029 | in main (patch-id) |
| 5994 | `8ae12de` | 2 | 3030 | carries work main lacks |
| 5995 | `d95e4ba` | 2 | 3044 | carries work main lacks |
| 5996 | `2438323` | 1 | 3029 | in main (patch-id) |
| 5997 | `eb54445` | 1 | 3029 | in main (patch-id) |
| 5998 | `0d983f9` | 1 | 3029 | carries work main lacks |
| 5999 | `1e97939` | 1 | 3029 | in main (patch-id) |
| 6000 | `2142ace` | 1 | 3029 | carries work main lacks |
| 6001 | `90d6254` | 3 | 3028 | carries work main lacks |
| 6002 | `0cbfd83` | 1 | 3028 | in main (patch-id) |
| 6003 | `74e38c6` | 1 | 3028 | in main (patch-id) |
| 6004 | `9575c0d` | 2 | 3178 | in main (squash subject) |
| 6005 | `c63d6cc` | 1 | 3028 | in main (patch-id) |
| 6006 | `a7e9959` | 1 | 3028 | in main (patch-id) |
| 6139 | `fa0e802` | 1 | 2976 | in main (patch-id) |
| 6140 | `8cfcecd` | 1 | 2945 | in main (patch-id) |
| 6141 | `aad827e` | 1 | 3023 | in main (patch-id) |
| 6142 | `0e3f145` | 4 | 3017 | carries work main lacks |
| 6143 | `59f3947` | 4 | 2993 | carries work main lacks |
| 6144 | `9bb4f44` | 2 | 2961 | carries work main lacks |
| 6145 | `4817a4e` | 1 | 2960 | carries work main lacks |
| 6146 | `d81967c` | 2 | 2976 | carries work main lacks |
| 6147 | `b492518` | 1 | 2945 | in main (patch-id) |
| 6148 | `a14eba9` | 1 | 2940 | in main (patch-id) |
| 6149 | `8f4bf06` | 1 | 2948 | in main (patch-id) |
| 6156 | `1837223` | 1 | 2904 | in main (patch-id) |
| 6263 | `f8cccd9` | 1 | 2897 | carries work main lacks |
| 6264 | `4a8394e` | 1 | 2888 | in main (patch-id) |
| 6265 | `132d307` | 1 | 2891 | in main (patch-id) |
| 6352 | `fe52702` | 1 | 2769 | in main (patch-id) |
| 6441 | `5810b59` | 7 | 2764 | in main (squash subject) |
| 6533 | `698ee85` | 1 | 2891 | in main (squash subject) |
| 6534 | `f57d6d1` | 1 | 2891 | carries work main lacks |
| 6535 | `e497889` | 1 | 2891 | carries work main lacks |
| 6537 | `d9ca4e6` | 1 | 2891 | carries work main lacks |
| 6538 | `663350b` | 1 | 2763 | carries work main lacks |
| 6539 | `75101b9` | 1 | 2763 | carries work main lacks |
| 6540 | `147b242` | 1 | 2763 | carries work main lacks |
| 6542 | `b662f67` | 1 | 2646 | carries work main lacks |
| 6543 | `9d9886e` | 2 | 2748 | carries work main lacks |
| 6545 | `80f9cf4` | 1 | 2763 | in main (squash subject) |
| 6546 | `15a0ede` | 1 | 2763 | carries work main lacks |
| 6548 | `c76b3ca` | 1 | 2763 | carries work main lacks |
| 6566 | `ea31f94` | 1 | 2646 | in main (patch-id) |
| 6654 | `cbe2a03` | 1 | 2487 | in main (patch-id) |
| 6655 | `1c5dcea` | 1 | 2685 | in main (patch-id) |
| 6656 | `8a642ad` | 1 | 2489 | carries work main lacks |
| 6658 | `d56c7a7` | 1 | 2489 | in main (squash subject) |
| 6659 | `1afb8d7` | 1 | 2487 | carries work main lacks |
| 6660 | `270c8ac` | 2 | 2487 | carries work main lacks |
| 6669 | `cc77dc7` | 1 | 2548 | in main (patch-id) |
| 6687 | `69fe863` | 1 | 2537 | in main (patch-id) |
| 6692 | `11e5ae2` | 1 | 2537 | in main (patch-id) |
| 6693 | `f64b77c` | 1 | 2533 | in main (patch-id) |
| 6754 | `b6968d4` | 1 | 2500 | in main (patch-id) |
| 6761 | `c7bd653` | 1 | 2479 | in main (patch-id) |
| 6762 | `e12f176` | 1 | 2496 | in main (patch-id) |
| 6763 | `6284070` | 2 | 2496 | in main (squash subject) |
| 6768 | `3be31ab` | 1 | 2495 | in main (patch-id) |
| 6774 | `072bda7` | 1 | 2490 | in main (patch-id) |
| 6776 | `ecedd62` | 1 | 2490 | in main (patch-id) |
| 6779 | `e236ebf` | 1 | 2490 | in main (patch-id) |
| 6780 | `d027998` | 1 | 2405 | carries work main lacks |
| 6787 | `7cec491` | 1 | 2487 | in main (identical content) |
| 6788 | `110ab64` | 1 | 2885 | carries work main lacks |
| 6789 | `c0e723d` | 1 | 2884 | carries work main lacks |
| 6790 | `edb6365` | 2 | 2487 | in main (squash subject) |
| 6791 | `6ceb766` | 3 | 2487 | in main (squash subject) |
| 6792 | `a8dda7f` | 2 | 2475 | carries work main lacks |
| 6799 | `a532603` | 2 | 2474 | carries work main lacks |
| 6802 | `f9f0eeb` | 2 | 2474 | carries work main lacks |
| 6804 | `dcc7528` | 2 | 2473 | in main (squash subject) |
| 6813 | `6f87f52` | 1 | 2471 | carries work main lacks |
| 6814 | `45c224e` | 1 | 2471 | in main (patch-id) |
| 6815 | `4a203b0` | 2 | 2471 | in main (patch-id) |
| 6816 | `ace2d4e` | 2 | 2471 | carries work main lacks |
| 6817 | `79c0821` | 2 | 2471 | in main (patch-id) |
| 6818 | `9fcf0d6` | 1 | 2471 | carries work main lacks |
| 6822 | `b37f9cf` | 1 | 2469 | in main (patch-id) |
| 6823 | `749dc79` | 1 | 2469 | in main (patch-id) |
| 6824 | `f37eb7c` | 4 | 2469 | in main (squash subject) |
| 6826 | `169422d` | 3 | 2465 | in main (squash subject) |
| 6827 | `4db0f0a` | 1 | 2463 | in main (patch-id) |
| 6828 | `3ea0267` | 1 | 2463 | in main (patch-id) |
| 6829 | `0f4f684` | 1 | 2463 | in main (patch-id) |
| 6831 | `00f9d9c` | 1 | 2463 | in main (patch-id) |
| 6852 | `aade2b8` | 1 | 2405 | in main (patch-id) |
| 6861 | `9571ce7` | 3 | 2405 | in main (patch-id) |
| 6863 | `7fedde7` | 2 | 2405 | carries work main lacks |
| 6871 | `b32b12f` | 4 | 2405 | in main (patch-id) |
| 6944 | `7ef82b9` | 0 | 2385 | in main (API: ahead_by 0) |
| 6953 | `2249a7d` | 0 | 2363 | in main (API: ahead_by 0) |
| 6959 | `b9b0ca4` | 0 | 2362 | in main (API: ahead_by 0) |
| 6980 | `7a0c3c8` | 0 | 2328 | in main (API: ahead_by 0) |
| 6981 | `78d9656` | 0 | 2326 | in main (API: ahead_by 0) |
| 6983 | `a9ccaa3` | 0 | 2322 | in main (API: ahead_by 0) |
| 6984 | `7686bd3` | 0 | 2322 | in main (API: ahead_by 0) |
| 6985 | `6ac9db6` | 0 | 2322 | in main (API: ahead_by 0) |
| 6986 | `f1c8573` | 0 | 2322 | in main (API: ahead_by 0) |
| 6987 | `9d0832c` | 0 | 2322 | in main (API: ahead_by 0) |
| 6988 | `a43d5ac` | 0 | 2321 | in main (API: ahead_by 0) |
| 6989 | `6744988` | 5 | 2240 | carries work main lacks |
| 6990 | `3f935c7` | 5 | 2240 | carries work main lacks |
| 6991 | `f613d73` | 4 | 2240 | carries work main lacks |
| 6992 | `c3eca62` | 5 | 2240 | carries work main lacks |
| 6993 | `2686e9f` | 3 | 2240 | carries work main lacks |
| 6994 | `ea30a27` | 4 | 2242 | carries work main lacks |
| 6995 | `cf72946` | 1 | 2240 | in main (patch-id) |
| 6997 | `106c2a3` | 1 | 2175 | carries work main lacks |
| 7092 | `238c5c2` | 0 | 2230 | in main (API: ahead_by 0) |
| 7093 | `f42f77c` | 0 | 2220 | in main (API: ahead_by 0) |
| 7144 | `106c2a3` | 1 | 2175 | carries work main lacks |
| 7145 | `2ff423e` | 5 | 2376 | carries work main lacks |
| 7153 | `6190424` | 31 | 1388 | carries work main lacks |
| 7160 | `79c751e` | 1 | 2042 | in main (patch-id) |
| 7165 | `01369f7` | 0 | 1850 | in main (API: ahead_by 0) |
| 7167 | `e754338` | 0 | 1823 | in main (API: ahead_by 0) |
| 7247 | `52bfa93` | 0 | 1776 | in main (API: ahead_by 0) |
| 7249 | `4948960` | 0 | 1579 | in main (API: ahead_by 0) |
| 7250 | `064536e` | 0 | 1775 | in main (API: ahead_by 0) |
| 7251 | `4fa1ede` | 0 | 1573 | in main (API: ahead_by 0) |
| 7253 | `bb8d3c6` | 0 | 1569 | in main (API: ahead_by 0) |
| 7255 | `f4623b6` | 0 | 1572 | in main (API: ahead_by 0) |
| 7256 | `492d9f6` | 0 | 1570 | in main (API: ahead_by 0) |
| 7351 | `9585f89` | 1 | 1389 | carries work main lacks; superseded |
| 7358 | `1ee25ca` | 0 | 1254 | in main (API: ahead_by 0) |
| 7360 | `e707df2` | 0 | 1226 | in main (API: ahead_by 0) |
| 7363 | `1bc49ec` | 0 | 1226 | in main (API: ahead_by 0) |
| 7365 | `4b64430` | 1 | 1226 | carries work main lacks; landed #8570 |
| 7418 | `e75aabe` | 0 | 1178 | in main (API: ahead_by 0) |
| 7419 | `793ecd3` | 0 | 1172 | in main (API: ahead_by 0) |
| 7421 | `964a614` | 0 | 1171 | in main (API: ahead_by 0) |
| 7423 | `c93fbcf` | 0 | 1169 | in main (API: ahead_by 0) |
| 7430 | `4f5e9ff` | 1 | 1065 | carries work main lacks |
| 7487 | `9aa3d9e` | 1 | 948 | carries work main lacks; landed #8571 |
| 7488 | `2adfe71` | 2 | 956 | carries work main lacks; landed #8575 |
| 7489 | `3295614` | 1 | 956 | carries work main lacks |
| 7490 | `6eb8f30` | 1 | 956 | carries work main lacks |
| 7491 | `4120a6e` | 1 | 956 | carries work main lacks; landed #8577 |
| 7493 | `64776e0` | 1 | 948 | carries work main lacks |
| 7494 | `b4430f9` | 1 | 948 | carries work main lacks; landed #8573 |
| 7495 | `f3868e0` | 1 | 912 | carries work main lacks |
| 7496 | `52ee24c` | 1 | 912 | carries work main lacks |
| 7500 | `334e455` | 1 | 912 | carries work main lacks; landed #8578 |
| 7503 | `ae72829` | 1 | 912 | carries work main lacks; superseded |
| 7576 | `7ae9be3` | 1 | 782 | carries work main lacks |
| 7770 | `860042f` | 1 | 585 | in main (patch-id) |
| 7794 | `aa54511` | 1 | 557 | in main (patch-id) |
| 7804 | `6fb9412` | 1 | 542 | in main (patch-id) |
| 7833 | `2461773` | 1 | 525 | in main (patch-id) |
| 7850 | `9c5d131` | 7 | 520 | carries work main lacks |
| 7856 | `b48e3a4` | 1 | 508 | in main (patch-id) |
| 7868 | `e488d76` | 1 | 503 | in main (patch-id) |
| 7873 | `fd35766` | 1 | 497 | in main (patch-id) |
| 7879 | `88ba0f9` | 1 | 494 | in main (patch-id) |
| 8036 | `433591e` | 1 | 492 | in main (patch-id) |
| 8043 | `7ca5db8` | 1 | 396 | in main (patch-id) |
| 8052 | `ac2d808` | 1 | 387 | in main (patch-id) |
| 8061 | `157cd0d` | 1 | 383 | in main (patch-id) |
| 8082 | `0bfb731` | 1 | 374 | in main (patch-id) |
| 8214 | `5c22989` | 1 | 216 | in main (patch-id) |
| 8219 | `73f3fa5` | 1 | 216 | in main (patch-id) |
| 8220 | `a27c98e` | 1 | 246 | carries work main lacks |
| 8224 | `3066923` | 1 | 216 | in main (patch-id) |
| 8325 | `34e9a62` | 2 | 204 | carries work main lacks; contained now (single-parent squash a24e2a7ea on main) |
| 8355 | `509be02` | 2 | 169 | carries work main lacks; contained now (landed as e66e1d657 under #8373) |
| 8477 | `f124056` | 1 | 89 | carries work main lacks; landed #8538 |

## How this was measured
- Reads only: one `ls-remote`, `merge-base --is-ancestor`, `git cherry` and blob comparison against the already-fetched clone, plus 275 `compare` calls and 29 commit reads through the API.
- No gate, generator, typecheck, test, scanner or build was run. No branch was deleted. No pull request was opened for any of the 275.
