# Lanes

Who holds what, on our side only. Filled by the unit T2 lane on 2026-12-03, from the branches
themselves: a row's file series is the set of paths its branch changes against its merge base with
`main` (13a7b0d84), not a claim from a body.

A row is a tag plus a half, never a bare tag. `T5 A` and `T5 B` are two rows; a bare `T5` is not a
row and cannot be evidence of ownership. Where we hold one half of a unit, the row says which half.
Where the other half is unclaimed or unknown, the row says that instead of leaving the tag bare.

Two rules, because tonight they cost four people twenty minutes each:

- A lane may not act on an ownership claim that is not in this file or in a body it can read. If a
  PR's ownership is unsettled here, the PR is **unplaced** and nobody changes its state.
- An empty owner cell means unrecorded, not unowned. Do not fill it from memory, from a PR author
  field, or from the commit identity: every PR and commit in this repository carries the same
  account, so neither identifies a lane.

A row marked **thin** is a row whose evidence is weaker than it looks: a branch named but not on the
remote, a series with no claim behind it, or a holder recorded from an assignment rather than from a
branch. A thin row that reads as solid is the same failure as a guessed row.

## Rows we hold

| Row                      | Holder                                                    | Branch                               | File series it holds                                                                                                                                                                                                                                 | Strength                                                                                                                  |
| ------------------------ | --------------------------------------------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| T2 A                     | ours, this lane (arbiter/bookkeeper)                      | `feat/unit-t2`                       | collaboration and community: `apps/web/app/api/comments/orphans*`, `apps/web/app/comments`, collab status and notices, notifications payload and digest, and `packages/db/src/migrations/index.ts` as its single writer. 178 files against 13a7b0d84 | solid: branch on the remote, series measured                                                                              |
| T2 B                     | ours, the other T2 half                                   | `feat/unit-t2` (same branch as T2 A) | its commits land on the same branch, so its series is not separable from T2 A's by branch. Overlap inside the half is ours to keep apart, not the other side's                                                                                       | solid on the branch, **thin** on the series split: the two halves share one series and nothing in the tree separates them |
| T4 A                     | ours, half only: the `OfflineBanner` removal              | unrecorded                           | the assigned item is the `OfflineBanner` removal rebased onto `b326a0ac4`. No branch of ours carries it yet, so there is no series to measure                                                                                                        | **thin**: assignment, not a branch                                                                                        |
| C3 A                     | ours, half only: the single-act check once a page renders | unrecorded                           | the assigned item is the single-act check; no branch of ours carries it yet                                                                                                                                                                          | **thin**: assignment, not a branch                                                                                        |
| design laws (cross-unit) | ours                                                      | `fix/design-laws-green`              | the app-wide design gate and the token sweep: 16 files, all in `apps/web`                                                                                                                                                                            | solid: branch on the remote, series measured                                                                              |
| offline writes doc       | ours                                                      | `fix/offline-writes-doc`             | `docs/web-offline-and-performance.md` only                                                                                                                                                                                                           | solid                                                                                                                     |
| lane file                | ours                                                      | `docs/lanes`                         | `docs/lanes.md` only                                                                                                                                                                                                                                 | solid                                                                                                                     |
| JSX for the DOM suite    | ours                                                      | `fix/dom-jsx-automatic`              | `apps/web/vitest.dom.config.ts` only, one line                                                                                                                                                                                                       | solid                                                                                                                     |

## Rows we do not hold

Each row below is a half of a unit whose holder is not recorded here. They are not ours to act on,
and none of them may be treated as placed. Where the half is not even claimed, the row says so.

| Row         | Holder     | Branch         | File series                                                                                                          | Strength                                                         |
| ----------- | ---------- | -------------- | -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| T1 A        | unrecorded | `feat/unit-t1` | exam attempts and drills: `apps/web/app/api/exam-attempts/drill`, `.github/workflows`, `CONTRIBUTING.md` (299 files) | **thin**: branch exists, no claim names the half                 |
| T1 B        | unrecorded | not named      | none                                                                                                                 | **thin**: no branch and no claim                                 |
| T3 A / T3 B | unrecorded | `feat/unit-t3` | boards, course certificates, capacity diagnostics (223 files)                                                        | **thin**: one branch for the unit, halves not split              |
| T4 B        | unrecorded | `feat/unit-t4` | 159 files; `apps/web/app/api/admin/workspace/delete`, platform server routes, `README.md`                            | **thin**: the branch exists but nothing records which half it is |
| T5 A / T5 B | unrecorded | `feat/unit-t5` | platform edges and diagnostics (103 files)                                                                           | **thin**: one branch for the unit, halves not split              |
| T6 A / T6 B | unrecorded | `feat/unit-t6` | admin flags and runtime (130 files)                                                                                  | **thin**: one branch for the unit, halves not split              |
| T7 A / T7 B | unrecorded | `feat/unit-t7` | bookmarks, quotes, scene (20 files)                                                                                  | **thin**: one branch for the unit, halves not split              |
| C1 A / C1 B | unrecorded | `feat/unit-c1` | capture and inbox (72 files)                                                                                         | **thin**                                                         |
| C2 A / C2 B | unrecorded | `feat/unit-c2` | reading and highlights (46 files)                                                                                    | **thin**                                                         |
| C3 B        | unrecorded | `feat/unit-c3` | 69 files; pages, canvas and designer                                                                                 | **thin**: the branch exists, nothing records which half it is    |
| C4 A / C4 B | unrecorded | `feat/unit-c4` | focus screens (26 files)                                                                                             | **thin**                                                         |
| C5 A / C5 B | unrecorded | `feat/unit-c5` | billing (72 files)                                                                                                   | **thin**                                                         |
| C6 A / C6 B | unrecorded | `feat/unit-c6` | admin workspace delete, platform server diagnostics, form responses (56 files)                                       | **thin**                                                         |
| C7 A / C7 B | unrecorded | `feat/unit-c7` | online library (73 files)                                                                                            | **thin**                                                         |
| C8 A / C8 B | unrecorded | `feat/unit-c8` | admin compliance, members, restore points (86 files)                                                                 | **thin**                                                         |
| lh-w16      | UNPLACED   | not named      | 51-file series, PRs untouched                                                                                        | matches the other side's treatment: unclaimable, so unplaced     |

Branches outside the fifteen unit branches are not rows here, because nothing in this file can vouch
for them. A PR from one of those is unplaced until a row is added with the same evidence: the paths
its branch changes against its merge base.
