/**
 * The page trash purge sweep (PGS-004 rule 5, #3844), in the package both hosts depend on.
 *
 * The purge existed only on the trash list route, so a page past its 30-day window was removed when
 * somebody happened to open the trash screen and never on a host nobody was looking at. This sweep
 * runs it for every page workspace on an interval, so the window is a promise the server keeps
 * rather than a side effect of a visit.
 *
 * An idle sweep reads each workspace's trash and deletes nothing: the same due-date comparison the
 * trash screen does once per visit, once an hour. A workspace whose purge throws is logged and the
 * next one still runs, because one bad workspace must not stop the sweep for the rest.
 *
 * The rest of PGS-004 rule 5 - asset reclaim and the `page.purged` / `page.restored` events - is not
 * in this file, and does not need to be: the reclaim and both events live in the store
 * (`packages/db/src/repos/pages.ts`, `purgeStoredPageOperations` and `changeStoredPageTree`), so the
 * scheduled sweep and the on-list purge emit the same events and reclaim the same assets. This file
 * only decides when the purge runs.
 *
 * It lives in `packages/db` rather than in one host because the bug was a host that never started
 * it: `apps/server` wired it and `apps/web` did not, and `apps/web` cannot import
 * `@learning-hub/server`. Here both hosts can start the same sweep, and each one starts it from its
 * own boot hook under its own switch. `apps/server/src/page-purge-runtime.ts` re-exports this file,
 * so the headless server's call site did not move.
 */
import { purgeExpiredStoredPageTrash } from './repos/pages'
import { listPageWorkspaces } from './repos/workspaces'

/** Hourly, like the deletion sweep: the work is a due-date comparison per workspace. */
export const PAGE_PURGE_INTERVAL_MS = 3_600_000

export interface PagePurgeRuntime {
  stop: () => void
}

/** Wire the sweep. Returns a handle to stop it (tests, shutdown). */
export function setupPagePurges(
  opts: {
    sweepMs?: number
    now?: () => number
    workspaces?: () => readonly { id: string }[]
    purge?: (workspaceId: string, nowMs: number) => number
    log?: (line: string) => void
  } = {},
): PagePurgeRuntime {
  const now = opts.now ?? (() => Date.now())
  const workspaces = opts.workspaces ?? (() => listPageWorkspaces())
  const purge =
    opts.purge ?? ((workspaceId, nowMs) => purgeExpiredStoredPageTrash(workspaceId, nowMs))
  const log = opts.log ?? ((line: string) => console.log(line))
  const sweep = () => {
    let purged = 0
    let failed = 0
    for (const workspace of workspaces()) {
      try {
        purged += purge(workspace.id, now())
      } catch (error) {
        failed += 1
        log(`[server] page purge failed for ${workspace.id}: ${(error as Error).message}`)
      }
    }
    // Only speak when something happened: an idle sweep every hour is noise in the log.
    if (purged > 0 || failed > 0)
      log(`[server] page purge removed ${purged} page(s) from ${failed} failed workspace(s)`)
  }
  const timer = setInterval(sweep, opts.sweepMs ?? PAGE_PURGE_INTERVAL_MS)
  // A sweep must not be the reason the process stays up.
  timer.unref?.()
  return { stop: () => clearInterval(timer) }
}
