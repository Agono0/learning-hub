# S45 Arabic (ar, RTL) and dark render verdicts

Method: each route bundled with esbuild in the AppShell content box (max-w-6xl), `lang=ar dir=rtl`, ar catalog registered, real Tailwind build, playwright on system Chrome, light and dark at 1280 and 360 (76 shots). `fetch` is stubbed to 404, so only the empty or error state of API-driven pages was rendered. No populated state was rendered for any route below.
"Latin lines" = visible text lines that are Latin script in Arabic mode.

| Route | Rendered | Overflow | Verdict |
|---|---|---|---|
| /equilibrium, /flexibility, /epistemic, /deliberate, /contrasting, /dual-coding, /generation | empty (seeded default scenario) | none, 4 shots each | Studio chrome keyed (headings, tabs, buttons, panel titles, helper text, placeholders). Still English: seeded scenario content (domain cases, quotes, citations, case data) and telemetry/metric labels built in JS object literals (e.g. "Coherence (H)", hat and lens names, tier names). |
| /difficulty | error state | none | Fully Arabic (page and DifficultyAuditStudio). |
| /audio-commute | empty | none | Page, grades and binaural labels Arabic. Inner panels English: Hands-Free Voice Studio, digest card, completion card (its "!" lands at the wrong end until keyed). |
| /tasks/tags/detail, /tasks/projects/detail | not-found only | none | Arabic. Populated detail not rendered. |
| /capture/share, /cards, /inbox/automation, /inbox/rules, /inbox/digest | empty | none | Arabic-clean (capture/share 1 stray Latin line, brand or code text). |
| /weekly | error state | was 363 at 360, now 360 | Fixed. Still Latin: API error text, "+3d" and "+6d" axis ticks. |
| /workload | error state | none | Studio chrome keyed. Latin left: 30-day forecast tile labels, range chips (14d..90d), weekday abbreviations (Sun..Sat), "Smooth Review Spikes", cards/day. |
| /zpd | empty (seeded) | none | Studio chrome keyed. Latin left: seeded domain frameworks and questions, ADL/PDL/ZPD telemetry labels. |

Latin-line counts after this patch (1280 light): equilibrium 50, flexibility 58, epistemic 62, deliberate 42, contrasting 67, dual-coding 33, generation 64, workload 20, zpd 44, audio-commute 6, weekly 4, all others 0 to 1. Most of what remains is seeded content.

## RTL layout
Scan of the 19 pages and their studios found no physical left/right classes. Chevron and arrow icons already carry `rtl:-scale-x-100`. Only defect found: /weekly 360 sideways overflow from card-aura offsets, fixed in `app/globals.css`.

## Not done
- JS-literal labels in the studios (metric names, tier names, hat/lens names, range chips, weekday abbreviations) are not keyed.
- Seeded scenario content is data, not chrome. Left English on purpose unless the user wants translated content.
- Populated states (fixtures) not rendered for any route. Literal "→" arrows in DeliberatePracticeStudio, DualCodingCanvasStudio and DesirableDifficultyStudio are now inside keyed strings with a left-pointing arrow in Arabic text where I translated them, but not shot in a state that shows them.
