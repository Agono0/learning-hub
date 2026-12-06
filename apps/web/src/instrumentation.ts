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
    const backup = await import('./server/backup-due')
    await registerNodeRuntime(backup.runDueBackups)
  }
}

type RunDueBackups = typeof import('./server/backup-due').runDueBackups

async function registerNodeRuntime(runDueBackups: RunDueBackups): Promise<void> {
  const [{ setPinnedFetch }, { setPinnedSender }, pin, mail] = await Promise.all([
    import('./server/bounded-fetch'),
    import('./server/pinned-sender'),
    import('./server/pinned-fetch-node'),
    import('@learning-hub/core/admin/invite-mail'),
    // Registers the Arabic catalog for every handler before the first request (see the module).
    import('./server/register-catalogs'),
  ])
  const tokenProblem = mail.mailWebhookTokenProblem(process.env[mail.MAIL_WEBHOOK_TOKEN_ENV])
  if (tokenProblem) throw new Error(`[mail-webhook] ${tokenProblem}`)
  setPinnedFetch(pin.createPinnedNodeFetch())
  // A delivery POSTs a body, which the fetch wrapper refuses on purpose; the POST transport is the
  // same resolver and the same refusal with a body.
  setPinnedSender(pin.createPinnedNodePost())
  startBackupTicker(runDueBackups)
}

const BACKUP_TICK_MS = 60_000
let backupTicker: unknown = null

/**
 * One tick at a time in this process, and the runner claims each slot with a conditional update
 * before it writes, so a second process cannot run the same slot. The first tick runs immediately: a
 * slot that passed while the server was down is still due, and taking it advances the stored next
 * run.
 */
function startBackupTicker(runDueBackups: RunDueBackups): void {
  if (process.env.LH_BACKUP_TICK === 'off' || backupTicker !== null) return
  let running = false
  const tick = (): void => {
    if (running) return
    running = true
    void runDueBackups()
      .then((results) => {
        for (const result of results) {
          if (result.outcome === 'failed')
            console.error(
              '[backup] scheduled run failed:',
              result.workspaceId,
              result.error ?? 'unknown error',
            )
        }
      })
      .catch((e) =>
        console.error('[backup] schedule tick failed:', e instanceof Error ? e.message : e),
      )
      .finally(() => {
        running = false
      })
  }
  const timer = setInterval(tick, BACKUP_TICK_MS) as unknown as { unref?: () => void }
  timer.unref?.()
  backupTicker = timer
  tick()
}
