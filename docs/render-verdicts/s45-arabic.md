# S45 Arabic (ar, RTL) and dark render verdicts

Method: each route bundled with esbuild in the AppShell content box (max-w-6xl), `lang=ar dir=rtl`, ar catalog registered, real Tailwind build, playwright on system Chrome, light and dark at 1280 and 360 (76 shots). `fetch` is stubbed to 404, so only the empty or error state of API-driven pages was rendered. No populated state was rendered for any route below.
"Latin lines" = visible text lines that are Latin script in Arabic mode.

| Route                                          | Rendered       | Overflow                | Latin lines left                                    | Verdict                                                                                                          |
| ---------------------------------------------- | -------------- | ----------------------- | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| /equilibrium                                   | empty          | none                    | 12, all from ReflectiveEquilibriumStudio            | page chrome keyed; studio component still English                                                                |
| /flexibility                                   | empty          | none                    | 12, CognitiveFlexibilityStudio                      | same                                                                                                             |
| /epistemic                                     | empty          | none                    | 12, EpistemicNetworkStudio                          | same                                                                                                             |
| /deliberate                                    | empty          | none                    | 12, DeliberatePracticeStudio                        | same; literal arrow in text at DeliberatePracticeStudio:568                                                      |
| /contrasting                                   | empty          | none                    | 12, ContrastingCasesStudio                          | same                                                                                                             |
| /dual-coding                                   | empty          | none                    | 12, DualCodingStudio                                | same; literal arrow DualCodingCanvasStudio:657                                                                   |
| /generation                                    | empty          | none                    | 12                                                  | same                                                                                                             |
| /difficulty                                    | error state    | none                    | 0 on page strings (all keyed, incl. evidence block) | fixed                                                                                                            |
| /audio-commute                                 | empty          | none                    | 6 (AudioDigestCard, voice studio, completion card)  | page and grade/binaural labels keyed; inner panels English; "Complete!" bidi punctuation lands wrong until keyed |
| /tasks/tags/detail                             | not-found only | none                    | 0                                                   | fixed (keyed)                                                                                                    |
| /tasks/projects/detail                         | not-found only | none                    | 0                                                   | fixed (keyed); populated detail not rendered                                                                     |
| /capture/share                                 | empty          | none                    | 0                                                   | clean                                                                                                            |
| /cards                                         | empty          | none                    | 0                                                   | clean                                                                                                            |
| /weekly                                        | error state    | was 363 at 360, now 360 | 4 (API error text, "+3d", "+6d" axis labels)        | overflow fixed (card-aura offset var, `--aura-hang`)                                                             |
| /workload                                      | empty          | none                    | 12, WorkloadStudio                                  | studio English                                                                                                   |
| /zpd                                           | empty          | none                    | 12, DynamicAssessmentStudio (whole page)            | English                                                                                                          |
| /inbox/automation, /inbox/rules, /inbox/digest | empty          | none                    | 0                                                   | clean                                                                                                            |

## RTL layout

Scan of the 19 pages and their studios found no physical left/right classes. Chevron and arrow icons already carry `rtl:-scale-x-100`. Only defect found: /weekly 360 sideways overflow from card-aura offsets, fixed in `app/globals.css`.

## Not done

The studio components listed as English above are not keyed. They are the main remaining work. Populated states, fixtures, and the arrows and bidi punctuation in English strings are open.
