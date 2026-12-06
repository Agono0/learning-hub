# Route smoke sweep

Every page route the app serves, requested on a running server, with a verdict for each.

Nothing else in this repository renders a page on a pull request except the cards proof, which
renders `/cards`. This is the harness that turns "this page works" from a code reading into a
response.

## What is here

| File                                | What it does                                                                                                                                                                                                            |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `manifest.mjs`                      | Walks `apps/web/app` and writes `manifest.json`: every `page.tsx` and `route.ts`, with route groups, private folders, parallel slots and intercepting routes handled. `--check` fails when the committed file is stale. |
| `manifest.json`                     | The committed route list. A new page shows up as a diff here, which is how coverage stays visible to a reviewer.                                                                                                        |
| `seed.ts`                           | Builds a deterministic SQLite database from the repository's own seed and issues a pairing secret. No secrets, no network.                                                                                              |
| `run.mjs`                           | Seeds, starts the server, signs in through `/api/auth/pair`, requests the routes in one shard, writes `verdicts-<n>-of-<m>.json`.                                                                                       |
| `summary.mjs`                       | Merges every shard's verdict file, prints the pass/fail list, exits non-zero when a route failed.                                                                                                                       |
| `manifest.test.mjs`, `run.test.mjs` | The route derivation and the verdict rules, on fixtures and a live stub server. `node --test scripts/route-smoke/*.test.mjs`.                                                                                           |

## A verdict

A route passes only when all three hold:

1. the response status is 2xx;
2. the HTML carries none of the app's error-boundary markers (`Something went wrong`,
   `Application error: a server-side exception`, `__next_error__`);
3. the server wrote no error line to stdout/stderr, and no unhandled rejection was reported, between
   sending the request and reading its body.

Anything else is a verdict with a reason and the first error text, so a failure is diagnosable from
the verdict file without a re-run. Two further verdicts are neither pass nor fail: `redirect` (a
deliberate 3xx, with its Location) and `skipped` (a dynamic route whose placeholder id has no row).

## Running it

```bash
# CI: build once, then shard
npm run build --workspace @learning-hub/web
node scripts/route-smoke/run.mjs --mode build --skip-build --shard 1/8 --out route-smoke

# On a machine that cannot build: the dev compiler, same pages, same auth
node scripts/route-smoke/run.mjs --mode dev --shard 1/8 --out route-smoke

# Against a server someone else is running (no console capture in this mode)
node scripts/route-smoke/run.mjs --mode attach --base-url http://127.0.0.1:3000 --shard 1/8

# Merge what the shards wrote
node scripts/route-smoke/summary.mjs --dir route-smoke
```

`--only /a,/b` restricts a run to named routes, which is what a local debugging pass wants.

## Limits, stated so the verdicts are not read as more than they are

- **Page routes only.** `route.ts` files are in the manifest and are not requested: an API route
  needs a method and a body, and `apps/web/tests/every-route-refuses-anonymous.test.ts` already
  sweeps their auth.
- **Server-side only.** The console capture is the server's log. A client-side error that only
  happens in a browser is not seen here; the cards proof and the Playwright suites are the browser
  side.
- **Dynamic routes are probed with `1`.** A 404 there means the placeholder has no row, not that the
  page is broken, so it is `skipped`.
- **Seeded data is the repository's seed**, not a fixture per page. A page that needs rows nobody
  seeds can still fail; that is a seed to add, not a page to blame.
- **The manifest covers `apps/web/app`.** The desktop target exports the same pages, so a route that
  passes here is a route the Tauri build also has.
