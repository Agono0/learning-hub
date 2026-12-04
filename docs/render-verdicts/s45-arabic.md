# S45 Arabic (ar, RTL) and dark render verdicts

Method: each route bundled with esbuild in the AppShell content box (max-w-6xl), `lang=ar dir=rtl`, ar catalog registered, real Tailwind build, playwright on system Chrome, light and dark at 1280 and 360 (76 shots). `fetch` is stubbed to 404, so only the empty or error state of API-driven pages was rendered. No populated state was rendered for any route below.
"Latin lines" = visible text lines that are Latin script in Arabic mode.

| Route                                                                                        | Rendered                                                    | Overflow                | Verdict                                                                                                                                                                                                                                                                                                                                  |
| -------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| /equilibrium, /flexibility, /epistemic, /deliberate, /contrasting, /generation, /dual-coding | seeded default scenario                                     | none, 4 shots each      | Studio and HUD chrome keyed (headings, tabs, buttons, metric tiles, tier names, helper text, placeholders, ternary labels). Still English: seeded scenario content (cases, quotes, citations, utterances, questions) and some JS-literal labels: ENA code names, hat and lens names, DualCoding principle names (its own dir=auto lane). |
| /difficulty                                                                                  | error state                                                 | none                    | Fully Arabic.                                                                                                                                                                                                                                                                                                                            |
| /audio-commute                                                                               | empty                                                       | none                    | Fully Arabic: page, grades, binaural, digest card, voice studio, completion card. Spoken command words (Easy, Good, Hard, Repeat, Flip, Skip) stay English on purpose, the recognizer takes English.                                                                                                                                     |
| /tasks/tags/detail, /tasks/projects/detail                                                   | not-found AND populated (fixture, id=1)                     | none                    | Arabic. Only user data stays Latin (names, notes, task titles).                                                                                                                                                                                                                                                                          |
| /capture/share, /cards, /inbox/automation, /inbox/rules, /inbox/digest                       | empty                                                       | none                    | Arabic-clean (capture/share 1 and cards 2 stray Latin lines).                                                                                                                                                                                                                                                                            |
| /weekly                                                                                      | error state AND populated (fixture)                         | was 363 at 360, now 360 | Arabic. Remaining Latin: fixture card labels and suggestions (data), the "── user ──" envelope divider, and the POSTs /api/ai/transport developer line.                                                                                                                                                                                  |
| /workload                                                                                    | error state AND populated (fixture, 30-day forecast, decks) | none                    | Arabic. Only deck names and counts (data) stay Latin.                                                                                                                                                                                                                                                                                    |
| /zpd                                                                                         | seeded default (phase 1)                                    | none                    | Studio and HUD chrome keyed. Seeded domain content and question text stay English. Mediation, post-test and transfer phases not driven.                                                                                                                                                                                                  |

Latin-line counts, 1280 light: equilibrium 39, flexibility 43, epistemic 51, deliberate 28, contrasting 50, dual-coding 33, generation 36, zpd 23, weekly 13, others 0 to 4. Most of what remains is seeded scenario content.

## RTL layout

Scan of the 19 pages and their studios found no physical left/right classes. Chevron and arrow icons already carry `rtl:-scale-x-100`. Only defect found: /weekly 360 sideways overflow from card-aura offsets, fixed in `app/globals.css`.

## Not done

- Seeded scenario content in the studios is data, left English on purpose.
- Remaining JS-literal labels: ENA code names, hat and lens names, DualCoding principle names and status words.
- /zpd phases 2 and 3, and the studios' interactive states (results after submitting an answer), were not driven.
- Arabic is machine-quality MSA by me, not reviewed by a native speaker.

## Batch 4: phase flows and post-interaction states (flows-s45.mjs)

Harness: `apps/web/render-preview/flows-s45.mjs` drives the built bundle with fixtures and shoots states, 0 console errors in every run.

Rendered (1280 and 360, light and dark, Arabic): /zpd through pre-test, mediated hint, mediated, post-test, radar, transfer and FSRS deck (28 shots, read).
Rendered at 1280 light only, read through the latin-run report and not every shot eyeballed: first interaction state of /equilibrium /flexibility /epistemic /deliberate /contrasting /generation (tabs 1-4, buttons clicked blindly; tab names are guesses so some tabs may show the same view).

Keyed this batch (lane s4-ar-studios, prefixes s4n and s4q): ZPD hint/cascade/load/radar/autonomy/transfer-badge/deck messages and a11y announcements (localized at the component, pure helpers untouched), all HUD tier/hat/lens/quadrant/maturity labels, studio count badges, stability multiplier, export button, credence, PDI, deck headings, S/D lines.

Still English by design (seeded or engine data): scenario titles and options, deck card titles with "(NEAR TRANSFER)" suffixes, FSRS card-type ids, hashtags, equilibrium synthesis text ("REFORMULATE THEORY", "Coherence Gain") and "Key Multi-Perspective Insights" which come from core engine output.

Known cosmetic: SVG radar labels "ADL: n٪" place the colon on the wrong side under RTL. Not fixed.
Not re-shot after this batch: inbox routes (untouched), a /zpd defect-check at 1280 dark only partial. tsc was not run (OOM in this sandbox); esbuild bundle and vitest only.
