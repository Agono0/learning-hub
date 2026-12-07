# Render verification

A page can pass typecheck, lint, format and every unit test and still be wrong on screen. No gate in
CI opens a browser on a page, so a page that merges without a render has never been seen by anyone.
This is the checklist for looking at one.

## What a pass covers

- **Both viewports**: 1280 and 390 wide.
- **Both themes**: light and dark.
- **Every shipped language**: English and Arabic, including right-to-left layout.
- **Every state the page can be in**: loaded, empty, and whatever the interaction reveals (an answer,
  a verification result, a print layout).
- **The pixels**, not the fact that a screenshot exists. Open the image and read it.

## Render inside the real shell

`apps/web/src/components/AppShell.tsx` wraps page content in

    mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6

A harness that mounts a page without that wrapper will manufacture layout defects — panels flush to
the viewport edge, a header icon clipped at x=0 — and will hide the real ones. Wrap the page in a
stand-in for that exact box before judging anything about spacing.

## What to look for

- **Raw i18n keys.** A key used in code but absent from every catalog renders as the key itself, in
  English as well as Arabic. `grep` the catalogs for each key a new page uses; a missing one is
  invisible to typecheck and obvious to a user.
- **Bidi in mixed direction.** User content (card text, titles, names) rendered inside an RTL page
  needs `dir="auto"` on the element that holds it. Without it, a Latin string's terminal punctuation
  moves to the visual left: `?What does the mitochondrion do with pyruvate`.
- **Contrast in dark theme.** A surface that takes a dark background while its text keeps a light-theme
  colour is unreadable, and the light screenshot looks perfect.
- **Overflow at 390.** Compare `document.documentElement.scrollWidth` with `clientWidth`.
- **A page with no container of its own.** Sibling pages narrow themselves with `mx-auto max-w-5xl
px-4 py-6`; a page that relies on the shell alone renders wider than the rest.

## Keep harness artifacts separate from defects

State which is which in the PR body, so the screenshots stay trustworthy:

- Stubbed API payloads are invented. Use the real formatter's output (`formatInterval` returns `1d`,
  not `1 day`) rather than a plausible string.
- A page that throws on a missing registry entry may be failing because the harness loaded a module
  from the wrong branch, not because the page is broken.
- A page rendered outside the shell is not evidence about spacing.

## Harness facts that cost a round each

A panel harness is a page you build yourself, so it inherits none of the app's boot. Two of the
things that boot does are easy to miss and both fail quietly:

- **Dark is a class, not a media query.** `apps/web/app/globals.css` declares the dark variant as
  `@custom-variant dark (&:where(.dark, .dark *))`, so the theme follows a `.dark` class on an
  ancestor. A browser context set to `colorScheme: 'dark'` changes nothing, and the dark screenshot
  comes out byte-identical to the light one. Add the class before shooting:
  `document.documentElement.classList.add('dark')`.
- **Stored settings are JSON.** `useStoredSetting` reads `localStorage` and runs `JSON.parse`, so a
  locale preference is the string `"ar"` with its quotes. `localStorage.setItem('language.locale',
'ar')` fails to parse, falls back to the registry default, and renders the whole page in English
  with the right-to-left layout still applied, which looks like a translation bug and is not one.
  Write `JSON.stringify('ar')`.

- **A dev build is not the shipped build.** The sweep bundles `NODE_ENV=development`, so anything
  gated behind `process.env.NODE_ENV !== 'production'` still renders in a sweep shot and will not
  render in the app. The share sheet's "opened in 32 ms (target 800 ms)" and quick capture's "open in
  80 ms" badges are exactly that: spec readouts, dev only, deliberately absent from the shipped
  share target. Do not read a sweep shot as proof that a chip ships, and do not "fix" one by removing
  it without checking the gate first.

Arabic also needs its catalog registered the way the app registers it: `registerCatalog('ar',
arabicCatalog)` from `@learning-hub/core/i18n/catalogs/registry`, the two lines `lib/api.ts` runs at
boot. Registering it is what makes the translator resolve Arabic at all; a locale prop on a component
that never takes one is not the same thing.

## Record the result

In the PR body, one line per page: rendered or not, what it looked like, and anything found. A page
handed to a merger without that line has not been rendered.

## An honest absence, and why it is counted

`check:render-manifest` fails when a page file changed and its row does not say the page was seen.
A seen verdict means a picture exists: `rendered` or `captured`. Everything else counts as unseen.

One case has no picture to give and never will: a box that cannot hold the server. `next-server`
alone holds 1.5-1.7 GB against a 1993 MB ceiling, and `next build` dies at 1.8 GB, so on a box like
that a route shot is did-not-fit rather than failed (`docs/BUILD-MEMORY-CEILING.md`). For that case
a row may carry

```json
{ "verdict": "unrun", "reason": "blocked" }
```

and the gate stops demanding a picture no run can produce. The reasons are a closed set -
`blocked` (a box could not hold a server) and `did-not-fit` (the work did not fit the run) - because
a gate that accepts any word is satisfied by writing one.

This is an absence, not a render. The row still says `unrun`, the text beside it must say in its
first sentence that no frame was inspected, and nobody may read it as evidence of pixels. Two things
keep that honest:

- **The count is printed on every run**, pass or fail. On main on 2026-12-07 it printed, verbatim:

      check-render-manifest: OK - every page changed since 417192b93 has a rendered verdict (git); 220 unrun (no reason: 220)

  The manifest has 270 rows: 44 `rendered`, 6 `captured`, 220 `unrun`. Four rows in five have no
  picture, so a green gate says the changed pages on this branch were looked at - it does not say the
  manifest is proof of much. An exemption that lives only in a JSON file is one nobody is watching.
- **A row that claims an older render still fails.** A seen verdict describes the page it was taken
  of; a row whose recorded `sha` is not the page's current blob is claiming a picture of a page that
  no longer exists, and the gate reports it as `<verdict> (older render)`. Before this rule the
  blob-sha path noticed that a page had changed and then let its old `rendered` verdict pass anyway,
  so the gate could go green on a changed page whose only proof predated the change - silently.
