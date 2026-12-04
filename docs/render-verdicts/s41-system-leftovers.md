# S41 system leftovers: /terms, /themes/harness, community/raid, Arabic system routes

Rendered with `apps/web/render-preview` (system entry, real Tailwind CSS, stubbed fetch, google-chrome via
playwright). New shooter options: `--lang ar`, `--palette <name>`, `--ws 1`, `--report 1`, `--reduced 1`,
`--widths`, `--themes`, `--click <selector>`, `--contrast 1`. `--contrast 1` hides the text, photographs the
page, takes the median background pixel under every text element and applies WCAG AA (4.5, large 3).

## /terms

- Cause: real defect, not a missing stub. `TermsGlossary` read the workspace id from localStorage and `load()`
  returned early when there was none, before it cleared `loading`, so the page stayed on the skeleton and
  "Loading the glossary…" for good. Before shot (old code, 360 light): text is only "Loading the glossary…".
- Fix: workspace id is `undefined` (not read yet) / `null` (none). `null` shows an EmptyState ("No workspace
  selected"), a failed read shows `LoadFailure` with retry. Test `tests/dom/terms-glossary-states.test.tsx`
  fails on the old component (first case) and passes now.
- Read: 360 and 1280, light and dark (empty state), 360 light with a workspace and a 503 (load failure),
  360 light Arabic (empty state, RTL, centred, no clipping). No sideways scroll.
- Not rendered: the populated glossary (terms list, filters, add form). The stub answers every /api call 404.
- Defect not fixed (shared `ui/LoadFailure`): its "Try again" button and the stub-404 sentence are English
  only, and a 404 reads "the link may be outdated".

## /themes/harness

Seven palettes in `theme-palettes.css` (calm, forest, ocean, sunset, blossom, midnight, atelier), 1280, light
and dark, after clicking "Run the checks" with a stubbed report (pass, warn, fail, skipped rows) so every
text style is on screen. 14 shots, 15 text elements each, 0 below AA in any palette. The palette changes only
the page background tint and the accents; the page's own text, the textarea and the emerald button do not
follow the palette (the button is `bg-emerald-700` in every palette). That is by design of the page, not a
contrast failure.

- Fixed: the panel repeated the page title ("Theme check before publishing" twice, h1 then h2). The h2 is
  removed; the section keeps the title as its accessible name.
- Not rendered: 360 width; Arabic harness; the run-in-progress state.
- Note: status words (pass, warn, fail) are plain monospace text, no colour. Readable, not colour-coded.

## community/raid

`/community/raid/[id]` renders only its not-found state under the stub ("That raid is not here. It may have
been closed."), 360 and 1280 light and dark, plus Arabic 360 light. 2 text elements, 0 below AA, no sideways
scroll. The populated raid was not rendered (the stub has no raid fixture). The manifest key
`community/raid/sample` in docs/render-shots.json does not match the route `/community/raid/[id]`; I did not
touch the manifest (main regenerates).

## Arabic (ar, RTL), ten system routes, 360 and 1280 light

Contrast 0 failures on all 20 shots; no sideways scroll at 360. All shots show the stub's 404 state.
Fully Arabic: /billing, /design, /diagnostics/data-integrity, /diagnostics/outbound, /file-quarantine,
/workspace-admin.
English left in Arabic mode (hard-coded in files I do not own, reported, not fixed):

- /analytics: `app/analytics/page.tsx` subtitle and "Couldn't load analytics", "Try again", "request failed: 404".
- /backup: `app/backup/page.tsx`: the whole page (title, subtitle, Cloud Sync card, Sync activity, Import).
- /diagnostics/platform-server: `app/diagnostics/platform-server/page.tsx` and its panel: title, subtitle,
  "Ask the rules" form, labels, "The probe could not be answered."
- /forms: `src/components/forms/FormsWorkspace.tsx`: title, labels (WORKSPACE, DATABASE, FORM), empty state.
  Bidi: in those English-in-Arabic blocks, terminal full stops and parentheses land on the wrong side
  (".and physio data", "(Pull + Merge + Push)" in an RTL box, "Could not load the merge log." with its stop at
  the left). They go away when the strings are translated; until then the English paragraphs need `dir="auto"`
  or `lang="en"` wrappers.
  Not read below the fold beyond the 360 full-page shots; populated data states were not rendered.

## Not done

- No reduced-motion pass (none of these routes animate under the stub; not checked beyond that).
- Typecheck, eslint and the full vitest suites were not run; only the two test files named above.
