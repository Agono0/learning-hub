# Shared registry edits for slice S45 (Arabic leftovers)

Two new lane pairs, `s4-ar-leftovers` and `s4-ar-studios` (same registry rows for each, alphabetical after `rfg-retrieval-page`; the studios lane sorts right after `s4-ar-leftovers`). Files: `packages/core/src/i18n/catalogs/lanes/s4-ar-leftovers.ts` and `.ar.ts` each. Registry files were not edited. Running `node scripts/gen-lane-catalogs.mjs` adds exactly these lines (alphabetical, between `rfg-retrieval-page` and `s4-studio-labels`):

- `en-lanes.ts`: `import { en as en_s4_ar_leftovers } from './s4-ar-leftovers'` and the entry `en_s4_ar_leftovers,` in `LANE_EN_MAPS`
- `ar-lanes.ts`: `import { ar as ar_s4_ar_leftovers } from './s4-ar-leftovers.ar'` and the entry `ar_s4_ar_leftovers,` in `LANE_AR_MAPS`
- `files.ts`: both imports above (en import in the en block, ar import in the ar block)

Easiest: apply the patch, then run `node scripts/gen-lane-catalogs.mjs`.
`docs/render-shots.json` not touched.
