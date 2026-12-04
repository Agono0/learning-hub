# SHARED-EDITS-S6-AK — shared-file lines this slice needs applied

Slice S6-AK (WS-2 + OPS-1 operator areas, break-glass, WS-1 workspace/tokens). Everything below is
a line for a shared file this slice must not edit itself. Base: `origin/feat/section-6-product-areas`
at `97b23303`.

## 1. `scripts/module-callers-baseline.json` — remove these 12 rows (now reachable)

Verified with `node scripts/module-callers.mjs --json` on this slice's tree: exactly these 12 are
in `nowReachable`, and the only `added` (unreachable, not in baseline) entries are the two new lane
files, which wait on the lane registry lines below.

- `packages/core/src/account/signin-history.ts`
- `packages/core/src/admin/backups.ts`
- `packages/core/src/admin/duplicate-workspace.ts`
- `packages/core/src/admin/offboarding.ts`
- `packages/core/src/admin/runbooks.ts`
- `packages/core/src/operator/grants.ts`
- `packages/core/src/privacy/incidents.ts`
- `packages/core/src/retention/settings.ts`
- `packages/core/src/secrets/audit.ts`
- `packages/core/src/secrets/index.ts`
- `packages/core/src/secrets/rotate.ts`
- `packages/core/src/support/session.ts`

New modules with readers (never in the baseline): `core/operator/areas.ts` (reader:
`handlers/operator/areas/route.ts`), `core/admin/job-registry.ts` (reader: `core/operator/areas.ts`),
`core/workspace/tokens.ts` (readers: `handlers/workspace/tokens/route.ts`,
`handlers/workspace/tokens/revoke/route.ts`).

## 2. Lane registry (generated; run `node scripts/gen-lane-catalogs.mjs` once)

Exactly the 7 lines the generator writes for lane `s6ak-operator-areas`:

- `lanes/en-lanes.ts`: `import { en as en_s6ak_operator_areas } from './s6ak-operator-areas'` and
  `  en_s6ak_operator_areas,` in the map.
- `lanes/ar-lanes.ts`: `import { ar as ar_s6ak_operator_areas } from './s6ak-operator-areas.ar'` and
  `  ar_s6ak_operator_areas,` in the map.
- `lanes/files.ts`: the same two imports plus
  `  's6ak-operator-areas': { en: en_s6ak_operator_areas, ar: ar_s6ak_operator_areas },` in `LANE_FILES`.

Until these land, `s6ak.*` keys render as keys on `/settings/operator`; the lane files themselves
are in this patch.

## 3. `docs/wiring-backlog.md` — row updates (readers now exist)

Workspace administration group:

- `core/account/signin-history.ts` → Reader: `core/operator/areas.ts`, `GET /api/operator/areas`,
  `components/OperatorAreas.tsx` on /settings/operator.
- `core/admin/backups.ts`, `core/admin/duplicate-workspace.ts`, `core/admin/offboarding.ts`,
  `core/admin/runbooks.ts` → same reader line. Runbooks additionally: new `core/admin/job-registry.ts`
  is the registry, `runbookRegistryCheck()` runs the check.
- `core/operator/grants.ts` → Reader: `GET/POST /api/operator/grants`, break-glass panel in
  `components/OperatorAreas.tsx`.
- `core/retention/settings.ts` → same reader line as the other admin rows.
- `core/workspace/tokens.ts` → new module; Readers: `handlers/workspace/tokens/route.ts` (GET policy,
  POST mint decision) and `handlers/workspace/tokens/revoke/route.ts` (PAT-002 reason step).

Service keys, support, privacy group:

- `core/secrets/index.ts`, `core/secrets/audit.ts`, `core/secrets/rotate.ts`,
  `core/privacy/incidents.ts`, `core/support/session.ts` → Reader: `core/operator/areas.ts`,
  `GET /api/operator/areas`, `components/OperatorAreas.tsx` on /settings/operator. This is the
  "one operator screen, read-only, no key values, no create or revoke" the group note describes.

## 4. `docs/section-6-acceptance.md` — status flips to apply when the table is next edited

- WS-1 `workspace/tokens.ts`: missing → done (module + mint/revoke route wiring + tests).
- WS-2 "backups, duplicate-workspace, offboarding, runbooks, signin-history, retention/settings
  behind OPS-1": partial → done (all six read by `core/operator/areas`, served at
  `/api/operator/areas`, rendered by `OperatorAreas`).
- WS-2 "Runbook check against job registry": missing → done (`core/admin/job-registry.ts` +
  `runbookRegistryCheck()`, surfaced in the runbooks area; `checkRunbooks` green in tests).
- OPS-1 "`secrets/*`, `support/session`, `privacy/incidents`, `operator/grants` read": partial →
  done (read-only areas + grants route), including "no break-glass panel" → panel exists
  (`OperatorAreas`, `POST /api/operator/grants`).
- OPS-1 "Console rendered": still partial — `OperatorAreas` has no DOM test of its own yet
  (covered only by `s6r-render-sweep.test.tsx` at the page level).

## 5. Migrations

None needed. Grants are stored as rows in the existing `operator_actions` table (append-only log,
which is what BGL-002 rule 4 wants); the areas read existing workspace settings keys. Migrations
691–695 left untouched.
