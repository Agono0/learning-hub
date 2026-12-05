# 06.209 Page designer: a page that is still loading

**Status:** reachable - `apps/web/src/lib/query-keys.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page whose blocks will not load is DSG-12800, opening a page with no connection is DSG-10500, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-20900 A page that is still loading

- **Parent / sub-features:** child of DSG-12800, children DSG-20900.1 (the load), DSG-20900.2 (the reader), DSG-20900.3 (limits)
- **What it does:** Shows a reader that a page is coming, and never shows an empty page while its blocks are on the way.
- **Rules and edge cases:**
  - 1. A page that is loading shows a plain sign that it is coming and the app never shows an empty page in its place.
  - 2. The app never shows a block before the whole page is ready, so a reader never sees the page assemble itself.
  - 3. The sign goes away the moment the page is drawn and the app never leaves it behind.
  - 4. The app never shows a loading sign for a page it already holds and never makes a reader wait twice.
  - 5. The app never counts the wait as a page whose blocks will not load, on the rule in DSG-12800.
  - 6. The app never shows the sign to a guest with a different wording, on the rule in DSG-20904.
  - 7. The sign follows the app's own language and direction.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: loading, drawn.
- **Repo placement:** `apps/web/src/lib/query-keys.ts` for the page's cache; db repo `packages/db/src/repos/canvas.ts` for the blocks.
- **Dependencies:** DSG-12800.
- **Acceptance:**
  - [ ] Sign shown.
  - [ ] No empty page.
  - [ ] No assembly.
  - [ ] No second wait.
  - [ ] Same wording for a guest.
- **Test plan:** unit (loading state), manual script (open a large page on a slow connection).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/query-keys.ts` holds the page's cache at commit 37105ab and no rule covers a page still loading.
- **Arabic and RTL:** The sign follows the app's own direction.

### DSG-20901 A page that loads slowly

- **Parent / sub-features:** child of DSG-20900, children DSG-20901.1 (the wait), DSG-20901.2 (the reader), DSG-20901.3 (limits)
- **What it does:** Keeps a reader's place when a page loads slowly, and never opens a page at the top when they came back to it.
- **Rules and edge cases:**
  - 1. A page that loads slowly opens where the reader left it and the app never jumps to the top.
  - 2. The app never shows a page's own blocks in a different order while it loads.
  - 3. The app never takes the reader's own scroll as a sign they want a different part of the page.
  - 4. The app never asks the reader to wait with a progress figure it does not have.
  - 5. A page that loads in parts draws each part once and the app never redraws one the reader has already read.
  - 6. The app never stops a page's load because the reader moved away and comes back.
  - 7. The app never keeps the reader on a sign once the page is ready.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: slow, ready.
- **Repo placement:** `apps/web/src/lib/query-keys.ts` for the page's cache; db repo `packages/db/src/repos/canvas.ts` for the blocks.
- **Dependencies:** DSG-20900.
- **Acceptance:**
  - [ ] Place kept.
  - [ ] Order kept.
  - [ ] No progress figure.
  - [ ] No redraw.
  - [ ] Load finishes.
- **Test plan:** unit (scroll kept), manual script (open a page on a throttled connection and scroll).
- **Sources:** our design.
- **Baseline:** no rule covers a slow page load at commit 37105ab; the page's cache is in `apps/web/src/lib/query-keys.ts`.
- **Arabic and RTL:** The place is kept in either direction.

### DSG-20902 The blocks a page shows while it loads

- **Parent / sub-features:** child of DSG-20900, children DSG-20902.1 (the blocks), DSG-20902.2 (the reader), DSG-20902.3 (limits)
- **What it does:** Keeps a reader from working in a page that is still loading, and never lets an edit land on a block that is not there yet.
- **Rules and edge cases:**
  - 1. A reader cannot type into a page that is still loading and the app never takes an edit it cannot place.
  - 2. The app never shows an editor over a block that has not arrived.
  - 3. A page that arrives with a block the reader was editing keeps the reader's own text and the app never overwrites it.
  - 4. The app never disables the whole page's controls and never leaves a reader with nothing to press.
  - 5. A block that arrives after the reader's own change is shown with the change and the app never replaces it with the older text.
  - 6. The app never counts the reader's own edit as a change made by someone else.
  - 7. The app never shows a block from another page while this page loads.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: loading, ready.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the blocks; `apps/web/src/lib/query-keys.ts` for the cache.
- **Dependencies:** DSG-20900.
- **Acceptance:**
  - [ ] No typing while loading.
  - [ ] Reader's text kept.
  - [ ] Controls usable.
  - [ ] Nothing overwritten.
  - [ ] No other page's block.
- **Test plan:** unit (edit during load), manual script (try to type on a page that is still loading).
- **Sources:** our design.
- **Baseline:** no rule covers an edit during a page load at commit 37105ab; blocks are in `packages/db/src/repos/canvas.ts`.
- **Arabic and RTL:** Direction independent.

### DSG-20903 A page whose load fails

- **Parent / sub-features:** child of DSG-20900, children DSG-20903.1 (the failure), DSG-20903.2 (the reader), DSG-20903.3 (limits)
- **What it does:** Says plainly that a page did not load, and offers the reader one way to try again.
- **Rules and edge cases:**
  - 1. A page that did not load shows one line and one control to try again, on the rule in DSG-12800.
  - 2. The app never shows the reader an empty page in place of a page that failed.
  - 3. The app never shows the page's own name when it could not load the page.
  - 4. The app never retries on its own more than once.
  - 5. A retry that works opens the page where the reader left it and the app never starts them at the top.
  - 6. The app never loses the reader's own unsaved edit in a failed load and keeps it for the retry.
  - 7. The app never says the page was deleted when the load failed, on the rule in DSG-12800.
- **Data:** the reader's own unsaved edit, where there is one.
- **API and events:** none.
- **UI:** the page; states: failed, retried.
- **Repo placement:** `apps/web/src/lib/use-api-error.ts` for the error state; db repo `packages/db/src/repos/canvas.ts` for the blocks.
- **Dependencies:** DSG-20900, DSG-12800.
- **Acceptance:**
  - [ ] One line and one control.
  - [ ] No empty page.
  - [ ] One retry only.
  - [ ] Edit kept.
  - [ ] Nothing called deleted.
- **Test plan:** unit (failed load), manual script (block the page's load and press the retry).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/use-api-error.ts` holds the error state at commit 37105ab and no rule covers a page whose load fails.
- **Arabic and RTL:** The line follows the app's own direction.

### DSG-20904 A guest who opens a page that is still loading

- **Parent / sub-features:** child of DSG-20900, children DSG-20904.1 (the guest), DSG-20904.2 (the page), DSG-20904.3 (limits)
- **What it does:** Shows a guest the same sign a signed-in reader sees, and never shows them a page that is half there.
- **Rules and edge cases:**
  - 1. A guest sees the same loading sign as a signed-in reader, on the rule in DSG-20900.
  - 2. The app never shows a guest a block before the whole page is ready.
  - 3. The app never shows a guest a page that is still loading as an expired link, on the rule in DSG-18100.
  - 4. A guest whose link expires during the load sees the expired page and the app never shows the half-loaded one.
  - 5. The app never asks a guest to sign in when a page loads slowly.
  - 6. The app never counts one guest twice when their page loads slowly, on the rule in DSG-20304.
  - 7. A page that fails for a guest shows the same line a reader sees, on the rule in DSG-20903.
- **Data:** none.
- **API and events:** none.
- **UI:** the guest view; states: loading, ready, expired.
- **Repo placement:** `apps/web/src/lib/query-keys.ts` for the page's cache; the guest view in `apps/web/src/components`.
- **Dependencies:** DSG-20900, DSG-18100.
- **Acceptance:**
  - [ ] Same sign.
  - [ ] No half page.
  - [ ] Not called expired.
  - [ ] Nothing asked.
  - [ ] Failure line shown.
- **Test plan:** unit (guest loading state), manual script (open a guest link on a slow connection).
- **Sources:** our design.
- **Baseline:** no rule covers a guest opening a page that is still loading at commit 37105ab.
- **Arabic and RTL:** The sign follows the guest's own direction.
