# Render verdicts for PR #3154: the 32 routes the render gate lists

Head `85d54a60d2f19c85a6a151e5d211f23ce9accdd3`. Base for the route list:
`776040cb49f0d92b506c859fd15a82aab7846bab` (the merge base with `main`), which is the base
`scripts/check-render-manifest.mjs` computes in `pr-checks.yml` as `git merge-base <base.sha> HEAD`.
The body written before this run said 22 routes because it was quoting the earlier CI run's
`--base 5483dd74`; at the merge base with the current `main` the gate lists 32.

## How these were taken

No Next server and no `next dev` on this box (2 GB): Turbopack panics on `node:dgram` and
`next dev --webpack` dies at the heap limit, which is what `apps/web/render-preview/RUN.md` records.
So the shots come from the repository's own page sweep,
`apps/web/render-preview/sweep/sweep.cjs`: esbuild bundles each page's default export against the
harness stubs (`next/*`, `@/lib/transport`), the app's real Tailwind build (`panel-sweep.css`,
445,512 bytes) and Chromium from `/usr/bin/google-chrome`, and photographs the page at 360 and 1280,
light and dark, four variants per route.

```bash
cd apps/web
node render-preview/sweep/build-css-sweep.mjs
node render-preview/sweep/sweep.cjs --pages=app/<route>/page.tsx --shoot
```

Screenshots: `/downloads/sweep/<slug>-<width>-<theme>.png` (not committed; the sweep writes them
outside the repository). Probe rows: `/tmp/sweep-results.json`, one row per page per run.

Seven of the 32 are server pages that only wrap client components (`billing`, `bookmarks`,
`collections`, `exam-sim/profiles`, `settings/account`, `settings/billing`, `terms`). The sweep
reports those as `server-component` (untried) by default, so they were mounted through a temporary
copy of the sweep with those seven paths forced to the client path, which imports and renders the
route's own `page.tsx`. The temporary copy was not committed.

## What the harness cannot show

`@/lib/transport` is the sweep's stub, so every API call answers `{}`. What is photographed is each
page's empty, loading or error state: no populated state, no real data, and no interaction. A page
whose load path needs a payload throws on `{}`; per the sweep's own README that is the stub, not the
page, unless it also throws with a fixture. Four routes threw under the strict stub and still threw
under `--lenient`; they are recorded `failed` and nothing is claimed for them.

Verdict words follow `scripts/check-render-manifest.mjs`: `captured` = the sweep has a shot at the
recorded sha; `failed` = no render of the current page, which the gate counts as not seen.

## The 32

| route | verdict | shots | overflow | what it looked like |
| ----- | ------- | ----- | -------- | ------------------- |
| `/arena-3d` | captured | 4 | 0 | Review Arena A colosseum run over your real due cards. Every strike is a grade; every grad (1763 chars) |
| `/audio-commute` | captured | 4 | 0 | Hands-Free Commute Audio Spaced repetition for walking and commuting. Each card's recall p (376 chars) |
| `/billing` | failed | 4 | 0 | Crashes: SubscriptionSection reads .key of undefined under the empty stub, and still crashes under the permissive stub. No render. Error: `pageerror: Uncaught TypeError: Cannot read properties of undefined (reading 'key')` |
| `/bookmarks` | captured | 4 | 0 | Bookmarks could not be loaded. Couldn't save that change. Try again. If it repeats, copy t (305 chars) |
| `/chunks` | captured | 4 | 0 | Chunks Read one long document as parts you can finish Saved to your account. Other devices (263 chars) |
| `/collections` | captured | 4 | 0 | Collections Hand-picked, ordered lists of notes. A list never changes a note. Collections (117 chars) |
| `/courses/course` | captured | 4 | 0 | No course selected All courses (30 chars) |
| `/courses/lesson` | captured | 4 | 0 | No lesson selected All courses (30 chars) |
| `/courses/new` | captured | 4 | 0 | New course Any AI can write it; Learning HUB turns it into a real course. JSON, YAML and M (504 chars) |
| `/courses/preview` | captured | 4 | 0 | Deliberate placeholder: "Open this page from a course to see its preview." No course id in the URL. |
| `/debate` | captured | 4 | 2 | Debate Arena & Protégé Judge opposing arguments, expose fallacies, build Toulmin argument (1661 chars) |
| `/exam-sim/profiles` | failed | 4 | 0 | Crashes: ExamProfilesStudio reads .length of undefined under the empty stub; still throws under the permissive stub. No clean render. Error: `pageerror: Uncaught TypeError: Cannot read properties of undefined (reading 'length')` |
| `/free-recall` | captured | 4 | 0 | Free Recall Study, close the page, write what you remember. Retrieval beats re-reading. Pa (170 chars) |
| `/graph` | captured | 4 | 0 | Renders only with the permissive stub: the strict empty-payload render throws in KnowledgeGraphEdges (.map of undefined). Error: `pageerror: Uncaught TypeError: Cannot read properties of undefined (reading 'map')` |
| `/leagues` | captured | 4 | 0 | Renders only with the permissive stub: the strict empty-payload render throws in OverviewTab (.length of undefined). Empty state, forms present, no overflow. Error: `pageerror: Uncaught TypeError: Cannot read properties of undefined (reading 'length')` |
| `/online` | captured | 4 | 2 | Online Hub Live study rooms, multiplayer boss raids, community deck & course library, and (530 chars) |
| `/palace` | captured | 4 | 0 | Memory Palace 3D Palace Studio Create palace No palaces yet Method of loci beats re-readin (175 chars) |
| `/resurface` | captured | 4 | 0 | Resurface One queue a day, from what you kept Changes not saved yet… Add an excerpt Add 0 (257 chars) |
| `/search` | failed | 4 | 0 | Crashes: a promise rejection reads .map of undefined under the empty stub; still throws under the permissive stub. Error: `pageerror: Uncaught (in promise) TypeError: Cannot read properties of undefined (reading '` |
| `/settings/about` | captured | 4 | 0 | Back to settings About and credits Every image and icon this app ships, and the software i (4260 chars) |
| `/settings/accessibility` | captured | 4 | 0 | Full control list renders; no row existed in the manifest before this run. |
| `/settings/account` | captured | 4 | 0 | Account HANDLE 3 to 32 letters, digits or underscore. Unique in this workspace. Save handl (187 chars) |
| `/settings/billing` | captured | 4 | 0 | Billing settings The currency and the timezone every invoice and usage window is counted i (1055 chars) |
| `/study-session` | failed | 4 | 0 | Crashes: SavedSelections reads .length of undefined under the empty stub; still throws under the permissive stub. Error: `pageerror: Uncaught TypeError: Cannot read properties of undefined (reading 'length')` |
| `/tasks/finish-day` | captured | 4 | 0 | Finish the day Close out today, archive what is done, and set up tomorrow Close 2026-12-05 (278 chars) |
| `/tasks` | captured | 4 | 10 | Tasks Today and Inbox — one calm list Group the list No grouping By project By tag By prio (464 chars) |
| `/tasks/projects/detail` | captured | 4 | 0 | Not-found state: "Project not found - it may have been deleted. Back to projects" (no id in the URL). |
| `/tasks/projects` | captured | 4 | 0 | Projects Group tasks, park ideas in the backlog, archive when done NEW PROJECT TITLE COLOR (237 chars) |
| `/tasks/tags/detail` | captured | 4 | 0 | Not-found state, same shape (no id in the URL). |
| `/tasks/tags` | captured | 4 | 0 | Tags Color-code and filter tasks — a task’s time counts toward every tag it carries NEW TA (245 chars) |
| `/terms` | captured | 4 | 0 | No workspace selected Open a workspace first, then come back to its glossary. (78 chars) |
| `/workload` | captured | 4 | 0 | Workload Balancer & Review Forecaster Forecast 14 to 90-day review loads, smooth spike vol (1854 chars) |

## Totals

- 32 routes listed by the gate at this head and base.
- 28 `captured`: a shot exists at the recorded sha (2 of them, `/graph` and `/leagues`, only under
  the permissive stub, and their strict render's throw is on the record here).
- 4 `failed`: `/billing`, `/exam-sim/profiles`, `/search`, `/study-session` - no render of the
  current page. Each throws on `{}` from the stub, in the component named above.
- 0 unrun.
- Sideways scroll: 0 px on every shot of every route above.

## Read by eye

`/courses/preview` (placeholder copy), `/tasks/projects/detail` (not-found copy),
`/settings/accessibility` (full control list, light), `/leagues` (empty state and the create, join
and export forms), `/online` (study-room tabs, create and join panels), `/workload` (30 and 90-day
forecast, no overflow). The rest were checked through the probe (node count, text length, overflow,
raw catalog keys, computed background and colour), not read pixel by pixel; no verdict above claims
more than a shot at the recorded sha.

## Not done

- No populated or interaction state for any route; the stub answers `{}`.
- Arabic and RTL were not part of this run (the sweep's `--state` machinery was not used).
- `/billing`, `/exam-sim/profiles`, `/search`, `/study-session` need fixtures before they can be
  judged; the throws are consistent with the empty stub and are not claimed as page defects.
