# Arabic phone-width sweep: what it proved, and what it did not

Run 2026-12-08, 15:19-15:21 EET, on main at `64ba96055`, after the font-stamp fix (#8446).
Method: build the entries, load each `file://.../<entry>.html?lang=ar` in real Chromium at
390x844, wait 900 ms, record `dir`, `lang`, the `data-fonts` stamp, the first `h1`, the
character count of `document.body.innerText`, the horizontal overflow and any `pageerror`.

## The denominator, re-derived

- 297 routes have a `page.tsx` under `apps/web/app`.
- 59 entries import a page (grep for a `/page` import in `*-entry.tsx`, counting `entry.tsx`). Those entries
  cover **45 distinct routes**, because several routes carry two or three entries (`planner/page` has
  `planner`, `planner-shell` and `shell-planner`).
- 110 bundles existed when the build was cut off at a 100 s limit; 101 `*.html` files had a bundle and were shot.
- Of the 59 mounted entries, 45 were shot. 14 had no bundle yet; they cover 7 routes that no shot reached.

## What the 45 frames showed

| outcome | count | routes |
| --- | --- | --- |
| came up Arabic (`dir=rtl`, `lang=ar`) | 29 | access-shell, account, admin, arena-3d, backup-header, boards, capture, courses-course-seeded, courses-loaded, curriculum-loaded, dashboard, dashboard-shell, decks-list, finish-day, focus-directions, lesson, lesson-seeded, online-hub, pages, projects, s4, s45, s55-analytics, search, settings-main, settings-states, settings-study-shell, settings-subprocessors, tasks |
| came up English (three different causes, below) | 16 | capacity, cards, consistency-back, courses-fail, load-failure, page, palace-failure, planner, planner-shell, practice, review, rv8d, s44, s61, scene-wiring, schedule |
| did not load | 0 | - |

In the 29 Arabic frames: **no horizontal overflow, no `pageerror`, and no font stamp in
`fallback`** - the stamp reads `real` wherever the entry sets one, which is the whole point of
#8446. The one apparent defect in these frames - kanban column headings in English on `/boards` -
was already fixed on main at 15:17 (`e6f4647d7b`, #8448) and these frames predate it, so it is not
a defect in this tree (#8447 is closed as fixed by that commit, not as verified).

## What this does not prove

- **The 16 English frames are not one thing, and none of them is the app failing to apply Arabic.**
  The locale is not a URL parameter: `LocaleBootstrap` reads `language.locale` from the device
  settings store, and each entry has to put the page into Arabic itself. The 16 split three ways:
  - **13 entries are written English-only**: `capacity-entry.tsx:7` is the shape - a bare
    `document.documentElement.lang = 'en'`, no locale parameter of any kind.
  - **2 entries take `?locale=ar`, not `?lang=ar`**: `planner-entry.tsx:32` and
    `planner-shell-entry.tsx` read `params.get('locale')`. The sweep only ever appended `?lang=ar`,
    so those two were never asked for Arabic. **That one is the sweep's error, not the harness's.**
  - **1 entry takes the locale from the stored setting only**: `review-entry.tsx:31` reads
    `localStorage['language.locale']`, which the shooter seeds before load; a query parameter cannot
    reach it.
  So no Arabic frame of those routes exists yet, and the reason differs per entry. Reading the 29
  Arabic entries shows the other convention: `account-entry.tsx:19-21` and `settings-main-entry.tsx:19-21`
  set `<html lang>`/`dir` and load the `ar` catalog from `?lang=ar` without touching the stored
  setting at all.
- **Three frames measured 0 characters and are not defects.** `finish-day`, `settings-states` and
  `tasks` measured empty at 900 ms. Both of those entries run the page's real queries against a
  mocked transport, and `app/tasks/page.tsx:450` draws a skeleton while they are pending. A
  skeleton holds no text, so it measures exactly like an empty document. The wait was too short;
  these three are unverified, neither clean nor broken.
- **Nothing was shot against a running app.** `next dev` cannot boot (#8443), so every frame here
  is a harness frame of a component tree, not a route served over HTTP.

## How to redo it

```bash
cd apps/web
node render-preview/build.mjs --all          # every bundle the sweep needs
node render-preview/sweep-ar-390.mjs         # shoot each entry at 390 in Arabic, print the classes
```

Two traps worth keeping:

1. The URL is `<entry>.html?lang=ar`. Build it without the `.html` and every `goto` returns
   `ERR_FILE_NOT_FOUND`, while the summary still prints `notRTL none` and `overflow none` because
   no page loaded. Print `LOADED` next to those counts and refuse a summary where `LOADED` is 0.
2. A browser-context close race kills a concurrent sweep. Close each context in a `try`, and append
   each row to the result file as it finishes so a timeout leaves the rows already shot.
