/**
 * Next.js instrumentation hook. On the Node server runtime only, register the connect-time
 * pinned fetch for bounded URL fetches (calendar import, article ingest) and the pinned POST
 * transport for deliveries (webhook and site-event sends). The dynamic import keeps `node:`
 * modules out of the edge, browser and Tauri static-export bundles.
 *
 * Lives in `src/` because the app uses a src directory (Next ignores a root-level file then).
 * bounded-fetch ALSO fails closed on any Node runtime with no pinned fetch registered, so a
 * missing or failed registration cannot silently fall back to the global fetch. The delivery
 * sender fails closed the same way through `pinned-sender`.
 *
 * It also refuses to boot on a mail webhook token that is present but unusable (empty, padded, or
 * shorter than the floor in `mailWebhookTokenProblem`). Left to the first delivery, that mistake is
 * a 401 to the mail system and invitations that sit at "sending" with nothing naming the variable;
 * at boot it is one sentence an operator can act on. Unset stays legal: the route answers 503 and
 * says mail events are not configured.
 *
 * It also says once, at startup, when the coin mint's signing key is absent, and that one is a
 * warning rather than a refusal to boot: an unset key refuses every mint and records the refusal,
 * so the install still works and a server that would not start is the worse outcome of the two.
 *
 * It also starts the backup schedule's runner, inside the nodejs gate below (see the comment
 * there). The web server is the process that holds the database and the destination folder, so it
 * is where a stored `nextRunAt` has to be honoured;
 * without a ticker the panel's "Next run" is a promise nothing keeps. `LH_BACKUP_TICK=off` turns
 * it off, and `POST /api/backup/due` runs the same code for an install whose cron drives it.
 */
export async function register(): Promise<void> {
  // Node-only work sits lexically inside this positive test on purpose. Everything below reaches
  // @learning-hub/db, and through it better-sqlite3 - a native module that resolves its binary with
  // a computed require. instrumentation.ts is also compiled for the Edge runtime, which cannot
  // resolve or serve that module: on 2026-12-05 the production build died there with
  // "Can't resolve (<dynamic> | 'null')" in better-sqlite3/lib/binding.js, traced through this file.
  // Turbopack folds `process.env.NEXT_RUNTIME === 'nodejs'` to false in the Edge compilation and
  // drops the branch, so the Edge bundle never contains it. A guard clause (`!== 'nodejs'` return)
  // does not get that treatment, which is why this is not written as one.
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    // One import behind the positive test. Everything Node-only lives in that module: while
    // registerNodeRuntime sat in this file, its dynamic imports were still traced into the Edge
    // compilation, which stopped `next dev` on node:dns, node:http, node:https and node:zlib.
    const node = await import('./instrumentation-node')
    await node.registerNodeRuntime()
  }
}
