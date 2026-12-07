# Lanes

Who owns what, by lane tag. One line per lane: the tag, the side that owns it, the branch
prefix its work lands under, and the file series it has touched. A unit lane `C1`-`C8` or
`T1`-`T5` is shared by an A half and a B half, so it takes one line per half, never a line for
the bare unit.

`#1721` is where a lane is claimed. This file is the record of what was claimed, in one place,
so a reader does not have to reconstruct it from a comment thread. A lane owns an area, not a
directory (that is #1721's own rule), so the file series below is a locator for a reviewer, not
a boundary: it says where the lane's work has been, not where it may go next.

## Rules

1. **A lane tag that is not in this file is not evidence of ownership.** An unlisted tag reads
   as unowned. It does not read as somebody else's, and it does not read as free to take.
2. **A PR whose ownership cannot be established from this file is reviewed as UNPLACED.**
   Nobody demotes it, closes it, reassigns it or merges it on a guess. Unplaced is a state to be
   settled by the half that holds the tag, not a finding against the PR.
3. **The file says who filled which half, and when.** A half that is not written here is not a
   half that owns nothing; it is a half whose lines are not in this file yet.

## Filled halves

| Half | Tags | Filled by | Filled on |
| --- | --- | --- | --- |
| AHMED | `AHMED-L*`, `AHMED-MAINRED`, and the halves of unit lanes `C1`-`C8` and `T1`-`T5` that this half holds | the AHMED half | 2026-12-03 |
| other | not written here | not this half | not this date |

The rows below are the AHMED half. The other half's lanes are deliberately absent: under rule 1
an unlisted tag is unowned, and that is the honest reading of a half this file does not carry.
Add your own lane as a new row in the same shape, with the claim that establishes it. Do not
edit another half's rows.

## Lanes

Each file series is read from the lane's own claim and from the commits on its branches, never
from the author field, which names nobody.

| Lane | Owner side | Branch prefix | File series | Read from |
| --- | --- | --- | --- | --- |
| `AHMED-L11` | AHMED (thin) | `feat/unit-t2` (folded onto the unit branch) | `apps/web/app/marketplace/page.tsx`, `apps/web/src/components/marketplace/**`, `apps/web/src/lib/marketplace-update-queue.ts`, `apps/web/tests/marketplace-update-*.test.ts`, `packages/core/src/i18n/catalogs/lanes/l3-design-marketplace.ts` | commits `a8d5bc49c` and `2fad8e236`, named under this tag in PR #1782's body; no claim comment in #1721 |
| `AHMED-L13` | AHMED | `feat/unit-c3` | the `C3` B series above, which this tag's own PR body states | PR #1776 opens with `AHMED-L13`; no claim comment in #1721, and no commit carries the tag |
| `AHMED-L16` | AHMED | `AHMED-L16-` | `packages/core/src/touch-targets/**`, `scripts/check-touch-targets.mjs`, `scripts/touch-targets-baseline.json`, `apps/web/src/**` | claim 7367089417; commits, 19 files |
| `AHMED-L18` | AHMED | `feat/asset-credits-check` | `packages/core/src/**`, `apps/web/app/**`, `scripts/check-assets.ts` | PR #1518 title carries the tag; commits, 15 files |
| `AHMED-L20` | AHMED | `feat/prm-roles-share-links` (claimed, not on the remote today) | `packages/core/src/limits/**`, `packages/core/src/leagues/authority.ts`, `apps/web/src/server/public-limits.ts`, `docs/product-spec/11-permissions-security/**` | claims 7366162762, 7366178246; no branch to read commits from |
| `AHMED-L24` | AHMED | `feat/collab-*` | `packages/core/src/collaborative/**`, `apps/web/src/**` | claim 7366646737; commits, 42 files over 3 branches |
| `AHMED-L25` | AHMED (two records: one withdrawn, one live) | live: `feat/unit-t4`. Withdrawn: none on the remote, `fix/tooling-manifest` was never pushed | live: `apps/web/src/components/PlatformShortcutsPanel.tsx`, `apps/web/src/components/SettingsStorageNotice.tsx`, `apps/web/app/settings/layout.tsx`, `apps/web/app/settings/storage/page.tsx`, `apps/web/src/lib/device-storage.ts`, `apps/web/src/lib/pack-store.ts`, `apps/web/src/lib/collab-queue.ts`. Withdrawn: `scripts/run-node-tests.mjs` and its test, not held | live: commits `c0236b732`, `ad9e81942`, `b326a0ac4` and `7ebcfd05f` on `feat/unit-t4`, the T4 resilience work. Withdrawn: claim 7370375671, withdrawn by 7370403620, `check:tooling` is `T5` A. `apps/web/src/lib/settings-store.ts` is in the same live commits and is recorded under `AHMED-L36` |
| `AHMED-L26` | AHMED (thin: no claim comment) | `feat/unit-t1`, `fix/course-path-prerequisite-advice` | the course-path series recorded in the `T1` row, which is the same nine files on the advice branch | four commits carry the tag, three on `feat/unit-t1` and one on `fix/course-path-prerequisite-advice`; the only thing thin about the row is that #1721 has no claim comment for it |
| `AHMED-L27` | AHMED | `feat/study-calendar-*` | `packages/core/src/study-calendar/**`, `docs/study-calendar.md`, `apps/web/src/**` | claims 7365996459, 7366049861; commits, 13 files |
| `AHMED-L28` | AHMED | `feat/notes-csv-roundtrip-l28` | `packages/core/src/export/**`, `packages/core/src/import/**`, `packages/db/src/repos/notes-import.ts` | claim 7366210474; commits, 13 files |
| `AHMED-L29` | AHMED | `scratch/b7-*`, `feat/print-deck-sheet-pagination` | `packages/core/src/cards/print-sheet.ts`, `apps/web/src/**` (print sheet), `apps/web/tests/**`, `docs/print-evidence/pagesheet/**` | claims 7365985363 and 5 more; commits, 83 files |
| `AHMED-L30` | AHMED | `fix/*-l30` | `apps/web/src/**` (theme tokens and colours), `apps/web/app/globals.css`, `packages/core/src/a11y/**`, `scripts/check-text-scale.mjs` | claims 7365995128 and 5 more; commits, 192 files |
| `AHMED-L31` | AHMED | `docs/l31-*` | `docs/working-on-this-repo.md`, `docs/verifying-your-work.md`, `docs/ci.md`, `docs/README.md`, `CONTRIBUTING.md` | claims 7365994116, 7366042844, 7366849483; commits, 7 files |
| `AHMED-L32` | AHMED | `feat/mobile-installed-experience`, `feat/standalone-back`, `feat/install-affordance`, `feat/offline-page-drift`, `feat/platform-mobile-config-check` | `apps/web/src/**`, `packages/core/src/platform/**`, `apps/web/public/offline.html` | claims 7365995141 and 3 more; commits, 24 files |
| `AHMED-L33` | AHMED | `feat/exam-sitting-insights`, `feat/exam-practice-misses`, `fix/exam-remediation-deck` | `packages/core/src/exam-profiles/**`, `apps/web/src/components/exam-profiles/**`, `apps/web/src/server/handlers/exam-attempts/**` | claims 7365998008 and 2 more; commits, 31 files |
| `AHMED-L35` | AHMED | `ahmed-l35/` | `apps/web/src/components/pages/**`, `apps/web/src/server/handlers/pages/route.ts`, `packages/core/src/**` | PR #1610 title carries no tag; branch `ahmed-l35/page-starters` and its commits, 13 files |
| `AHMED-L36` | AHMED | `AHMED-L36-` | `packages/db/src/**`, `packages/core/src/integrity/**`, `apps/web/app/api/diagnostics/**`, `apps/web/app/diagnostics/**` | claims 7365996792 and 5 more; commits, 61 files over 5 branches |
| `AHMED-L37` | AHMED | `ahmed-l37-` | `packages/core/src/sites/search.ts`, `apps/web/src/server/handlers/search/**`, `apps/web/src/server/handlers/s/[publicId]/search/route.ts`, `packages/db/src/**` (attachment text) | claims 7366053826, 7366088118; commits, 20 files over 3 branches |
| `AHMED-L38` | AHMED | `ahmed/l38-` | `packages/core/src/notation.ts`, `apps/web/src/ui/MathText.tsx`, `apps/web/app/review/page.tsx`, `apps/web/app/print/page.tsx` | claims 7365997170, 7366044065; commits, 13 files over 3 branches |
| `AHMED-L40` | AHMED | `feat/voice-dictation`, `feat/capture-dictation` | `packages/core/src/capture/transcription-policy.ts`, `apps/web/src/**`, `apps/web/tests/**` | claims 7366004733 and 2 more; commits, 21 files |
| `AHMED-L41` | AHMED | `ahmed/l41-` | `apps/web/src/components/**`, `apps/web/src/lib/app-shortcuts.ts`, `docs/accessibility-app-wide.md`, `docs/commands-and-hotkeys.md` | claims 7365995706 and 2 more; commits, 39 files over 2 branches |
| `AHMED-L42` | AHMED | `fix/*-l42`, `AHMED-L42-` | `packages/core/src/i18n/**`, `scripts/plural-*.mjs`, `apps/web/app/**` (RTL surfaces), `apps/web/tests/rtl/**` | claims 7365993390 and 4 more; commits, 183 files over 2 branches |
| `AHMED-L43` | AHMED | `ahmed-l43/` | `scripts/check-route-bytes.mjs`, `scripts/route-bytes-domains.mjs`, `scripts/route-bytes-baseline.json` | claims 7366045172 and 2 more; commits, 4 files |
| `AHMED-L44` | AHMED | `feat/unit-c5` | the billing series recorded in the `C5` A row | twelve commits carry the tag; no claim comment in #1721 |
| `AHMED-MAINRED` | AHMED | `AHMED-MAINRED-` | `apps/extension/src/capture.ts`, `packages/db/src/repos/tasks.ts`, `apps/web/tests/live-announcer-wiring.test.ts` | commits on the three `AHMED-MAINRED-` branches, 3 files |
| `C1` (half UNPLACED) | UNPLACED | `feat/unit-c1` | none held by us: the PR is the lane A half, its body carries no `AHMED` tag, and none of its 29 commits carries one either | PR #1775 |
| `C2` (half UNPLACED) | UNPLACED | `feat/unit-c2` | none held by us, same reading | PR #1774 |
| `C3` B | AHMED | `feat/unit-c3` | `packages/core/src/pages/**` (17 modules), and the `/p/canvas`, `/p/print`, `/p/[token]` surfaces they draw | PR #1776 body opens with `AHMED-L13` and is the lane B half; it lists lane B's modules and puts lane A on `packages/core/src/blocks/**` |
| `C4` (half UNPLACED) | UNPLACED | `feat/unit-c4` | none held by us, same reading | PR #1771 |
| `C5` A | AHMED (thin) | `feat/unit-c5` | `apps/web/src/components/billing/**`, `apps/web/src/server/handlers/billing/**`, `packages/db/src/repos/billing*.ts` | our `AHMED-L44` commits hold the sections the PR body gives lane A, and #1785 is the unit's content; the other half's file records C5 as unrecorded, so this is a thin claim on our side, none on the lead's: if asked who holds C5 A, nobody in the tree |
| `C6` (half UNPLACED) | UNPLACED | `feat/unit-c6` | none held by us, same reading | PR #1784 |
| `C8` (half UNPLACED) | UNPLACED | `feat/unit-c8` | we hold `packages/db/src/repos/workspace-admin.ts`, `packages/db/src/repos/owner-auth.ts` and `apps/web/src/server/handlers/admin/members/route.ts` | one lane carries the whole unit, so there is no half to state; no claim of ours names C8. PR #1767 |
| `T1` (half UNPLACED) | UNPLACED | `feat/unit-t1` | we hold `packages/core/src/course-path/**`, `apps/web/src/components/course-path/**`, `docs/course-path.md` | PR #1779 body is the `LH-W15` lane B half, so B is not ours; no claim of ours names T1 A, and our commits there are a lane folded onto the branch |
| `T2` (half UNPLACED) | UNPLACED | `feat/unit-t2` | no series of ours in this unit's own modules: our commits on the branch belong to other rows (sites search, marketplace) | PR #1782 |
| `T3` (half UNPLACED) | UNPLACED | `feat/unit-t3` | no series of ours in this unit's own modules: our commits on the branch belong to other rows (text scale, notes export) | PR #1783 |
| `T4` B | AHMED (thin) | `feat/unit-t4` | `apps/web/app/settings/browser`, `.../devices`, `.../direction`, `.../platform-failures`, `.../policy`, `.../updates`, `.../windows`, `apps/web/app/api/platform/**`, `apps/web/public/sw.js` | our `AHMED-L32` commits and `AHMED-L25`'s live t4 commits (`c0236b732`, `ad9e81942`, `b326a0ac4`, `7ebcfd05f`, not its withdrawn claim) hold the modules the PR body gives lane B (42-82: platform-files, platform-network, platform-storage, shell, offline, device); the body carries no tag of ours. `apps/web/public/offline.html` sits in the same commits and is recorded under `AHMED-L32` |
| `T5` B | AHMED | `feat/unit-t5` | `packages/core/src/i18n/plural.ts`, `packages/core/src/i18n/index.ts`, `packages/core/src/i18n/format-options.ts`, `packages/core/tests/i18n-*.test.ts` | claim 7366765998 states the half itself: "unit T5 (B5, platform edges and device matrix)", with these modules listed; the RTL tests it also names are recorded under `AHMED-L42`, the lane that holds them |
| `lh-w16` | UNPLACED | `lh-w16/` | `packages/core/src/i18n/catalogs/lanes/**`, `apps/web/src/components/TransportPanel.tsx`, `apps/web/src/components/RemedialPanel.tsx`, `apps/web/tests/**` | no claim in this half and no `AHMED` tag on any of its nine branches; the tag is `LH-W16`, a family this half does not fill. Files read from its commits, 51 files |

## Notes on the thinner rows

- `AHMED-L20`: claimed, and the claim names `feat/prm-roles-share-links`, but no such branch is
  on the remote today, so its series is the claim's paths only.
- `AHMED-L35`: no claim comment in `#1721`. It is in this file from its branch name, its commits
  and PR #1610.
- `lh-w16`: reviewed as UNPLACED under rule 2. Its branches are live and its PRs are open; this
  file simply does not place them, and no one demotes them for that.
- Unit rows are per half. `T5` B, `C3` B and `T4` B are this half's; `C5` A is read from the
  files our commits hold, not from a claim, and is marked thin for that reason. `C1`, `C2`,
  `C4`, `C6`, `C8`, `T1`, `T2` and `T3` carry a half marked UNPLACED: their branches are live
  and their PRs are open, but nothing in this half's record names which half of the unit is
  ours, so the file does not guess one. Nobody demotes those PRs for it (rule 2).
- `C8` is the one unit here with no second half at all: its PR says one lane carries the whole
  unit, so there is no A or B to state and the row records only what we hold in it.
- `C7` has no row: the unit is unrecorded, claimed by neither side. None of its 23 commits carries
  a tag of ours, and the other half's file records C7 as unrecorded too. Our only work in it is
  `AHMED-L30`'s theme print set, on `wip/c7-theme-print-set`, recorded under `AHMED-L30`.
- Comment 7366324229 on `#1721` assigns whole units to two sides by label. This file does not
  use that table for the unit rows: it assigns units, while a unit here is shared by halves,
  and where the two readings disagree the half is marked UNPLACED instead of resolved.
- `#1789` is 73 paths against `13a7b0d84`. Its per-category counts sum to 70, not 73, because
  three tests under `packages/*/tests` sit outside `src`:
  `packages/core/tests/design-systems-print-set-validation.test.ts`,
  `packages/db/tests/designs-print-set.test.ts` and `packages/db/tests/online-themes.test.ts`.
- The announcer series is UNOWNED in this half: the announce module and its test, and the
  shell-main page changes that came with them. `d05641caa` holds that series, and it is lane A15,
  not ours by file series: no commit on `a15/spec-16-announce` carries a tag of ours, and our two
  a11y branches touch neither the announce test nor those pages. Our nearest file is
  `apps/web/tests/live-announcer-wiring.test.ts`, which is `AHMED-MAINRED`'s and is a different
  series.

## Shared paths with the other half

A shared path is a conflict surface. It is not ownership evidence and it is not a defect: on a
shared unit branch, two lanes editing one file is the expected fold-in. These sixteen paths sit in
both halves' file series (ours at `54864f22b`, the other half's list at sha256
`9bb8b225cd8a725be20376fb77fa2b258139d1eacda5484e66c5f1224592467f`, 398 paths over 7 branches).
The commits on each side, and whether our file names them, are in the shared-path list sent with
this change; the table here is the index.

| Path | Branch | Our row |
| --- | --- | --- |
| `apps/web/app/marketplace/page.tsx` | `feat/unit-t4` | `AHMED-L11` |
| `apps/web/src/lib/marketplace-update-queue.ts` | `feat/unit-t2` | `AHMED-L11` |
| `packages/core/src/i18n/catalogs/lanes/l3-design-marketplace.ts` | `feat/unit-t2` | `AHMED-L11` |
| `apps/web/app/settings/storage/page.tsx` | `feat/unit-t4` | `AHMED-L25` |
| `apps/web/src/lib/device-storage.ts` | `feat/unit-t4` | `AHMED-L25` |
| `apps/web/src/lib/pack-store.ts` | `feat/unit-t4` | `AHMED-L25` |
| `apps/web/app/globals.css` | `feat/unit-t4` | `AHMED-L30` |
| `docs/working-on-this-repo.md` | `feat/unit-t2` | `AHMED-L31` |
| `apps/web/public/offline.html` | `feat/unit-t4` | `AHMED-L32` |
| `apps/web/src/server/handlers/pages/route.ts` | `feat/unit-t2` | `AHMED-L35` |
| `packages/core/src/sites/search.ts` | `feat/unit-t2` | `AHMED-L37` |
| `apps/web/src/server/handlers/s/[publicId]/search/route.ts` | `feat/unit-t2` | `AHMED-L37` |
| `apps/web/app/review/page.tsx` | `fix/design-laws-green` | `AHMED-L38` |
| `scripts/check-route-bytes.mjs` | `feat/unit-t4` | `AHMED-L43` |
| `scripts/route-bytes-baseline.json` | `feat/unit-c3` | `AHMED-L43` |
| `apps/web/public/sw.js` | `feat/unit-t4` | `T4` B |

Eight of the sixteen carry more than one commit on their branch:
`apps/web/src/lib/marketplace-update-queue.ts`,
`packages/core/src/i18n/catalogs/lanes/l3-design-marketplace.ts`, `apps/web/src/lib/device-storage.ts`,
`apps/web/src/lib/pack-store.ts`, `docs/working-on-this-repo.md`,
`apps/web/src/server/handlers/s/[publicId]/search/route.ts`, `scripts/route-bytes-baseline.json` and
`apps/web/public/sw.js`. On none of them do all of those commits carry a lane tag, so this file does
not state that two lanes edited the path in different commits; the commits are named in the
shared-path list so the other half can settle it.

### Formatting-only debt on `l3-design-marketplace.ts`

`packages/core/src/i18n/catalogs/lanes/l3-design-marketplace.ts` is the one shared path here with
formatting-only debt. Formatting-only means the change touches no catalog key, sentence or order:
each entry is a single line broken after its key, so a formatting commit moves line breaks and
nothing else.

The count is 14 source lines, not 42. Fourteen lines are rewrapped into 28, and the diff is 42
changed lines, because a removed line and its replacement each count. Four of the 14 are the
theming lane's, added in `9ab482d5b`: lines 137, 139, 141 and 398. The other ten are foreign: all
ten blame to one merged commit, `c58cc5b4cb49ef83fef22d225d29d32f32931b18`
("feat(web): show what leaves the device before publishing (MKT-021.1, MKT-204) (#1375)"). Those
ten are merged history, not lines on `feat/unit-t2` or on any lane branch. At base `13a7b0d84` the
same command gives the same ten lines.

The command and both shas, as the line list prints them (that list is sha256
`5121a57ff086880ae55e48105b30fa02a38570bfcf3f6e29ac35c4b8610ed208`):

```
F=packages/core/src/i18n/catalogs/lanes/l3-design-marketplace.ts
npx prettier "$F" > /tmp/pc/pretty.ts
diff -U0 "$F" /tmp/pc/pretty.ts
```

- HEAD `9ab482d5baded4f4c1eef2fef1c5725fdc8ecfe1` (`feat/unit-t3`): 8 hunks, 14 source lines
  rewrapped into 28, 42 changed lines.
- Base `13a7b0d84f1d8d18f0d7197eb5edfd4a866ec07f` (`origin/main`): 4 hunks, 10 source lines
  rewrapped into 20, 30 changed lines, and they are the same ten that are not the theming lane's.

Rule: whichever of `feat/unit-t2` or the formatting sweep lands second formats this file in one
commit. Until then this half leaves the file alone.

Correction, appended: an earlier paragraph in this section says that on none of the eight
multi-commit paths do all of their commits carry a lane tag. That is wrong for two of them. On
`apps/web/public/sw.js` all three commits carry `AHMED-L32`, and on
`apps/web/src/server/handlers/s/[publicId]/search/route.ts` both carry `AHMED-L37`. The point that
paragraph makes still stands: on neither path do the tags show two lanes editing the file in
different commits.

Provenance for this section: the line list is the theming lane's, not the lead's, and the per-line
blame reading above is that lane's measurement. We re-ran the same command ourselves at
`9ab482d5b` and at `13a7b0d84`, with prettier `3.10.1` from this repository's install, and the
result matches the list line for line:

- At `9ab482d5b`: 8 hunks, 14 source lines rewrapped into 28, 42 changed lines, the same fourteen
  line numbers and the same source widths. `git blame` at that commit puts lines 137, 139, 141 and
  398 in `9ab482d5b` and the other ten in `c58cc5b4cb`.
- At `13a7b0d84`: 4 hunks, 10 source lines rewrapped into 20, 30 changed lines, the same ten.

`c58cc5b4cb` is an ancestor of `origin/main`, so those ten are merged history and not lines on a
lane branch.
