/**
 * The Node-runtime half of `instrumentation.ts`: pinned fetch and sender, catalogs, the mail token
 * check, the coin-mint key warning, the backup ticker and the account-deletion sweep. Only
 * `instrumentation.ts` imports it, behind its `NEXT_RUNTIME === 'nodejs'` test, so the Edge
 * compilation never reaches it.
 */
type RunDueBackups = typeof import('./server/backup-due').runDueBackups

export async function registerNodeRuntime(): Promise<void> {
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
