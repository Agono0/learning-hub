# S4-S56 shared edits: remove the fake credential system

Slice S4-S56 removes personal API tokens: a token could be minted and authenticated nothing
(`authenticateKey` reads `api_keys` only). Base: `origin/feat/section-4-design` at
`f131bc8b5014e08ff9ba8390114caca0ed47cf09`.

## What the integrator must apply

This slice does not touch the lane registry, the lane loaders, the baselines or the wiring-backlog.
It adds one lane pair, `s56-tokens-removal.ts` / `s56-tokens-removal.ar.ts` (two keys,
`s56.dev.keys.note` and `s56.dev.keys.link`, shown on /settings/developer). Until the lines below
are applied the pair is dead code and that line shows its key names. Apply them with
`node scripts/gen-lane-catalogs.mjs`; it writes exactly these lines (produced on the base above):

```diff
--- a/packages/core/src/i18n/catalogs/lanes/ar-lanes.ts
+++ b/packages/core/src/i18n/catalogs/lanes/ar-lanes.ts
@@ -228,2 +228,3 @@ import { ar as ar_s40_diagnostics_copy } from './s40-diagnostics-copy.ar'
 import { ar as ar_s54_hud_keys } from './s54-hud-keys.ar'
+import { ar as ar_s56_tokens_removal } from './s56-tokens-removal.ar'
 import { ar as ar_s57_hud_keys } from './s57-hud-keys.ar'
@@ -463,2 +464,3 @@ export const LANE_AR_MAPS: readonly Record<string, string>[] = [
   ar_s54_hud_keys,
+  ar_s56_tokens_removal,
   ar_s57_hud_keys,
--- a/packages/core/src/i18n/catalogs/lanes/en-lanes.ts
+++ b/packages/core/src/i18n/catalogs/lanes/en-lanes.ts
@@ -229,2 +229,3 @@ import { en as en_s40_diagnostics_copy } from './s40-diagnostics-copy'
 import { en as en_s54_hud_keys } from './s54-hud-keys'
+import { en as en_s56_tokens_removal } from './s56-tokens-removal'
 import { en as en_s57_hud_keys } from './s57-hud-keys'
@@ -464,2 +465,3 @@ export const LANE_EN_MAPS: readonly Record<string, string>[] = [
   en_s54_hud_keys,
+  en_s56_tokens_removal,
   en_s57_hud_keys,
--- a/packages/core/src/i18n/catalogs/lanes/files.ts
+++ b/packages/core/src/i18n/catalogs/lanes/files.ts
@@ -230,2 +230,3 @@ import { en as en_s40_diagnostics_copy } from './s40-diagnostics-copy'
 import { en as en_s54_hud_keys } from './s54-hud-keys'
+import { en as en_s56_tokens_removal } from './s56-tokens-removal'
 import { en as en_s57_hud_keys } from './s57-hud-keys'
@@ -463,2 +464,3 @@ import { ar as ar_s40_diagnostics_copy } from './s40-diagnostics-copy.ar'
 import { ar as ar_s54_hud_keys } from './s54-hud-keys.ar'
+import { ar as ar_s56_tokens_removal } from './s56-tokens-removal.ar'
 import { ar as ar_s57_hud_keys } from './s57-hud-keys.ar'
@@ -707,2 +709,3 @@ export const LANE_FILES: Record<
   's54-hud-keys': { en: en_s54_hud_keys, ar: ar_s54_hud_keys },
+  's56-tokens-removal': { en: en_s56_tokens_removal, ar: ar_s56_tokens_removal },
   's57-hud-keys': { en: en_s57_hud_keys, ar: ar_s57_hud_keys },
```

Until then "the generated registry is current" in `packages/core/tests/i18n-lane-registry.test.ts`
fails on the unregistered pair, as for every slice that adds a lane.

### Baselines and backlog (not touched here)

- `apps/web/tests/design-laws-rose-baseline.json`: delete the `src/components/DeveloperTokensStudio.tsx` line.
- `scripts/copy-literal-baseline.json`: delete the two `packages/db/tests/api-tokens.test.ts:*` lines (that test file is deleted).
- `docs/wiring-backlog.md` line 203: the `core/workspace/tokens.ts` row describes a module whose only consumer is gone.
- `scripts/ux-shots.mjs` line 176 still matches `/api/workspace/tokens` for a screenshot stub; harmless, remove it with the next pass.

## Migration number

642, `drop-api-tokens`. `docs/migrations/reserved.md` has no written allocation for it: 640 and 641 are
section 4 (S11, S24) and nothing on origin/main is above 632, so 642 was taken next in the section 4
run, and a row was added in the same commit. Confirm or renumber. Migration 097 is deleted from the
tree; databases that already ran it keep its row in `schema_migrations`, which is fine, and 642 drops the table.

## Still references (left on purpose)

- `packages/core/src/permissions/tokens.ts` and its tests: pure rules with no consumer. Deleted in #2148 with `packages/core/tests/permissions-tokens.test.ts`.
- Lane catalog keys `tokens.*` in `l5-security-vault(.ar).ts`: orphan strings. Removing them touches lane catalogs another slice owns.
- Former product spec pages described tokens; their paths are recorded in `docs/spec-inventory.md`. `09-tokens-and-webhooks.md` now carries a removal note and `01-roles-sharing-privacy.md` records the deletion at PRM-009; the 09-collab-sync-ai entries already read as unbuilt (`[~]` / `[ ]`) and needed no change.
- `shell.nav.settings-developer` was re-worded in `l3-designer-settings(.ar).ts` ("API tokens" to "Developer" / Arabic equivalent), because the nav reads that key, not the label in nav.ts.
