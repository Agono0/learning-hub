# Lanes

Who holds what, on our side only. Filled by the unit T2 lane on 2026-12-03, from the branches
themselves: each row's file series is the set of paths that branch changes against its merge base
with `main` (13a7b0d84), not a claim from a body.

Two rules, because tonight they cost four people twenty minutes each:

- A lane may not act on an ownership claim that is not in this file or in a body it can read. If a
  PR's ownership is unsettled here, the PR is **unplaced** and nobody changes its state.
- An empty owner cell means unrecorded, not unowned. Do not fill it from memory, from a PR author
  field, or from the commit identity: every PR and commit in this repository carries the same
  account, so neither identifies a lane.

| Tag | Branch prefix | Owner | File series it holds |
| --- | --- | --- | --- |
| T1 | `feat/unit-t1` | unrecorded | exam attempts and drills: `apps/web/app/api/exam-attempts/drill`, `.github/workflows`, `CONTRIBUTING.md` (299 files against main) |
| T2 | `feat/unit-t2` | this lane (lane A, arbiter/bookkeeper) | collaboration and community: `apps/web/app/api/comments/orphans*`, `apps/web/app/comments`, collab status and notices, notifications payload and digest, `packages/db/src/migrations/index.ts` (its single writer) |
| T3 | `feat/unit-t3` | unrecorded | boards, course certificates, capacity diagnostics: `apps/web/app/boards`, `apps/web/app/courses/certificate`, `apps/web/app/diagnostics/capacity` (223 files) |
| T4 | `feat/unit-t4` | unrecorded | `apps/web/app/api/admin/workspace/delete`, platform server routes, `README.md` (159 files) |
| T5 | `feat/unit-t5` | unrecorded | platform edges and diagnostics: `apps/web/app/api/diagnostics/platform-edges`, `apps/web/app/diagnostics` (103 files) |
| T6 | `feat/unit-t6` | unrecorded | admin flags and runtime: `apps/web/app/api/admin/flags`, `apps/web/app/api/admin/runtime`, `.github/workflows` (130 files) |
| T7 | `feat/unit-t7` | unrecorded | bookmarks, quotes, scene: `apps/web/app/bookmarks`, `apps/web/app/quotes`, `apps/web/app/scene` (20 files) |
| C1 | `feat/unit-c1` | unrecorded | capture and inbox: `apps/web/app/api/capture/link`, `apps/web/app/capture/share`, `apps/web/app/inbox`, `apps/web/app/ingest` (72 files) |
| C2 | `feat/unit-c2` | unrecorded | reading and highlights: `apps/web/app/reading`, `apps/web/src/components/reading` (46 files) |
| C3 | `feat/unit-c3` | unrecorded | pages, canvas and designer: `apps/web/app/pages/canvas`, `apps/web/app/pages/designer`, `apps/web/app/api/pages/graph/path` (69 files) |
| C4 | `feat/unit-c4` | unrecorded | focus screens: `apps/web/app/focus`, `apps/web/src/components/focus` (26 files) |
| C5 | `feat/unit-c5` | unrecorded | billing: `apps/web/app/api/billing/invoices`, `apps/web/app/api/billing/exemptions` (72 files) |
| C6 | `feat/unit-c6` | unrecorded | admin workspace delete, platform server diagnostics, form responses (56 files) |
| C7 | `feat/unit-c7` | unrecorded | online library: `apps/web/app/api/online/library/*`, `apps/web/app/api/online/insights` (73 files) |
| C8 | `feat/unit-c8` | unrecorded | admin compliance, members, restore points: `apps/web/app/api/admin/compliance`, `apps/web/app/api/admin/members`, `apps/web/app/api/admin/restore-points` (86 files) |

Lanes outside the fifteen unit branches are not listed here, because their branches are not
`feat/unit-*` and nothing in this file can vouch for them. A PR from one of those is unplaced until
a row is added with the same evidence: the paths its branch changes against its merge base.
