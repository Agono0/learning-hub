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

## Record the result

In the PR body, one line per page: rendered or not, what it looked like, and anything found. A page
handed to a merger without that line has not been rendered.
