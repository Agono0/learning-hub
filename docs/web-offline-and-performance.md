# Web performance and offline behaviour

What the web client does when the network is slow, missing, or lying, and how to change it
without breaking the guarantees below. Every claim here is backed by a test in
`apps/web/tests/`; the file names are given so the next person can check rather than trust.

## The one seam

Every request goes through `apps/web/src/lib/transport.ts` (`apiGet`, `apiSend`, `apiUpload`,
`apiStream`, `apiDownload`). Pages and components do not call `fetch` directly. That is what
makes the behaviours below possible at all: a deadline, a retry policy, a reachability signal
and a request log all attach at one place instead of at a hundred call sites.

Two transports sit behind it, with one contract: plain `fetch` in a browser, and in-process RPC
to the hub worker inside the Tauri webview. The hub-worker path has no network leg, so it gets
no deadline; a deadline there would be measuring nothing.

## Deadlines

`DEFAULT_REQUEST_TIMEOUT_MS` is 30 s. A call that has not answered by then fails with a
`HubApiError` whose code is `timeout`, which is distinguishable from a caller's own abort
(that stays a plain `AbortError`) and from a network failure. A caller can pass its own
`timeoutMs` or `signal`; the transport combines the caller's signal with the deadline in one
`AbortController`.

The distinction matters in the UI: "you cancelled this" and "the server did not answer" are
different sentences and only one of them is a problem.

Uploads, downloads and the first response of a stream get `LONG_REQUEST_TIMEOUT_MS` (two
minutes) because they move real bytes, but they get a deadline all the same. For a stream the
deadline covers the wait for the response headers; once tokens arrive the stream owns the time.

Tests: `transport-timeout.test.ts`.

## Retry policy

`src/lib/query-policy.ts` decides what a retry can change. A 4xx is not retried: the server has
already answered, and asking again produces the same refusal. Network failures and 5xx are
retried with backoff. Query defaults are a 10 minute `gcTime` and `refetchOnReconnect`, so a
laptop that wakes up on a new network refreshes what it shows.

Tests: `query-policy.test.ts`.

## Reachability

Three states, not two: `online`, `offline` (the browser says there is no network) and
`unreachable` (the browser says there is one, and requests keep failing). The third state is
the one users actually hit on captive portals and dead VPNs, and it is the one a boolean
`navigator.onLine` cannot express. `src/lib/reachability.ts` holds the state machine;
`ReachabilityBanner` renders the message.

Tests: `reachability.test.ts`.

## The offline write queue

**Read this first: nothing in the app enqueues a write today.** This section used to open by saying
that a write made while the server is unreachable is "queued, not refused and not silently
dropped". That was false, and a reader who was told the app keeps their work needs to see that it
does not:

- `sendOrQueue` (`src/lib/offline-writes.ts:45`) has no production caller. It is referenced by this
  file and nowhere else in the tree.
- `apiSend` sends and throws. It persists nothing, and 412 call sites in 201 files call it
  directly. Classified by what each site does with a failure: 256 show the person something (62%),
  102 show nothing visible (25%), and 54 never handle the failure at all (13%). So a save attempted
  with the server down fails at the call site and the edit is lost; whether the person sees an error
  depends on whether that particular component catches the throw. The largest single group is 74
  react-query mutations with no `onError` whose error is never read in the file, which is a
  mechanical sweep; the 32 bare awaits with no catch in the chain need a decision per site. There is
  no global net underneath them either: `Providers` sets query defaults and nothing else, so a
  mutation without `onError` has nowhere to surface, and escaped rejections go to telemetry rather
  than to the person. A failed write is therefore silent, and silent in a way that reports to a
  dashboard rather than to the person who lost the edit.

The two durable queues that do work are the capture outbox (`src/lib/capture-outbox-store.ts`,
SWK-002) and marketplace installs. Neither of them carries an ordinary edit.

What exists below is the storage and the rules for the queue, and the surfaces that read it: the
settings section `OfflineQueueSection` and the count in `ReachabilityBanner`. They are real, and
they show an empty queue because nothing fills it. Wiring `sendOrQueue` into the write path is the
change that would make the rest of this section true; until then, treat it as a description of a
component rather than of the app's behaviour.

`src/lib/offline-queue.ts` owns the storage and the rules:

- 50 entries maximum, oldest dropped first; 512 KB of stored bodies maximum, oldest dropped
  first for the same reason.
- An identical write already queued is not added again. A double-tap on a dead network should
  replay once, not twice.
- 7 day age limit: a write older than that is not replayed blind, because the record it edits
  may no longer exist.
- A 4xx response drops the entry as permanently refused and reports it. Retrying a refusal
  forever is how a queue turns into a bug.
- A network failure stops the flush instead of skipping ahead. Order matters for edits to the
  same record.
- The entry that failed gets a next-attempt time (2 s, doubling, capped at 60 s) and the flush
  stops until it is due. A flapping connection would otherwise replay the same write every few
  seconds against a server that is already struggling.
- A replayed write has its own 10 s deadline instead of the transport's 30 s, so a flush against
  a server that is still dead gives up quickly instead of holding the button.

`src/lib/offline-writes.ts` wraps this as `sendOrQueue`, `flushQueuedWrites` and
`usePendingWrites`. Of the three, only the last two are called: `flushQueuedWrites` and
`usePendingWrites` from the settings section `OfflineQueueSection`, which lists what is waiting,
lets the user send it now or discard it, and shows the path with ids scrubbed, and
`usePendingWrites` again from `ReachabilityBanner` for its count.

Tests: `offline-queue.test.ts`.

## The read cache

`src/lib/read-cache.ts` keeps the last good answer per path so a screen can still show
something when the next call fails. Two limits keep it honest:

- older than 5 minutes: still shown, labelled with its age;
- older than 24 hours: gone, because a day-old list is a wrong answer rather than an old one;
- 60 entries maximum, newest kept.

`src/lib/offline-reads.ts` exposes `loadCachedRead` and `useCachedRead`, whose state is one of
`loading`, `fresh`, `stale` (with `ageMs` and a sentence saying the server could not be
reached), or `failed`. A screen that renders `stale` as if it were `fresh` is the bug this
shape exists to prevent.

Tests: `read-cache.test.ts`, `offline-reads.test.ts`.

## Coalescing

Identical GETs already in flight are served from one request (`inFlightGets` in the transport).
A page that mounts three widgets reading the same endpoint makes one call, not three.

Tests: `transport-coalescing.test.ts`.

## The request log

`src/lib/request-timing.ts` keeps a bounded ring of the slowest and failed requests and the
settings page shows them per path. The path is scrubbed before it is stored: the query string
is dropped entirely and id-shaped segments become `:id`. A debugging surface that remembers a
share token is worse than no debugging surface.

Tests: `request-timing.test.ts`.

## Lazy loading heavy dependencies

three.js and KaTeX are the two dependencies that cost the most to download and parse, and
neither is needed to paint a route's first screen. `app/palace-3d/page.tsx` loads its WebGL
scene from `src/lib/three/palace-walk-scene.ts` with a dynamic import; the route's first paint
does not carry the library.

A correction worth keeping on the record: the first version of that change only made a second
component dynamic while the page itself still imported three statically, so the library stayed
in the route bundle and the change moved nothing. The fix was to move the scene code itself
behind the import.

`app/world/page.tsx` loads the item preview modal the same way: the modal brings a three.js
item stage, and it opens on a click, so the route does not pay for it on load. Its canvas was
already dynamic.

`tests/heavy-imports.test.ts` keeps this true: no file under `app/` may statically import
three, katex, or a module that pulls three in (`@/ui/WorldCanvas`, `@/ui/ArenaCanvas`,
`@/ui/ItemPreviewModal`, `@/lib/three`). The detector is proved against planted samples before
it is pointed at the real tree.

## Where the time actually goes

An audit of `apps/web` for slow queries found one `.prepare` in the whole tree and no
leading-wildcard `LIKE`; the SQL lives in `packages/db`. The web-side cost is round trips:

- an exam submit used to read each card on the paper with its own query. A 40-question paper
  was 40 reads; it is now one `inArray` read. `tests/exam-submit-query-count.test.ts` counts
  real statement executions and fails at 40 if the per-row lookup comes back.
- `src/lib/templates-api.ts` still fans out one request per draft (`fetchServerDrafts`, line 55)
  and one per install (`fetchServerInstalls`, line 72). Known follow-up, parked rather than
  abandoned: the templates routes are being changed by the auth sweep, and five of them
  (`drafts`, `releases`, `pack/export`, `pack/import`, and the templates list itself) carry no
  principal yet. A batch read goes in after that lands, as a new guarded route.

If you are looking for a performance problem in this repo, start with round trips in
`apps/web` and query plans in `packages/db`. Do not start by looking for SQL in `apps/web`.

## Adding to this seam

1. Put the behaviour in the transport or a module beside it, not in a page.
2. Say which of the four read states a screen is in, and never render `stale` as `fresh`.
3. Prove the guard by planting the regression: write the test so it fails against the old
   shape, run it there once, then fix. A test that has never failed has proved nothing.
