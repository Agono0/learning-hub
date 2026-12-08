# Coverage: what must be shot, and what a frame has to show

The lab photographs the built app. This is the judgement half: which routes owe frames, what each
frame has to show for the route to count as working, and which frames to send back.

The route list is generated, not hand-written. `coverage.json` beside this file is one row per route
with the states it owes, why, and which batch each frame belongs to. It is rebuilt from the tree and
the claim table by one command:

```bash
cd apps/web
node render-preview/sweep/sweep.cjs --manifest      # rewrites render-preview/sweep/coverage.json
```

Run it on whatever branch is being shot. A route that was renamed shows up as a row that
disappeared, which is the failure worth catching before the frames arrive.

## The units

Every count in this file, in `coverage.json`, and in a report back to the board uses these four
words with these meanings. Two runs are only comparable if both counted the same thing, so a number
without its unit is not a finding.

**Route** - one `app/**/page.tsx` in the tree. One per file, named by its URL path with route groups
removed and dynamic segments left as their parameter (`/share/:token`, `/s/:publicId/*`). Today: 296.
A route is counted whether or not the harness can mount it, so this number moves when a page is
added, deleted or renamed, and not when the harness improves.

**Row** - one entry in `coverage.json.entries`: the route, its file, whether it mounts, the claims it
answers, the states it owes with the reason each was assigned, the batch per state, and its frame
count. Rows equal routes by construction; if the two numbers ever differ, the generator is wrong and
nothing downstream of it should be trusted. Today: 296 rows. The file is 387 lines because it is
pretty-printed JSON, not because it holds 387 rows.

**Server component** - a page whose own module carries no `'use client'` directive. The test is the
`USE_CLIENT` expression in `sweep.cjs`, run over the text of `page.tsx`, anchored at the top of the
file and allowing a leading comment block, because five pages on this tree keep their directive under
a header comment and are client pages. It is counted per route, never per component in the file.
Today: 80 of 296, listed below. A server component's frames are not evidence for its route: the
harness has no layout for it, and mounting its client panel would photograph a seeded or empty panel
inside a page that is missing its shell.

**Frame** - one screenshot: one route, one state, one width, and the theme that state names. A
batch's number is frames, not routes. Batch 1 is 320 frames because it is 80 server-component routes
times 2 widths times 2 themes. Today: 3871 frames over 296 routes.

## The route list

296 routes under `apps/web/app`. All 296 are required.

216 of them are client components the component harness can mount. The other 80 are server
components: it never could mount those, so no frame of them has ever existed. They are the first
batch for that reason.

```
/access              /access/grants        /anchored             /argumentation
/audio-packs         /billing              /blueprints           /bookmarks
/card-schedule       /collections          /comments             /course-authoring
/course-authoring/changelog                /course-authoring/hand-marks
/course-authoring/report                   /course-path          /courses/dependencies
/databases           /dev/accessibility-controls                 /dev/accessibility-overlays
/diagnostics/direction                     /diagnostics/flags    /diagnostics/platform-edges
/diagnostics/translations                  /exam-sim/board       /exam-sim/dates
/exam-sim/disputes   /exam-sim/history     /exam-sim/packs       /exam-sim/profiles
/exam-sim/statistics /file-quarantine       /forms                /inquiry
/nearby              /p                    /pages                /pages/canvas
/pages/designer      /pages/print          /pages/trash          /practice-studio
/reciprocal-teaching /review-ahead         /s/:publicId/*        /secrets
/session-regions     /sessions             /settings/account     /settings/account-deletion
/settings/billing    /settings/browser     /settings/capture     /settings/compliance
/settings/device     /settings/devices     /settings/direction   /settings/embeds
/settings/log-redaction                    /settings/operator    /settings/platform-failures
/settings/platform-intake                  /settings/platform-runtime
/settings/policy     /settings/residency   /settings/shortcuts   /settings/telemetry
/settings/vault-erasure                    /settings/vault-metadata
/settings/widgets    /settings/windows     /share/:token         /share/plan/:token
/step-up             /tags                 /terms                /vault-health
/workspace-audit     /workspace-members    /workspace-roles
```

The rest of the tree is what the board calls the settings cluster (37 routes), the course cluster
(22), diagnostics (15), reading (11), exam-sim (10), tasks (7), pages (6), inbox (5), notes (5),
share (5), and 173 routes that are one page each, mostly the learning-method pages.

## The batches

Six complete sets, handed over in this order. A batch is done when every route in it has every frame
it owes, both widths and both themes together: a route shot at one width is not a covered route.

```
batch  what                                                              frames
1      the 80 server components, plain load, both widths and themes        320
2      every route, Arabic RTL and e-ink                                 1184
3      the routes that read data, empty and error                         968
4      the routes that animate, reduced motion                            472
5      the named claim states                                              63
6      plain loads of the 216 routes the harness could already mount       864
```

3871 frames in all. `coverage.json` carries the batch on every state of every route, so a partial
run can be checked against the batch it was meant to finish.

Batch 1 comes first because it is the only batch where nothing exists yet. Batch 6 comes last
because it is a reconciliation rather than a shoot: those frames exist in the lab's own sweep, and
the batch is done when the manifest and the lab's coverage agree route for route.

e-ink rides with Arabic in batch 2 because both are the axis that sits above every route, theme and
language, and the lab shoots them on the same pass. Split them if that reads better on the ground;
the frames do not change.

Batch 3 and 4 are decided by direct imports of the page and of its client half: `@/lib/transport`,
`@tanstack/react-query`, `useQuery`, `useMutation` for data; `@/motion`, `useGsapReveal`,
`framer-motion`, `MotionSurface` for motion. That under-counts a route whose fetch or animation sits
one component deeper. The correction goes one way: a frame that comes back empty or still promotes
its route by hand, and the manifest is regenerated with it.

## What a frame has to show

These are the checks a machine can make, and the ones a frame is sent back on. They are the same
probes `states/` already carries, so the lab does not need a second vocabulary.

- **Batch 1 and 6, plain load.** The `html` class matches the theme the row names. The background is
  the theme's, not white-on-dark or dark-on-light. At 360, `document.scrollWidth` does not exceed
  `clientWidth`. The route's own main landmark is present. No uncaught error overlay, no
  `MOUNT_THREW`, no error-boundary card where content belongs.
- **Batch 2, e-ink.** `html.theme-e-ink` with no `dark` class and `color-scheme: light`, the paper
  background, and the frame must differ from the light frame of the same route. Identical means the
  theme did not apply, which is the whole reason this state exists.
- **Batch 2, Arabic.** `dir="rtl"` on `html`, Arabic codepoints in the rendered text, no raw keys (a
  dotted lowercase string where copy should be), and numerals following the route's own rule. Latin
  is fine for proper nouns and code, not for the interface. Sentences, not fragments: the frame has
  to show Arabic prose, because a skeleton or a blank shell has neither keys nor prose to check.
- **Batch 3, empty.** The route's own empty copy is visible. Few nodes is not empty: a route with no
  empty surface fails this frame rather than passing it.
- **Batch 3, error.** The refusal copy is visible, a way forward is present, and there is no stack
  trace or a bare "Something went wrong" with no path back.
- **Batch 4, reduced motion.** No text left at opacity 0 and nothing still mid-reveal. A route that
  gates its content behind a reveal fails here, which is the finding.
- **Batch 5, named states.** Scene's ambient states show their own copy, not the loaded screen; the
  four studio panels have their `data-testid` present and inside the viewport, not below the fold;
  print is white with no dark chrome and nothing clipped; scroll shows the scrolled content rather
  than the top of the page.
- **Every frame.** The URL in the manifest row is the URL that was shot, and the language and theme
  are the ones the row names. A frame of the right screen at the wrong variant is the expensive kind
  of wrong.

## What makes a frame wrong

Send it back when any of these holds. A frame that fails its own probe is not evidence and does not
count toward the route, however good it looks.

1. The state's probe did not match: selector missing, expected text absent, `html` class wrong.
2. The frame is byte-identical, or near enough to be the same picture, as the previous state of the
   same route. That state did not apply.
3. An empty state where the route has content: the fixture did not load, so the frame is a picture
   of the harness, not of the route.
4. Text at opacity 0, text off-screen, or a panel that needs a scroll to be seen when the row asked
   for it in view.
5. Horizontal overflow at 360.
6. A crash, an error boundary, or a console throw on a route whose row is not the `error` state.
7. The frame is a loading state rather than the route: a skeleton, a spinner, a blurred placeholder.
   A skeleton contains no keys and often no text, so it passes a probe that looks for either. A
   frame that has not finished loading is a harness defect, not a covered route, and it is the one
   rejection worth repeating: `/course-path` came back as a blurred skeleton and passed.
8. The wrong language, or the wrong theme, for the row.
9. The route the manifest row names is not the route in the frame.

## How to report one back

One message per route, not per frame. For each frame that fails:

- the manifest row: `route`, `state`, `variant` (width, theme, language) and `batch`;
- which check above failed, in its own words, and what the frame shows instead;
- the file path of the frame.

Then the judgement I owe, one of three answers, because the board should not have to guess which one
it got:

- **the route is broken**: the frame is right and the screen is wrong, so it goes to the lane that
  owns the route;
- **the frame is a harness defect**: the screen is fine and the capture is not, so it is re-shot and
  the route is not counted yet;
- **the route counts as working**: the frame satisfies every check above, and it is filed as
  evidence for the claim that named it.

## What this does not decide

Spacing, hierarchy and taste beyond the checks above; whether the copy is the copy the board meant;
and anything that needs a person to look at a screen and say it feels wrong. Those come to me as a
question with the frame attached, not as a failure.

The harness's own budget is separate and stays where it was: `node render-preview/sweep/sweep.cjs
--plan` says what this box can shoot on its own (2249 of the 3871, because it cannot mount a server
component), and `verdicts/section-5-renders.md` section 5 records that limit. A real browser has no
such limit, which is why the 80 are batch 1.
