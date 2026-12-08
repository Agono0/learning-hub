/**
 * The Node-runtime half of `instrumentation.ts`: process crash capture, pinned fetch and sender,
 * catalogs, the mail token check, the coin-mint key warning, the backup ticker, the account-deletion
 * sweep, and the two schedules a web-only deployment used to skip (the page trash purge and the
 * automation and webhook sweeps). Only `instrumentation.ts` imports it, behind its
 * `NEXT_RUNTIME === 'nodejs'` test, so the Edge compilation never reaches it.
 */
import { pinnedWebhookSender } from './server/pinned-sender'

type RunDueBackups = typeof import('./server/backup-due').runDueBackups

export async function registerNodeRuntime(): Promise<void> {
  // First, so an exception that escapes every request during the rest of this boot is reported too.
  installProcessCrashCapture()
  // Register the migration list before anything can open the database. `lib/db.ts` re-exports the
  // lazy `db` proxy from `@learning-hub/db/client`, which migrates a fresh database on its first
  // access, and `client.ts` no longer imports the 462 migrations itself (packages/db/src/client.ts).
  // This import lives here rather than in `lib/db.ts` so the migrations blob stays out of the type
  // closure of the 28 server modules that import it.
  await import('@learning-hub/db/migrations')
  const { runDueBackups } = await import('./server/backup-due')
  const [{ setPinnedFetch }, { setPinnedSender }, pin, mail, mint] = await Promise.all([
    import('./server/bounded-fetch'),
    import('./server/pinned-sender'),
    import('./server/pinned-fetch-node'),
    import('@learning-hub/core/admin/invite-mail'),
    // Registers the Arabic catalog for every handler before the first request (see the module).
    import('./server/register-catalogs'),
    import('@learning-hub/core/world/mint-link'),
  ])
  const tokenProblem = mail.mailWebhookTokenProblem(process.env[mail.MAIL_WEBHOOK_TOKEN_ENV])
  if (tokenProblem) throw new Error(`[mail-webhook] ${tokenProblem}`)
  // The coin mint's key is a warning and never a boot failure, the opposite of the mail token
  // above: unset, every mint answers 503 and records the refusal while the rest of the app serves
  // normally, so refusing to start would turn a broken reward into an outage. This is the only
  // place an operator learns it before a learner asks why a focus block paid nothing. The sentence
  // names the variable and carries no part of the value (see `mintLinkSecretWarning`).
  const mintWarning = mint.mintLinkSecretWarning(process.env[mint.MINT_LINK_SECRET_ENV])
  if (mintWarning) console.warn(`[focus-mint] ${mintWarning}`)
  setPinnedFetch(pin.createPinnedNodeFetch())
  // A delivery POSTs a body, which the fetch wrapper refuses on purpose; the POST transport is the
  // same resolver and the same refusal with a body.
  setPinnedSender(pin.createPinnedNodePost())
  startBackupTicker(runDueBackups)
  await startDeletionSweep()
  await startHostTicks()
}

/**
 * The account-deletion sweep, in the process that owns the database.
 *
 * `./server/deletion-sweep` existed and nothing started it, so a deployment that runs the web app
 * and not the headless server accepted a deletion request and never ran one - the same broken
 * promise that file was written to fix, one level up (#3808). The mail leg depends on the same
 * thing: a reminder nobody sweeps is never mailed. It is off by default and starts only when
 * `LH_DELETION_TICK=on`: a tick that begins running in a deployment because a commit landed is not
 * a change anyone agreed to, and the owner turns features on by his word.
 *
 * The address is the owner member's own (`ownerMailAddress`), resolved on every notice rather than
 * once at boot, so a deletion filed before the owner row existed still mails once it does.
 */
async function startDeletionSweep(): Promise<void> {
  if (process.env.LH_DELETION_TICK !== 'on') return
  const [{ startDeletionSweep: start }, { ownerMailAddress }] = await Promise.all([
    import('./server/deletion-sweep'),
    import('@learning-hub/db/repos/owner-contact'),
  ])
  start({ mailAddress: () => ownerMailAddress() })
}

/**
 * The two schedules a web-only deployment used to skip: the page trash purge and the automation and
 * webhook sweeps.
 *
 * Both lived in `apps/server` and were started only by its `index.ts`, so a deployment that ran the
 * web app and not the headless server kept a page past its 30-day trash window until somebody
 * happened to open the trash screen, and never fired a stored automation rule or retried a webhook
 * delivery. They now live in `packages/db`, which both hosts depend on, and each host starts them
 * from its own boot hook.
 *
 * Off by default, one switch per tick, and each switch name is written here and nowhere else:
 * `LH_PAGE_PURGE_TICK=on` and `LH_AUTOMATION_TICK=on`, the same shape as the deletion sweep's
 * `LH_DELETION_TICK` above. A tick that starts running in a deployment because a commit landed is
 * not a change anyone agreed to. The delivery sender is this host's own pinned POST transport,
 * registered above, so a webhook delivery opens a socket only to an address that was resolved and
 * checked, and is refused rather than sent with the global fetch.
 */
async function startHostTicks(): Promise<void> {
  if (process.env.LH_PAGE_PURGE_TICK === 'on') {
    const { setupPagePurges } = await import('@learning-hub/db/page-purge-runtime')
    setupPagePurges()
  }
  if (process.env.LH_AUTOMATION_TICK === 'on') {
    const { setupAutomations } = await import('@learning-hub/db/automation-runtime')
    setupAutomations({ send: pinnedWebhookSender })
  }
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

let crashCaptureInstalled = false

/**
 * Report what escapes every request, and change nothing else about it.
 *
 * `uncaughtExceptionMonitor` observes without taking over: the process still dies the way it would
 * have, because a Next server that keeps running after an uncaught exception is a worse bug than
 * the exception. An unhandled rejection is not listened for on purpose: Node's default mode turns
 * it into an uncaught exception, which this monitor already sees, and adding a listener would
 * silently switch that default off.
 *
 * It used to live in a root-level `apps/web/instrumentation.ts`, which Next never loads once the app
 * has a `src` directory, so the process-level capture point the telemetry plan names had never run.
 * This hook is the one Next calls.
 */
function installProcessCrashCapture(): void {
  if (crashCaptureInstalled) return
  crashCaptureInstalled = true
  void import('./server/crash-capture').then(({ reportServerError }) => {
    process.on('uncaughtExceptionMonitor', (error, origin) => {
      reportServerError({ error, component: `process:${origin}` })
    })
  })
}
