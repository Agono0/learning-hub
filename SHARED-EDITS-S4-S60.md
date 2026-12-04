# S4-S60 shared edits: numbers and labels inside Arabic sentences

Slice S4-S60 keeps a number together with its percent sign, sign or ratio, and keeps a label
together with its colon, in Arabic pages. Base: `origin/feat/section-4-design` at
`15454b1a8b0001ece9d520030cc24ec6f4349ff3`.

## What the integrator must apply

This slice does **not** touch the lane registry, the lane loaders, the baselines or the
wiring-backlog. It adds one lane pair, `s60-metrics.ts` / `s60-metrics.ar.ts`. Until the lines below
are applied the pair is dead code, and the ZPD radar labels fall through to their key names
(`s60.radar.adl` and so on). Apply them, then run the generator:

`node scripts/gen-lane-catalogs.mjs`

Until then `packages/core/tests/i18n-lane-registry.test.ts` ("the generated registry is current")
fails on the unregistered pair, as it does for every slice that adds a lane.

The generator writes exactly these lines (they were produced by running it on the base above plus
the two new files, then reverted out of this patch). Hunk context shows the neighbours at the time:

```diff
@@ -228,2 +228,3 @@ import { ar as ar_s40_diagnostics_copy } from './s40-diagnostics-copy.ar'
 import { ar as ar_s54_hud_keys } from './s54-hud-keys.ar'
+import { ar as ar_s60_metrics } from './s60-metrics.ar'
 import { ar as ar_t1_study_sync } from './t1-study-sync.ar'
@@ -460,2 +461,3 @@ export const LANE_AR_MAPS: readonly Record<string, string>[] = [
   ar_s54_hud_keys,
+  ar_s60_metrics,
   ar_t1_study_sync,
@@ -229,2 +229,3 @@ import { en as en_s40_diagnostics_copy } from './s40-diagnostics-copy'
 import { en as en_s54_hud_keys } from './s54-hud-keys'
+import { en as en_s60_metrics } from './s60-metrics'
 import { en as en_t1_study_sync } from './t1-study-sync'
@@ -461,2 +462,3 @@ export const LANE_EN_MAPS: readonly Record<string, string>[] = [
   en_s54_hud_keys,
+  en_s60_metrics,
   en_t1_study_sync,
@@ -230,2 +230,3 @@ import { en as en_s40_diagnostics_copy } from './s40-diagnostics-copy'
 import { en as en_s54_hud_keys } from './s54-hud-keys'
+import { en as en_s60_metrics } from './s60-metrics'
 import { en as en_t1_study_sync } from './t1-study-sync'
@@ -460,2 +461,3 @@ import { ar as ar_s40_diagnostics_copy } from './s40-diagnostics-copy.ar'
 import { ar as ar_s54_hud_keys } from './s54-hud-keys.ar'
+import { ar as ar_s60_metrics } from './s60-metrics.ar'
 import { ar as ar_t1_study_sync } from './t1-study-sync.ar'
@@ -701,2 +703,3 @@ export const LANE_FILES: Record<
   's54-hud-keys': { en: en_s54_hud_keys, ar: ar_s54_hud_keys },
+  's60-metrics': { en: en_s60_metrics, ar: ar_s60_metrics },
   't1-study-sync': { en: en_t1_study_sync, ar: ar_t1_study_sync },
```

## Keys added (`s60-metrics`, 5 keys, both locales)

`s60.unit.percent`, `s60.radar.adl`, `s60.radar.pdl`, `s60.radar.overload`, `s60.radar.zpdActive`.

## Left for the integrator to decide

`s4n.dyn.adlL`, `s4n.dyn.pdlL`, `s4n.dyn.overload` and `s4n.dyn.zpdActive` (lane `s4-ar-studios`)
are no longer read by the studio. They were left in place because that lane is not this slice's.
