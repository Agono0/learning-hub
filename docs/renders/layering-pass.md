# Three real screens after the CSS layering fix

The layering fix put every Tailwind utility back in front of the unlayered rules in
`app/globals.css`. A six-row grid proves the mechanism; these three screens prove it on real
components. Built from `origin/main` c751c0ae3, shot by `apps/web/render-preview/shoot-layering.cjs`.

```bash
cd apps/web
node render-preview/build-css.mjs
npx esbuild render-preview/layering-entry.tsx --bundle --outfile=render-preview/layering-bundle.js \
  --tsconfig=render-preview/tsconfig.json --jsx=automatic --format=iife \
  --define:process.env.NODE_ENV='"development"' \
  --banner:js='var process={env:{NODE_ENV:"development"},platform:"browser",version:"",cwd:function(){return "/"}};var global=globalThis;' \
  --alias:next/link=./render-preview/stub-link.tsx --alias:@/lib/transport=./render-preview/stub-transport.ts \
  --external:node:* --external:fs --external:path --external:url --external:better-sqlite3 --loader:.svg=dataurl
BROWSER_RENDER_CHROME=/usr/bin/google-chrome node render-preview/shoot-layering.cjs --out /downloads
```

Output: `/downloads/layering/<screen>-<width>-<theme>.png` and `/tmp/layering-results.json`.

## What was measured

| Screen         | Component                                       | Result                                                                                                                                                                                                                                                                                |
| -------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Toolbar        | `SearchResultsToolbar`                          | Utilities apply. The select and the action were unstyled browser defaults (border 0, radius 0, padding 0, transparent). Fixed in #1954: `input w-auto` and `btn`.                                                                                                                     |
| Dialog         | `UnsavedNoteDialog` over a sticky `z-30` header | Layer is `fixed inset-0 z-50`; `elementFromPoint` at the header centre lands inside the dialog overlay in all four variants, so it stacks above the header. Overlay is black at 0.55 alpha. The overlay element itself reports `z-index: auto`, because the z-50 sits on its wrapper. |
| Settings panel | `HistoryRetentionView`                          | Panel radius 18px, padding 16px, chips `min-h-11`, selected chip filled, bordered input, headings resolve.                                                                                                                                                                            |

Zero horizontal overflow at 360 and 1280, light and dark, on all three. No page errors.

## Rules for the next person to measure

1. **The palette goes on `<html>` for both themes.** `layout.tsx` sets `class="dark" data-theme="atelier"`
   (`DEFAULT_PALETTE=atelier`). Delete `data-theme` for light and the page renders the calm palette
   (indigo accent, cool grey), not the app's terracotta. Set `data-theme="atelier"` in both variants and
   toggle only the `dark` class.
2. **Print the commit with every measurement.** A harness measures the working tree. A tree behind
   `main` produced two false alarms in one night (a rose accent that was not there). Build from a fresh
   `origin/main` and write its short sha next to the numbers.
3. **Read computed colour from the page, not the class string.** This Chrome returns `oklab()` or
   `oklch()`; resolve through a canvas and composite element opacity before comparing to a hex.
4. **Stacking is read with `elementFromPoint`, not with `z-index`.** A wrapper can own the z-index and
   leave `auto` on the element you read.
5. **The page surface is on `<body>`** (`bg-neutral-50 dark:bg-(--hub-bg)`), not a wrapper div. A harness
   that paints a div hides the light theme.
