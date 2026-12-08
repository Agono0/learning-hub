# Render sweep lane: what lies to you, and how it was caught

Evidence only. Frames in /downloads/sweep, results in /tmp/sweep-results.json, per-route lines in
/downloads/tier1-report.md.

## The storage leak (the one that produces evidence that says the opposite)

Symptom: a page's PLAIN LOAD light frame comes back in Arabic. Seen on /settings/billing and /terms
after /course-path had been shot in the arabic state. Nothing in the row said "arabic"; the row said
`variant 1280-light`, and the frame was Arabic.

Cause: shoot() reuses one browser context per width+theme+motion for every page in a run, and
localStorage on file:// outlives the page that wrote it. The arabic state seeds
`language.locale="ar"`, so every later page in that context started already Arabic.

Fix: the seed script clears localStorage before it seeds. A shot now starts from its own seed and
nothing else. Any new state that seeds storage inherits the fix; any new harness that caches
contexts must copy it.

## The content gate (why a skeleton is not a frame)

The shooter used to capture 400ms after load. /course-path's Arabic frame passed as a blurred
loading skeleton, and no probe noticed: a skeleton has no raw keys and no English sentences, so the
probes that look for those are happy with it. 296 loading states could have been filed as covered.

Now: poll until a landmark (h1/h2/h3/[role=heading]/main/section/form/table/article/[data-testid])
is present WITH >=20 characters of text AND every loading marker is gone (.animate-pulse,
[class*="skeleton"], [aria-busy="true"]); then re-read at capture and fail the frame if a marker is
back. A miss sets reached:false and exits 1.

An `empty` state needs its own floor (minText in the state file), because the surface that says
nothing is here yet is a real frame with fewer words than a populated one.

## Server routes that are really one client component

82 routes report server-component. 70 of them are a one-line wrapper around exactly one 'use client'
component rendered with no attributes; CLIENT_CHILD mounts that component and the row says
`mounted`. Generated from the tree, never typed.

The other 12 mount two or three panels, or pass server-computed props. They keep their
server-component row and their panels get their own rows with `childOf` and `notShown`, because
mounting half a route and labelling it as the route is a frame that claims more than it shows.
diagnostics/translations takes a props fixture and the row says `propsFixture`.

## Fixture traps already on the record

- A white 1x1 image, a white 900x1200, and a held state with too much free space all passed checks
  they should have failed. A check that cannot fail is not a check.
- `Cannot read properties of undefined (reading 'map'|'length'|'cells'|'mode')` is usually the empty
  fetch stub, not the page. Give the route its fixture before filing it. But note the second
  question: a page that throws on a partial payload has no error state, and that is a real defect
  whether or not the stub is right.
- `ReferenceError: X is not defined` is different: a missing identifier in the module, the exact
  class this sweep exists to catch. /blueprints threw `t is not defined` and a typecheck found the
  same thing the same day.

## Can this box push? Checked, and no

Six places, no values printed: environment (0 matches for GITHUB_TOKEN or similar),
`git config --global credential.helper` (unset), `~/.git-credentials` (absent),
`~/.config/gh/hosts.yml` (absent), `.ssh` in either home (absent), and the origin remote (bare https,
no userinfo). A clone that works is not a key: this box can read Agono0/learning-hub and cannot push
to it. The tools-side GitHub integration has no branch-create or file-write action either, so it
cannot open a PR without a branch already on the remote. If a patch has to land from a lane here,
that lane needs a credential; do not plan a push around the ability to clone.

## Rules learned the hard way (keep these)

1. **A page that composes several panels is a route. Shooting its children is not shooting the
   route.** `app/billing/page.tsx` is a server component that mounts BillingScreen,
   SubscriptionSection and BillingUsageSection. By default the sweep records such a page as
   `server-component` and shoots only the client children, so the route itself has no frame. Run
   `--mount-server-pages` to build the page module as a client entry and photograph the composition;
   a page that cannot bundle says `cannot-bundle` instead of quietly producing panel frames.
2. **Read any label that matters from a native-resolution crop, never from the frame as displayed.**
   The PNGs are 2x device pixels; a 2560-wide frame is shown at ~800. At that scale مجانية ("free")
   and محاسبة ("accounting") are four pixels apart, and calling one from the small view sent two
   lanes chasing a locale defect that did not exist. Crop the region, double it, then read.
3. **Say where every displayed value came from: fixture or app.** In each frame line, tag the data
   values (rows, amounts, meter figures, dates, titles) as fixture, and the chrome (titles, column
   headers, button labels, currency symbol, number formatting, translated keys) as app. A frame with
   untagged fixture numbers gets read as proof of app behaviour.
4. **`/search/result` is a notice page, not a results page.** It resolves one result link and renders
   `ResultLinkNotice` ("This result no longer exists. / Search again") or redirects; there is no list
   of hits on it. Its failed branch (missing `q`/`kind`/`id`, or no workspace) renders the *same*
   gone card, so pixels alone cannot say which branch produced a frame.
5. **`/search` is the results page, and it needs typing.** `?q=` alone does not run a query; the page
   searches as you type, so a results frame needs a typing step in the state model (`state.click`
   exists, typing does not yet). Until then /search photographs its idle surface.

## Seeds added for the motion and billing runs

- `seeds/billing.{json,api.json}` — `pages-active-workspace` + `/api/billing/summary`,
  `/api/billing/invoices`, `/api/billing/subscription`, `/api/usage`, `/api/usage/warnings`,
  `/api/admin/members`. No fixture for `/api/billing/records`, so that panel shows its failed read.
- `seeds/bookmarks.{json,api.json}` — workspace key + `/api/bookmarks`, `/api/tags`, `/api/pages`.
- `seeds/search-result.{json,api.json}` — workspace key + `/api/search/result-link` (a `gone` outcome).
- `seeds/search.{json,api.json}` — workspace key + `/api/search` with four hits, `/api/ai/transport`.

6. **A frame is "inspected" only after you have looked at its pixels.** Anything the content gate
   passed but no one has seen is "gate-verified, not inspected" — in those words. Writing "settled"
   about a frame you have not looked at is the same failure as reading a label off a downscaled image.
7. **A page that searches as you type needs keystrokes, not a query string.** `?q=` does not run the
   query on /search; the input stays empty and the page photographs its idle surface. `state.type`
   ("selector|text", e.g. `"#search-query-input|algebra"`) clicks the field, types it, waits for the
   debounce, and only then does the content gate run. `states/search-query.json` and
   `states/search-query-arabic.json` use it. An invented probe name in a state file is a hard miss
   ("unknown probe"), not a silent pass.
8. **`/search/result` has exactly one state and it is a notice.** Spec 09 COL-125: the link carries a
   query and an object, the server answers open / moved / gone / access-revoked, and the page renders
   that answer or redirects. There is no results surface to find. Its failed branch renders the same
   gone card, so the frame is correct evidence for the route, not a missing screen.
9. **390 is not in the default viewport pair.** `--viewports=390x844` shoots one width only; the
   default is 1280x900 and 360x800.

10. **Some frames are defect reports wearing coverage clothes. Say which.** The Arabic /search frame
    with a query typed is not proof the page works: on an Arabic screen it prints the "Capped
    overview: up to 24 knowledge hits plus 8 tasks..." sentence, the count line "loaded results · All
    kinds overview", the "TASKS" group heading, the "Tasks" kind badge and the "kind:all" filter value
    all in English, and bidi puts the result count at the wrong end of its line. Label that frame as
    evidence of an untranslated surface, not as a passing render.
11. **/schedule is hardcoded English at this checkout.** `app/schedule/page.tsx` passes literal
    `title="Schedule"` / `subtitle="Yesterday and the next 30 days, sized by estimate"`, and the day
    rows, "Open day", "due 1", "today", "Unscheduled (0) — drag onto a day to schedule" are literal
    too, so an Arabic render shows English chrome with Arabic only where a key exists. Its event times
    print Latin ("10:00") on an Arabic page because they are built with `event.start.slice(11, 16)`.
    The feed fixture works: `lh-calendar-subscriptions` and `lh-calendar-feed-cache` in
    `seeds/schedule.json` (JSON-encoded strings), plus `days` in `seeds/schedule.api.json` whose dates
    match the event dates, because an event is dropped unless its day exists in the schedule response.

## The language sweep (--latin, --register)

Two probes on the same Arabic render, both read from the DOM after the content gate, so one run
produces both lists:

- `--latin` collects every Latin-alphabet run of two or more words. A run found inside a seed file's
  strings is a fixture value; anything else is app copy. Single words are reported separately as
  "needs a frame to confirm", because a fixture containing the word makes the word look like a
  fixture value.
- `--register` counts MSA particles per Arabic string (التي، الذي، هذا، يجب، يمكنك، سوف، ليس، لكن،
  حيث، أيضا، بالإضافة، خلال، عند، بسبب، إذا، كما، بينما، كذلك) against Egyptian ones (اللي، ده، دي،
  مش، عشان، كمان، برضه، لسه، إزاي، فين، إيه، خلاص، دلوقتي). One marker is a hint; several in one
  string is a finding. The probe counts; the copy lane judges.

Run shape: `--states=arabic --latin --register --viewports=1280x900 --shoot`. Results are written to
/tmp/sweep-results.json after every page, so a run that loses its browser keeps what it audited; a
lost tab becomes a `browser-error` row rather than ending the sweep. The full sweep is 284 mountable
routes, about 20 minutes, so it needs more than one agent run: `--pages=` with an explicit list is
how to cover the rest without re-rendering the head of the alphabet.

A register count has no denominator on a page that never became Arabic. /anchored in the Arabic
locale renders 110 Latin runs and zero Arabic strings with markers, including a raw catalog key
(`anchored.band-master-label`) printed literally. Read the Latin list first; register only where
Arabic exists.
