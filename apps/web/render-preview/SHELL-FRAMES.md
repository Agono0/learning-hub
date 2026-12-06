# Shell frames: the app inside its real `AppShell`

Three entries that photograph the app the way the owner sees it, rather than a route alone in a
content column. Every other harness in this directory mounts a page with a plain column around it;
these mount the shell from `app/layout.tsx` around the page.

| entry | what it mounts |
| --- | --- |
| `dashboard-shell-entry.tsx` / `.html` | `app/page.tsx` inside `AppShell`, with `AmbientAura` and `GlobalTimerProvider` above it |
| `shell-planner-entry.tsx` / `.html` | `app/planner/page.tsx` inside the same shell, on `planner-fixtures.ts` |
| `ambient-entry.tsx` / `.html` | `SceneBackgroundView` and `SceneOverlays` alone (`?bg=aurora\|mesh`, `?theme=light\|dark`), and `AmbientAura` alone with `?layer=aura` |

Build one:

```sh
cd apps/web
node render-preview/build.mjs dashboard-shell shell-planner ambient --no-css
```

## What the shell needed

`stub-navigation.ts` used to hand out a fresh `useSearchParams()`, `useParams()` and `useRouter()`
object on every call. `NotesCommandHost`, which `AppShell` mounts, registers its commands in an
effect that depends on the router, so a new router per render re-registered forever and the shell
died with `Maximum update depth exceeded` before its first paint. Those three now return stable
values. Without that fix the shell cannot be mounted here at all, and the failure looks like a bug
in the shell rather than in the stub.

## Two things the shot needs that the entry cannot know

Both were found by shooting, and both are steps in the runner rather than in the entry:

1. **Serve the app's own icon for `/icon.svg`.** The shell's logo is `<img src="/icon.svg">`, an
   absolute path that a `file://` document cannot resolve, so the header shows a broken image.
   Fulfil that one request with the real `public/icon.svg`:

   ```js
   const icon = fs.readFileSync('apps/web/public/icon.svg')
   await page.route('**/icon.svg', (r) =>
     r.fulfill({ status: 200, contentType: 'image/svg+xml', body: icon }),
   )
   ```

2. **Dismiss the first-run permission nudges.** They queue over the header and cover the very thing
   the frame is for. Click the "Later" button until it is gone (five is plenty), then settle before
   capturing.

Also worth knowing when reading a frame:

- `dashboard-shell-entry.tsx` answers the shell's own `GET /api/sync` with a local-only state
  (`{ ok: true, sync: { provider: 'local', pending: 0 } }`) so the shell does not paint a "cannot
  reach the server" toast over the page. It does not claim a sync happened.
- At phone width, capture the viewport rather than the full page: the bottom tab bar is fixed, and
  a full-page capture pastes it into the middle of the image, which reads as a broken layout.

## What a frame from these entries does not prove

- The page is a static document in Chrome, not the app served by Next: nothing is fetched from a
  server and the nav links do not navigate.
- The data is a fixture in the app's own DTO shapes, not a live account.
- What is proven is composition: the shell, its sidebar and counts, the ambient layer and the page
  render together at 1280 and at 360, with the app's own stylesheet.
