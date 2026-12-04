# S6-AO: the page workspace with a page open

Photographs the editor **inside the real page shell**, not on its own. `PageWorkspace` mounts about
twenty side panels and each one fetches its own endpoint and reads a property on its first render, so
an empty `{}` answer unmounts the whole tree. `fixtures.ts` answers every endpoint the shell asks for
with a correctly shaped body.

## Run it

```sh
cd apps/web
node render-preview/s6ao/build.mjs     # bundle.js + panel.css (both git-ignored)
node render-preview/s6ao/shoot.cjs     # 360 and 1280 x light/dark x en/ar
```

Shots land in `/downloads/s6ao`:

- `top-<w>-<theme>-<lang>.png` - the viewport as the page opens (title, workflow, approvals, actions).
- `edit-<w>-<theme>-<lang>.png` - the same page scrolled to the first body block, so the editor is
  photographed in the shell it lives in.
- `shell-<w>-<theme>-<lang>.png` - the whole page, full height.

The run prints, per configuration: horizontal overflow against the viewport, the elements outside it,
controls under 24px, any raw message key or unfilled `{placeholder}` in the visible text, and the
first `pageerror` with its stack.

## Two modes

- **fixtures** (default): answers from the table in `fixtures.ts`. Anything it does not answer is
  recorded on `window.__misses` and returned as `{}`.
- **discover** (`?discover=1`): answers an unlisted path with a recording probe that logs every
  property path a panel touched to `window.__access`, and returns an empty array for iteration and
  array-method reads. This is how the fixture table was derived. It is not the delivered mode: a
  probe value is a placeholder, never evidence that a panel is correct. The probe deliberately never
  returns a callable for a data property, which is what put an earlier catch-all proxy into a render
  loop.

## What it does not cover

- The fixtures are local data. They exercise layout, direction, contrast and the empty and populated
  shapes; they say nothing about the server.
- `POST /api/collab/presence` and `POST /api/collab/seed` are answered `{}` and recorded as misses.
  Both are writes the shell fires and ignores.
- The page id and workspace id are fixed in `page.html` (`pge_demo0000000000000001`,
  `ws_demo000000000000001`) and set on the address bar before the bundle runs, the way `/p?pageId=`
  does.
