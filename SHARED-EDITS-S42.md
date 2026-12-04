# SHARED-EDITS (S4-S42)

Lane pair added: `packages/core/src/i18n/catalogs/lanes/s4-page-titles.ts` / `.ar.ts` (6 keys each,
`s4.page.{categorization,collaborative,complex-problem-solving}.{title,subtitle}`). Not registered
(registry files are not mine). Without these lines the three pages show the raw key.

`packages/core/src/i18n/catalogs/lanes/en-lanes.ts`

- after the `s4-studio-labels` import: `import { en as en_s4_page_titles } from './s4-page-titles'`
- in the array, after `en_s4_studio_labels,`: `en_s4_page_titles,`

`packages/core/src/i18n/catalogs/lanes/ar-lanes.ts`

- after the `s4-studio-labels` import: `import { ar as ar_s4_page_titles } from './s4-page-titles.ar'`
- in the array, after `ar_s4_studio_labels,`: `ar_s4_page_titles,`

`packages/core/src/i18n/catalogs/lanes/files.ts`

- `import { en as en_s4_page_titles } from './s4-page-titles'` (with the other en imports)
- `import { ar as ar_s4_page_titles } from './s4-page-titles.ar'` (with the other ar imports)
- in the map, after the `'s4-studio-labels'` line:
  `'s4-page-titles': { en: en_s4_page_titles, ar: ar_s4_page_titles },`

docs/render-shots.json rows (route, harness `render-preview/s4.html#/<route>`, built with
`node render-preview/build-s4.mjs`, shot with `node render-preview/shoot-s4.mjs --routes <r> [--lang ar]`;
element shots with `shoot-el.mjs`): dual-coding, generation, contrasting, deliberate, audio-commute,
categorization, collaborative, complex-problem-solving; each 360 and 1280, light and dark.
