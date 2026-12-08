# Invisible branches: work whose pull request the owner cannot see

**Nothing was deleted.** Every head named here still exists on the remote, at `refs/pull/<n>/head`.
This is a survey of what is where, not a record of damage. No branch was deleted to produce it, and
none should be deleted while its work is unrecovered.

Written 2026-12-08 against main `33407a35f`, after a day on which pull requests opened by the
`agono-instinct` account turned out to be invisible to the owner while their commits stayed public.

## Why a pull request can be invisible

On 2026-12-08 lanes opened pull requests with the `agono-instinct` account, a second account with
write access to this repo. Its pull requests are invisible to the owner and to anonymous readers:
`GET /repos/Agono0/learning-hub/pulls/<n>` and `/issues/<n>` both return 404, GraphQL
`repository.pullRequest(number: <n>)` returns NOT_FOUND, and the number appears on no page of the
open or closed list. The commits and the ref did not go anywhere: `refs/pull/<n>/head` is public and
still resolves.

So "the pull request is 404" is not evidence that the work is gone, and it is not evidence that the
work is unmerged either. It is evidence about the record, and nothing else.

## The chain that produced 90

Each step corrects the one before it. Starting at the first number and stopping there would say the
repo is on fire.

1. **Refs minus records = invisible pull requests.** `git ls-remote origin 'refs/pull/*/head'` lists
   6893 refs. The owner's token lists 6618 pull request records across `state=all`, 100 per page. The
   difference is **275** pull requests that exist as refs and are invisible as records.
2. **Ancestry.** `git merge-base --is-ancestor <head> origin/main` for each of the 275: **246** are
   not ancestors of main. Merge-base rules work in and cannot rule work out: main lands as
   single-parent squash commits, so a merged change never makes its head an ancestor. 246 overstates
   the problem by an order of magnitude.
3. **Patch-ids.** `git cherry -v origin/main <head>` for each of the 246: **137** have no `+` line at
   all, so every commit's patch-id is already upstream. Their work is on main by some route; only
   their record is invisible.
4. **The squash signature.** The 109 with `+` lines are not all absent: `git cherry` compares
   patch-ids, and a squash produces a different patch-id, so a squashed branch always reads as `+`.
   **17** of the 109 carry a head subject that also exists on main once the trailing `(#NNNN)` is
   stripped. `#8325` and `#8355` are the proof: both are `+` under cherry and both are on main.
5. **Blob identity.** Of the remaining 92, **2** have every changed file byte-identical to main's copy
   (blob shas compared from the trees; no blob content needed). Their content is on main too.

**156 are provably contained. 90 carry work main does not appear to have**, holding 205 `+` commits
in all: 32 branches whose head commit is dated 2026-12-08, 51 dated 2026-12-07, 7 dated 2026-12-06.

## Three limits on the 90

- **The date is the head commit's date, not the pull request's.** "Dated today" means a lane last
  wrote that branch today. `#6780` is the example: a single commit dated 2026-12-08 whose own subject
  names `#6771`.
- **A differently recorded subject hides a squash landing.** A branch in the 90 can still be
  contained if main recorded its subject another way, so the 90 is the set worth reading, not a
  verdict on each row.
- **Blob identity is a content test, not a patch test.** A branch whose change was later edited on
  main shows as neither contained nor absent.

## The 90

| PR | head | head date | commits main lacks | subjects main lacks |
| --- | --- | --- | --- | --- |
| #4472 | `189106ce6` | 2026-12-06 | 2 | chore(i18n): regenerate the exam-sim l8 subset, which was 75 keys behind the page<br>chore(i18n): add the exam-sim a16 subset, which the gate counts as stale |
| #4476 | `c1d198290` | 2026-12-06 | 2 | perf(core): finish twenty feature subpath migrations and remove root re-exports<br>fix(audio): remove double type modifier from migrated output import |
| #4477 | `50a1b2445` | 2026-12-06 | 1 | feat(i18n): the tasks page, rows, sheet and finish-day speak Arabic |
| #4506 | `927996fc9` | 2026-12-06 | 1 | perf(web): the about page takes its number formatter from the core i18n subpath, not the barrel |
| #4529 | `761b464d9` | 2026-12-06 | 2 | fix(i18n): the surface subsets are regenerated, the pages manifest is sorted, and the Arabic gate stops reading ICU styles as quantities<br>fix(tooling): the Arabic gate reads the argument a digit is actually in, and its tests prove both directions |
| #4556 | `d2842074e` | 2026-12-06 | 1 | fix(i18n): drop the duplicate tags nav keys from the L3 lane |
| #4885 | `6c6275e96` | 2026-12-06 | 4 | fix(ci): the identity gate keys on the owner's noreply addresses, and the watermark moves to main's tip<br>fix(ci): the identity gate keys on the owner's address, not the display name<br>test(ci): the identity rule proves the three negatives it exists for<br>docs(ci): say in the workflow what the gate checks and how the watermark moves |
| #5465 | `bb917552e` | 2026-12-07 | 2 | fix(check): the unused ceiling goes back to 1514 exports and 553 files<br>fix(check): the unused ceiling sits at the tree's count, 1504 exports and 79 files |
| #5473 | `f86c7fa8d` | 2026-12-07 | 2 | fix(check): source-literals reads .ts handlers, and says what it examined<br>chore(gates): refresh the gate map for check-source-literals |
| #5646 | `d6d5a078d` | 2026-12-07 | 2 | telemetry: the crash endpoint the browser was posting to<br>Merge main into the crash-endpoint branch: key the limiter on the platform's hop, and regenerate the route artefacts |
| #5767 | `3bffbdbdc` | 2026-12-07 | 1 | fix(db): a replay that reads stale history no longer overwrites a review graded during the merge (#5664) |
| #5775 | `6345a00bc` | 2026-12-07 | 9 | feat(db): a 30-day restore for the pages a person deleted themselves (#3811)<br>feat(web): the trash view restores what the 30-day policy allows, and says what it cannot (#3811)<br>test(web): the trash restore control renders with a workspace open, in both directions (#3811)<br>test(db): the restore fixtures are labels, not the catalog's copy (#3811)<br>feat(web): the restore result speaks the reader's language, and refusals carry a code (#3811)<br>test(web): the trash frames wear the app's stylesheet, so the row is judged as it renders (#3811)<br>fix(web): a restore that brought nothing back does not wear a success banner (#3811)<br>fix(i18n): the window and the reason count days through the plural rules (#3811)<br>chore: regenerate the page-trash catalog subset on the rebased tree |
| #5785 | `ef17f0880` | 2026-12-07 | 2 | i18n(settings): the editor rows and the capture rows have the strings they render<br>i18n(capture): a scan pack row names the language it installs |
| #5800 | `732745c28` | 2026-12-07 | 2 | fix(i18n): an English fallback inside an Arabic page keeps its reading order<br>test(i18n): the bidi fixture stops borrowing a real catalog sentence |
| #5801 | `abcc66cf4` | 2026-12-07 | 1 | ci(route-smoke): upload the hidden .next directory, so the sweep has a build |
| #5807 | `9256eabad` | 2026-12-07 | 4 | fix(backup,decks,reading): the refusals carry a code beside their sentence (3941)<br>test(backup): a render proof for the four safety refusals at 360<br>test(backup): one entry convention for the frame harness<br>docs(browser-render): the width a frame must not impose, with the numbers |
| #5815 | `057059b79` | 2026-12-07 | 6 | fix(reading): a list view writes its due day the way the rest of the app does (2322)<br>fix(review): a finished session puts its measurements behind one disclosure (2275)<br>fix(focus): the flow card opens with nothing measured instead of an invented 85% (2258)<br>perf(reading): the studio maps its sources once per data change, not per render (2378)<br>refactor(courses): stop writing the adaptation's presentation half (2238)<br>test(focus): a render proof for the flow card with nothing measured (#2258) |
| #5819 | `158aef7c1` | 2026-12-07 | 6 | fix(reading): a list view writes its due day the way the rest of the app does (2322)<br>fix(review): a finished session puts its measurements behind one disclosure (2275)<br>fix(focus): the flow card opens with nothing measured instead of an invented 85% (2258)<br>perf(reading): the studio maps its sources once per data change, not per render (2378)<br>refactor(courses): stop writing the adaptation's presentation half (2238)<br>test(courses): a render proof that the teaching save sends no presentation half |
| #5882 | `6e1272590` | 2026-12-07 | 2 | privacy: the analytics switch a person can see now governs what is sent<br>docs(telemetry): the analytics consent needs the switch a person can see |
| #5888 | `09dd54205` | 2026-12-07 | 2 | fix(gates): check:callers exits non-zero on its own findings<br>chore(gates): prune the two caller-baseline lines whose modules now have readers |
| #5890 | `c25758148` | 2026-12-07 | 2 | fix(gates): a baseline records the date and the command, not a commit sha<br>fix(gates): a baseline date moves only when something measured it |
| #5897 | `be263c888` | 2026-12-07 | 2 | feat(i18n): the teaching systems explain themselves in Arabic too (2239)<br>fix(tests): the surface-lane manifest declared app/settings twice (2239) |
| #5901 | `15a07f807` | 2026-12-07 | 2 | fix(gates): a baseline records the date and the command, not a commit sha<br>fix(a11y): the saved-view delete control reaches the touch minimum, and the baseline tightens |
| #5919 | `65b3e823a` | 2026-12-07 | 1 | chore(gates): the unused-exports ceiling is true, and twelve exports stop being exported |
| #5934 | `9491fe4eb` | 2026-12-07 | 4 | feat(server): a route's access declaration is read at request time (#2817)<br>feat(server): a route may declare a different capability per method (#2817)<br>fix(server): a key is bounded by its scopes where the route declares what it needs (#2817)<br>fix(server): the course declaration sits with the body that runs (#2817) |
| #5991 | `4cbc758ba` | 2026-12-07 | 1 | refactor(a11y): delete a11y/settings.ts, whose behaviours now have live homes (5906) |
| #5994 | `8ae12de3b` | 2026-12-07 | 2 | fix(i18n): the permission prompt and center speak Arabic (5913)<br>fix(i18n): the readiness line joins in the reader's punctuation, and its digits follow the preference |
| #5995 | `d95e4ba56` | 2026-12-07 | 1 | fix(server): the audit routes name audit.read at the identity call, so the refusal says what is missing |
| #5998 | `0d983f926` | 2026-12-07 | 1 | fix(render-preview): drop the harness entry for the deleted /reading/tools page |
| #6000 | `2142acee7` | 2026-12-07 | 1 | fix(server): the exam routes name exam.read or exam.sit, so a key can reach them at all |
| #6001 | `90d62547b` | 2026-12-07 | 3 | feat(i18n): a lane for the flow-readiness card (5812, first step)<br>fix(i18n): the flow-readiness card paints Arabic from its own lane (5812)<br>test(web): the hand-set assertion reads the call the card makes |
| #6142 | `0e3f145b3` | 2026-12-07 | 4 | fix(i18n): two count labels go through the plural formatter (5866)<br>fix(i18n): the ingest studio reads its words from the catalog (5347)<br>fix(i18n): the password-policy refusal is a catalog message, not an English sentence in core (4229)<br>fix(i18n): the ingest studio's save button and card headings are catalog copy (5347) |
| #6143 | `59f394799` | 2026-12-07 | 4 | fix(routes): /pages answers with the page workspace instead of a 404 (2349)<br>fix(vault): the limits list says the vault is not in the backup (2383)<br>fix(courses): the teaching view stops shipping prose it never renders (5808)<br>test(routes): pin the /pages redirect so a config rewrite cannot drop it (2349) |
| #6144 | `9bb4f44de` | 2026-12-07 | 2 | fix(web): the crash screen speaks the reader's language (5669)<br>fix(web): the document-replacing crash screen states its language (5669) |
| #6145 | `4817a4e0e` | 2026-12-07 | 1 | i18n: five dynamic key calls become literals, on top of current main (5837) |
| #6146 | `d81967c5f` | 2026-12-07 | 2 | check(land-ready): run the template's gate claims instead of trusting the tick<br>docs(land-ready): the landing battery names the pre-land checks |
| #6263 | `f8cccd9e0` | 2026-12-07 | 1 | fix(web): a refused rename or revoke says so, and the device list stays |
| #6534 | `f57d6d172` | 2026-12-07 | 1 | fix(templates): a rollback is the owner's session, not a key with content.edit |
| #6535 | `e497889cf` | 2026-12-07 | 1 | fix(reports): closing a report asks channel.moderate, before the lookup |
| #6537 | `d9ca4e623` | 2026-12-07 | 1 | fix(billing): the settings write asks billing.manage, not the read capability |
| #6538 | `663350bb4` | 2026-12-07 | 1 | fix(world): the actor is the principal, not the constant 'default' |
| #6539 | `75101b9ef` | 2026-12-07 | 1 | fix(worklog): a task title a spreadsheet would evaluate exports as text |
| #6540 | `147b24240` | 2026-12-07 | 1 | fix(vault): the health marks ask the capability their effect names |
| #6542 | `b662f6752` | 2026-12-07 | 1 | fix(web): the platform runtime heading and the retry assertions read from the catalog |
| #6543 | `9d9886e38` | 2026-12-07 | 2 | fix(web): eight surfaces report a failed read through the shared <LoadFailure> (#3953)<br>fix(web): the version list's compare range, the retry assertion, and a gate that read a call as text |
| #6546 | `15a0ede76` | 2026-12-07 | 1 | fix(i18n): the five platform settings pages speak Arabic (#2743) |
| #6548 | `c76b3ca66` | 2026-12-07 | 1 | fix(i18n): a count of zero says today, not "in 0 days" |
| #6656 | `8a642adbc` | 2026-12-07 | 1 | fix(web): a card addressed by id is refused to a key pinned to another workspace |
| #6659 | `1afb8d74d` | 2026-12-07 | 1 | fix(web): the capture inbox is the install's own, so a pinned key cannot accept from it |
| #6660 | `270c8acc6` | 2026-12-07 | 2 | test(web): the seat rule recognises a guard by its name shape, and pins the four names it must not<br>test(web): the exclusion cases are written out, not generated from the list they guard |
| #6780 | `d02799870` | 2026-12-08 | 1 | refactor(keys): the key-route table splits into a key verdict and a session verdict (#6771) |
| #6788 | `110ab6445` | 2026-12-07 | 1 | fix(web): two physical direction utilities become logical, so check:direction is green |
| #6789 | `c0e723d8a` | 2026-12-07 | 1 | test(web): the clear-all cases drive the page instead of grepping it |
| #6792 | `a8dda7ff0` | 2026-12-07 | 2 | test(web): every AI route proves its own ai:invoke refusal<br>docs(core): tutor.practice has no scope, so the tutor is session-only in practice |
| #6799 | `a5326031a` | 2026-12-07 | 2 | chore(gates): three baselines registered, three counts and one shape corrected (5213)<br>docs(gates): totalDrift's comment says what the code does (6800) |
| #6802 | `f9f0eeb37` | 2026-12-07 | 2 | fix(web): the seat scanner asks where a workspace id came from (5213)<br>test(web): each seat entry says whether the check is missing or the repo already makes it |
| #6813 | `6f87f52e4` | 2026-12-07 | 1 | fix(vault): the epoch read is a session's, and a key is told so |
| #6816 | `ace2d4e22` | 2026-12-07 | 2 | fix(vault): the epoch read is a session's, and a key is told so<br>fix(vault): the epoch write is a session's too, and the dead check goes with it |
| #6818 | `9fcf0d60c` | 2026-12-07 | 1 | test(gates): the parse-order scan reads a consult in the read's own arguments |
| #6863 | `7fedde7df` | 2026-12-08 | 2 | refactor(keys): the key-route table splits into a key verdict and a session verdict (#6771)<br>docs(keys): the key-route page states both columns and the numbers it generates (6771) |
| #6989 | `674498866` | 2026-12-08 | 5 | i18n(wip): the four model studios read their 160 strings from the catalog (#2457)<br>i18n(s4m): key the copy the wide scan finds in the four model studios<br>i18n(s4m): the four model studios speak Arabic (#2457)<br>test(s4m): the four model studios are drawn in Arabic, and six tab labels were still English<br>test(s4m): pin the 211 keys the model studios' Arabic adds (#2457) |
| #6990 | `3f935c799` | 2026-12-08 | 5 | fix(i18n): four practice studios read their 93 strings from the catalog (#2457)<br>fix(i18n): the fourteen strings the first scanner could not see, in Schema Distillation and Threshold (#2457)<br>fix(i18n): keep the original English on threshold.27 and drop the digit from its Arabic (#2457)<br>i18n(s4m): key the copy the wide scan finds in the four practice studios<br>i18n(s4m): Arabic for the four practice studios, and the eight literals SkillsStudio still printed (#2457) |
| #6991 | `f613d73f9` | 2026-12-08 | 4 | fix(i18n): the Ontological Shift studio reads its 47 strings from the catalog (#2457)<br>fix(i18n): the twelve strings the first scanner could not see, in the Ontological Shift studio (#2457)<br>i18n(s4m): key the copy the wide scan finds in OntologicalShiftStudio<br>i18n(s4m): Arabic for the Ontological Shift studio, and its test's count (#2457) |
| #6992 | `c3eca6209` | 2026-12-08 | 4 | fix(i18n): the Dual-Process studio reads its 48 strings from the catalog (#2457)<br>fix(i18n): the six strings the first scanner could not see, in the Dual-Process studio (#2457)<br>i18n(s4m): key the copy the wide scan finds in DualProcessStudio<br>i18n(s4m): Arabic for the Dual-Process studio, and its test's count (#2457) |
| #6993 | `2686e9f75` | 2026-12-08 | 3 | wip: key the four recall studios (English only, Arabic to follow)<br>i18n(s4m): key the four recall studios, English only<br>i18n(s4m): Arabic for the four recall studios, which had none (#2457) |
| #6994 | `ea30a2706` | 2026-12-08 | 4 | i18n(s4m): the /palace-3d page paints its own chrome from a lane (#2457)<br>i18n(s4m): the /mindmap page paints its own chrome from the lane (#2457)<br>i18n(s4m): the /sleep-tmr page paints its own chrome from the lane (#2457)<br>test(s4m): the already-keyed page as the page tranche's regression case (#2457) |
| #6997 | `106c2a3c0` | 2026-12-08 | 1 | fix(extension): the catalogs the popup imports resolve again, and the 93 keys it asks for exist in both languages (#6756) |
| #7144 | `106c2a3c0` | 2026-12-08 | 1 | fix(extension): the catalogs the popup imports resolve again, and the 93 keys it asks for exist in both languages (#6756) |
| #7145 | `2ff423e2e` | 2026-12-08 | 5 | fix(i18n): nine translator call sites stop defaulting the locale to English (5127)<br>fix(i18n): the consistency page passes the locale its translator resolved (5127)<br>fix(i18n): three prop sites stop forcing English into a child that takes a locale (5127)<br>docs(i18n): the two server defaults say why English is the answer (5127)<br>fix(i18n): the consistency view's numbers follow its translator (5127) |
| #7153 | `6190424b6` | 2026-12-08 | 27 | fix(i18n): the Max Focus report card speaks the reader's language (7123)<br>fix(i18n): the planner's calendar subscriptions speak the reader's language (7123)<br>fix(i18n): the platform links panel speaks the reader's language (7123)<br>fix(i18n): the vault search speaks the reader's language (7123)<br>fix(i18n): two new strings stop shadowing strings already in the catalog (7123)<br>fix(i18n): the live calibration panel speaks the reader's language (7123)<br>fix(i18n): the Leitner progression speaks the reader's language (7123)<br>fix(i18n): the feedback-quality HUD speaks the reader's language (7123)<br>fix(i18n): the calibration panel's status word stops shadowing an older one (7123)<br>fix(i18n): the platform outbox speaks the reader's language (7123)<br>test(vault): assert the vault own empty-search sentence, not a copy of it<br>fix(i18n): the tonight panel speaks the reader language (7123)<br>fix(i18n): the capabilities bench speaks the reader language (7123)<br>fix(i18n): a failure on this panel speaks the reader language (7123)<br>fix(i18n): the numbers these panels print follow the stored numerals (7123)<br>fix(i18n): the advanced share panel speaks the reader language (7123)<br>fix(i18n): the share dialog speaks the reader language (7123)<br>fix(i18n): the interrogation page speaks the reader language (7123)<br>fix(i18n): the knowledge graph page speaks the reader language (7123)<br>fix(i18n): the 3D memory palace speaks the reader language (7123)<br>test(i18n): meet main's catalog keys and view-mode shape in the Arabic DOM suite<br>fix(i18n): the feedback HUD registers the lane it paints, and the plural allowlist parses again<br>fix(i18n): the merge's duplicate imports, the unimported formatter and the harness's key<br>test(i18n): the runtime panel's heading, paragraph and button are asserted in Arabic, and the suite's header says it ran<br>fix(i18n): the runtime panel's connection badge reads from the catalog, with a 360 proof shot<br>fix(i18n): the runtime panel words the values the report carries, and the 360 shot has no English left in it<br>test(i18n): the refresh label assertion reads #7156's key from the catalog instead of typing its English |
| #7351 | `9585f8900` | 2026-12-08 | 1 | fix(i18n): the pages surface registers each lane once |
| #7365 | `4b6443009` | 2026-12-08 | 1 | fix(i18n): the weekly streak card's freeze count selects instead of one frozen Arabic form |
| #7430 | `4f5e9ffec` | 2026-12-08 | 1 | docs(roadmap): sections 1, 2, 3 and 5 carry their verdicts, and the board is true in both directions |
| #7487 | `9aa3d9e3c` | 2026-12-08 | 1 | fix(web): the studios' translator calls sit in scopes that have a translator |
| #7488 | `2adfe71a3` | 2026-12-08 | 2 | test(gates): check-list-scope enters the fail-on-findings harness, with the empty scan as a case<br>docs(gates): say why check-baseline-quantity is not registered in the harness |
| #7489 | `329561427` | 2026-12-08 | 1 | test(gates): check-ink-on-fill takes LH_GATE_ROOT, and the harness proves it fails |
| #7490 | `6eb8f3025` | 2026-12-08 | 1 | test(gates): check-access-declarations takes LH_GATE_ROOT, and the harness reads its exit code |
| #7491 | `4120a6e60` | 2026-12-08 | 1 | test(gates): check-i18n-coverage takes LH_GATE_ROOT, and the harness reads its exit code |
| #7493 | `64776e065` | 2026-12-08 | 1 | fix(db): the audit chain's workspace is nullable, and the client-meta switch needs one |
| #7494 | `b4430f90b` | 2026-12-08 | 1 | docs(lane-box): the install runs tests and types, which takes both platform binaries |
| #7495 | `f3868e02c` | 2026-12-08 | 1 | feat(render-sweep): the sweep photographs client children, one row each |
| #7496 | `52ee24c9a` | 2026-12-08 | 1 | fix(web): the copy that names an optional value renders only when there is one |
| #7500 | `334e455dd` | 2026-12-08 | 1 | feat(gates): check:t-scope finds t( in a scope with no translator |
| #7503 | `ae72829ce` | 2026-12-08 | 1 | feat(landing): the door typechecks the closure of every changed file, and says what it could not check |
| #7576 | `7ae9be31a` | 2026-12-08 | 1 | style: prettier over the hand-written tree; the generated subsets are regenerated, not formatted (#3419) |
| #7850 | `9c5d131d7` | 2026-12-08 | 7 | i18n(ar): s4-ar-studios prose, first tranche (84 values)<br>i18n(ar): s4-ar-studios prose, second tranche (43 values)<br>i18n(ar): s4-ar-studios prose, third tranche (33 values)<br>i18n(ar): s4-ar-studios prose, fourth tranche (20 values)<br>i18n(ar): s4-ar-studios labels, first tranche (46 values)<br>i18n(ar): s4-ar-studios labels, second tranche (16 values)<br>i18n(ar): s4-ar-studios passive and good (15 values) |
| #8220 | `a27c98e54` | 2026-12-08 | 1 | chore(gate-map): regenerate the gate map from the tree it describes |
| #8325 | `34e9a628e` | 2026-12-08 | 2 | i18n(ar): s4-ar-studios reads Egyptian in its prose, and the header stops claiming MSA<br>i18n(ar): the passive forms in s4-ar-studios take the Egyptian اتّ pattern |
| #8355 | `509be024a` | 2026-12-08 | 1 | fix(i18n): a repaired deck-history row says how many cards, and the copy line stops claiming a duplication |
| #8477 | `f1240567c` | 2026-12-08 | 1 | check(land-ready): the door typechecks the closure of the files a landing touches |


## Verdicts for the 32 dated 2026-12-08

Worked first because a lane may still be holding them. One line each. `landed` means a replay onto main is open as a new pull request; this survey merged nothing.

If one of the 21 blocked is picked up first, these two are the ones, because their subjects name defects rather than bulk:

- `#7493` "fix(db): the audit chain's workspace is nullable, and the client-meta switch needs one" - two hand-written files, +13 -1, and the defect is a workspace that can be absent where the chain assumed one.
- `#7496` "fix(web): the copy that names an optional value renders only when there is one" - three hand-written files, +20 -14, and the defect is a sentence naming a value that may not exist.

Both are small, both conflict in files a person wrote rather than in a generated subset or a ratchet baseline, and neither is a series that is partly upstream already. The other 19 are as their note says: bulk, or generated files where the resolution is to regenerate, which needs a run nobody could make on the day this was written.

| PR | verdict | note |
| --- | --- | --- |
| #6780 | blocked | cherry-pick onto main conflicts in `apps/web/src/lib/key-route-policy.json` and `apps/web/tests/key-route-classification.test.ts` |
| #6863 | blocked | cherry-pick onto main conflicts in `docs/api-key-route-policy.md` |
| #6989 | blocked | replay stops on a commit that is already upstream (the series is partly on main); needs a lane to pick it up from there |
| #6990 | blocked | cherry-pick onto main conflicts in `apps/web/src/components/SkillsStudio.tsx` and `apps/web/src/ui/lane-catalogs/subsets/src-components--s4-ar-studios.ts` |
| #6991 | blocked | cherry-pick onto main conflicts in `apps/web/src/ui/lane-catalogs/subsets/src-components--s4-ar-studios.ts` and `packages/core/src/i18n/catalogs/lanes/s4-ar-studios.ar.ts` |
| #6992 | blocked | cherry-pick onto main conflicts in `apps/web/src/ui/lane-catalogs/subsets/src-components--s4-ar-studios.ts` and `packages/core/src/i18n/catalogs/lanes/s4-ar-studios.ar.ts` |
| #6993 | blocked | cherry-pick onto main conflicts in `apps/web/src/ui/lane-catalogs/subsets/src-components--s4-ar-studios.ts` and `apps/web/tests/recall-studios-arabic.test.ts` |
| #6994 | blocked | cherry-pick onto main conflicts in `apps/web/app/sleep-tmr/page.tsx` and `scripts/plural-allowlist.json` |
| #6997 | blocked | cherry-pick onto main conflicts in `apps/extension/tests/i18n-catalog.test.ts` and `packages/core/src/i18n/catalogs/lanes/a16-extension-screens.ar.ts` |
| #7144 | blocked | cherry-pick onto main conflicts in `apps/extension/tests/i18n-catalog.test.ts` and `packages/core/src/i18n/catalogs/lanes/a16-extension-screens.ar.ts` |
| #7145 | blocked | cherry-pick onto main conflicts in `apps/web/src/components/consistency/ConsistencyView.tsx` and `apps/web/tests/consistency-view.test.ts` |
| #7153 | blocked | cherry-pick onto main conflicts in `apps/web/tests/dom/platform-runtime-surface-ar-failure.test.tsx` |
| #7351 | superseded | main's pages-lane-catalogs.ts registers l6-learning-capture and p2-page-building once each; the duplicate imports and keys this branch removed are already gone |
| #7365 | landed | replayed onto main and opened as #8570 |
| #7430 | blocked | cherry-pick onto main conflicts in `docs/roadmap/area-7-design-motion-and-render.md` and `docs/roadmap/board.md` |
| #7487 | landed | replayed onto main and opened as #8571 |
| #7488 | landed | replayed onto main and opened as #8575 |
| #7489 | blocked | cherry-pick onto main conflicts in `scripts/check-ink-on-fill.mjs` |
| #7490 | blocked | cherry-pick onto main conflicts in `scripts/check-access-declarations.mjs` |
| #7491 | landed | replayed onto main and opened as #8577 |
| #7493 | blocked | cherry-pick onto main conflicts in `packages/core/src/access/audit-chain.ts` and `packages/db/src/repos/workspace-audit-trail.ts` |
| #7494 | landed | replayed onto main and opened as #8573 |
| #7495 | blocked | cherry-pick onto main conflicts in `apps/web/render-preview/sweep/sweep.cjs` |
| #7496 | blocked | cherry-pick onto main conflicts in `apps/web/src/components/CircadianAlertnessStudio.tsx` |
| #7500 | landed | replayed onto main and opened as #8578 |
| #7503 | superseded | main's check-land-ready.mjs already carries the types section, added by #8477 as #8538 |
| #7576 | blocked | cherry-pick onto main conflicts in `apps/web/app/metrics/page.tsx` and `apps/web/app/planner/page.tsx` |
| #7850 | blocked | replay stops on a commit that is already upstream (the series is partly on main); needs a lane to pick it up from there |
| #8220 | blocked | cherry-pick onto main conflicts in `scripts/gate-map.json` |
| #8325 | contained | landed as a24e2a7ea under #8325; the file differs from main today only because later commits edited it again |
| #8355 | contained | landed as e66e1d657 under #8373; main's generated subset is 14 keys ahead of this branch's copy |
| #8477 | landed | replayed onto main and opened as #8538 (merged, 84e7e2191) |

## Re-running the survey

```bash
git ls-remote origin 'refs/pull/*/head' | sed 's#.*refs/pull/##; s#/head.*##' | sort -n -u > refs.txt
# page /repos/OWNER/REPO/pulls?state=all&per_page=100 until empty, collect numbers, sort -u > visible.txt
comm -23 refs.txt visible.txt > invisible.txt
for n in $(cat invisible.txt); do
  git fetch --filter=tree:0 origin refs/pull/$n/head:refs/inv/$n
  git merge-base --is-ancestor refs/inv/$n origin/main && echo "$n ancestor"
done
git cherry -v origin/main refs/inv/<n>   # '+' commits main's patch-ids do not carry
```

## In flight

`#8477` (`refs/pull/8477/head` `f1240567c`) is real work that is not on main, and it is already held
by an open pull request, `#8538`. Check whether a branch's work is already held by an open pull
request before treating it as unrecovered.
