# SHARED-EDITS — slice S4-S57 (Arabic/UI sweep, second half of the *HUD.tsx files)

This slice adds one lane pair and does not edit the lane registry, the lane loaders, the baselines or
the wiring backlog. The integrator runs `node scripts/gen-lane-catalogs.mjs` and gets exactly these
four lines.

New files (not generated):

- `packages/core/src/i18n/catalogs/lanes/s57-hud-keys.ts`
- `packages/core/src/i18n/catalogs/lanes/s57-hud-keys.ar.ts`

Generated lines the integrator's run adds:

`packages/core/src/i18n/catalogs/lanes/en-lanes.ts`

```
import { en as en_s57_hud_keys } from './s57-hud-keys'
```

```
  en_s57_hud_keys,
```

`packages/core/src/i18n/catalogs/lanes/ar-lanes.ts`

```
import { ar as ar_s57_hud_keys } from './s57-hud-keys.ar'
```

```
  ar_s57_hud_keys,
```

`packages/core/src/i18n/catalogs/lanes/files.ts`

```
import { en as en_s57_hud_keys } from './s57-hud-keys'
```

```
import { ar as ar_s57_hud_keys } from './s57-hud-keys.ar'
```

```
  's57-hud-keys': { en: en_s57_hud_keys, ar: ar_s57_hud_keys },
```

Each import goes in the sorted import block and each list entry in the sorted list, in both files, at
the position the generator sorts to (`s40-diagnostics-copy` then `s57-hud-keys` then `t1-study-sync`).

Key count: 522 keys, one English and one Arabic value each.
