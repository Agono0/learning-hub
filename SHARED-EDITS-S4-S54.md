# S4-S54 shared edits: the section-4 HUD key lane

Slice S4-S54 keyed the user-facing chrome of the first twelve HUDs of the sorted
`apps/web/src/**/*HUD.tsx` sweep into one new lane pair. Base: `origin/feat/section-4-design`
at `c773c897bd9ed85daf8d6a48df9ab625a3e467c6`.

## What the integrator must apply

This slice does **not** touch the lane registry, the lane loaders, the baselines or the
wiring-backlog, because three other slices in this section add lanes at the same time. Apply the
lines below, then run the generator.

`node scripts/gen-lane-catalogs.mjs`

### `packages/core/src/i18n/catalogs/lanes/en-lanes.ts`

```
 import { en as en_s4_system_leftovers } from './s4-system-leftovers'
+import { en as en_s54_hud_keys } from './s54-hud-keys'
 import { en as en_t1_study_sync } from './t1-study-sync'
```

```
   en_s4_system_leftovers,
+  en_s54_hud_keys,
   en_t1_study_sync,
```

### `packages/core/src/i18n/catalogs/lanes/ar-lanes.ts`

```
 import { ar as ar_s4_system_leftovers } from './s4-system-leftovers.ar'
+import { ar as ar_s54_hud_keys } from './s54-hud-keys.ar'
 import { ar as ar_t1_study_sync } from './t1-study-sync.ar'
```

```
   ar_s4_system_leftovers,
+  ar_s54_hud_keys,
   ar_t1_study_sync,
```

### `packages/core/src/i18n/catalogs/lanes/files.ts`

```
 import { en as en_s4_system_leftovers } from './s4-system-leftovers'
+import { en as en_s54_hud_keys } from './s54-hud-keys'
 import { en as en_t1_study_sync } from './t1-study-sync'
```

```
 import { ar as ar_s4_system_leftovers } from './s4-system-leftovers.ar'
+import { ar as ar_s54_hud_keys } from './s54-hud-keys.ar'
 import { ar as ar_t1_study_sync } from './t1-study-sync.ar'
```

```
   's4-system-leftovers': { en: en_s4_system_leftovers, ar: ar_s4_system_leftovers },
+  's54-hud-keys': { en: en_s54_hud_keys, ar: ar_s54_hud_keys },
   't1-study-sync': { en: en_t1_study_sync, ar: ar_t1_study_sync },
```

The three files are generated, so the generator writes exactly those seven lines and nothing else
(225 lanes after the change). Until they are applied the lane pair is dead code: the English half
is not merged into `LANE_EN` and the Arabic half is not merged into `LANE_AR`, so every key falls
through to its own name.

## What this slice adds

| file                                                       | what was keyed                    |
| ---------------------------------------------------------- | --------------------------------- |
| `packages/core/src/i18n/catalogs/lanes/s54-hud-keys.ts`    | `en` map, 262 keys, prefix `s54.` |
| `packages/core/src/i18n/catalogs/lanes/s54-hud-keys.ar.ts` | `ar` map, the same 262 keys, MSA  |

The twelve components, each now `const { t } = useAppTranslator()` and `t('s54.…')`:

1. `apps/web/src/ui/AdaptiveExamHUD.tsx`
2. `apps/web/src/ui/AnalogicalTransferHUD.tsx`
3. `apps/web/src/ui/AnchoredInstructionHUD.tsx`
4. `apps/web/src/ui/ArgumentationHUD.tsx`
5. `apps/web/src/ui/CardiacCoherenceHUD.tsx`
6. `apps/web/src/ui/CognitiveApprenticeshipHUD.tsx`
7. `apps/web/src/ui/CognitiveFlexibilityHUD.tsx`
8. `apps/web/src/ui/CognitiveLoadFlowHUD.tsx`
9. `apps/web/src/ui/CollaborativeScriptsHUD.tsx`
10. `apps/web/src/ui/ComplexProblemSolvingHUD.tsx`
11. `apps/web/src/ui/ConceptInspectorHUD.tsx`
12. `apps/web/src/ui/ConceptSchemaHUD.tsx`

Keyed: panel titles, section and metric labels, metric sub-captions, button text, chip and badge
text, helper sentences, empty-state sentences, and the status words the panels print from an enum
(`optimal` / `dependency_violated` on the anchored HUD, `none` / `worked_example` on the load-flow
intervention badge, the three maturity tiers on the cardiac HUD).

Left as data, on purpose: seeded scenario and suite titles, base and target domain names, concept
and schema titles, prerequisite titles, sub-goal ids and their feedback messages, pathology titles
and evidence, engine feedback sentences, author citations (`Gentner (1983)`,
`Osborne et al. 2004`, `Berkowitz & Gibbs (1983)`, `Novak (1984)`, `Dörner 1996`), formulas
(`H(P) = … / 1.00`, `z(P)=… | z(R)=…`), the `θ` / `b` symbols, and acronyms that are names of the
metric rather than words (`BKT`, `FSRS`, `RMSSD`, `TAP`, `CER`, `ERS`, `SEM`, `PDI`).

Two band-description tables keep English strings that no panel renders: `MATURITY_CONFIG` in
`AnchoredInstructionHUD`, `bandMeta` in `ArgumentationHUD`, and `flowZoneMeta` in
`CognitiveLoadFlowHUD` carry a `description` that the component computes but never prints. They are
unchanged, so nothing English is left on a screen; they are not keys because there is no surface
to print them on.

## Render harness (new files, no shared edits)

`apps/web/render-preview/s54-hud-entry.tsx`, `s54-hud.html` and `shoot-s54-hud.mjs` photograph one
HUD per id, width, theme and language:

```
cd apps/web
node render-preview/build.mjs s54-hud
node render-preview/shoot-s54-hud.mjs --out /tmp/s54-shots --langs en,ar
```

96 shots were taken: 12 HUDs × 360 and 1280 × light and dark × en and ar. No raw `s54.` key
appears in any shot, no shot scrolls sideways, and the Arabic shots carry no English chrome beyond
the data and citations listed above.

## Verification

- `npx vitest run` on `adaptive-exam-studio-integration`, `analogy-studio-integration`,
  `anchored-studio-integration`, `cer-studio-integration`, `cardiac-coherence-hud`,
  `apprenticeship-studio-integration`, `flexibility-studio-integration`,
  `cognitive-load-studio-integration`, `constellation-mindmap-workbench-integration`,
  `schema-distillation-studio-integration`, `progress-aria`: 11 files, 66 tests, all pass.
- `npx tsx scripts/check-i18n-parity.mjs`: parity ok, 18260 keys in en and ar.
- `npx tsx scripts/check-i18n-keys-used.mjs`: 0 keys used but undefined beyond the baseline.
- `npx prettier --check` on every touched file: clean.
- Full `tsc` was not run: it does not fit the 1-2 GB box this slice ran on.
