/**
 * Backup health and the reminder banner (spec 04 PGS-345, PGS-1216, PGS-1217).
 *
 * GET  /api/backup/health?workspaceId=
 *   The one line the settings page shows: when the last backup finished, how big it was and
 *   whether it verified. Plus whether the reminder banner shows, with the facts it needs.
 * POST /api/backup/health?workspaceId=  { action: 'dismiss' }
 *   Hides the banner for 7 days. Nothing else changes.
 *
 * The rules live in `core/pages/backup-plan.ts` (`healthLine`, `showBackupBanner`, `snoozeUntil`)
 * so the server and the screen cannot disagree about when a banner shows.
 */
import { z } from 'zod'
import {
  BANNER_MIN_PAGES,
  healthLine,
  showBackupBanner,
  snoozeUntil,
  STALE_AFTER_DAYS,
} from '@learning-hub/core/pages/index'
import {
  getBackupSchedule,
  snoozeBackupBanner,
  type BackupSchedule,
} from '@learning-hub/db/repos/backup-schedule'
import { listStoredPages } from '@learning-hub/db/repos/pages'
import { readJson, withRoute } from '@/lib/api'
import { pageScope } from '../../pages/_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.read', 'settings.workspace'],
} as const

/**
 * The local user owns this workspace: the app is local-first and single user, so the admin check
 * the banner rule names is the local user, always true here. A role model would replace this.
 */
const LOCAL_USER_IS_ADMIN = true

const DAY_MS = 86_400_000

/**
 * A schedule is paused when it ran before and is now switched off. A workspace that never had a
 * schedule has nothing to pause, so it reads as no backup rather than paused.
 */
function isPaused(schedule: BackupSchedule): boolean {
  return !schedule.enabled && schedule.lastRunAt !== null
}

const body = z.object({ action: z.literal('dismiss') }).strict()

function facts(schedule: BackupSchedule, pages: number, now: number) {
  const line = healthLine({
    now,
    lastBackupAt: schedule.lastRunAt,
    lastBackupBytes: schedule.lastBytes ?? undefined,
    verifyState: schedule.lastVerify ?? undefined,
    pages,
    isAdmin: LOCAL_USER_IS_ADMIN,
    onSettingsPage: true,
    snoozedUntil: schedule.snoozedUntil ?? undefined,
    restoredAt: schedule.restoredAt ?? undefined,
    paused: isPaused(schedule),
  })
  const show = showBackupBanner({
    now,
    lastBackupAt: schedule.lastRunAt,
    lastBackupBytes: schedule.lastBytes ?? undefined,
    verifyState: schedule.lastVerify ?? undefined,
    pages,
    isAdmin: LOCAL_USER_IS_ADMIN,
    onSettingsPage: true,
    snoozedUntil: schedule.snoozedUntil ?? undefined,
    restoredAt: schedule.restoredAt ?? undefined,
    paused: isPaused(schedule),
  })
  // The banner names the day of the last backup, so the reader can place it without arithmetic.
  const newest = Math.max(schedule.lastRunAt ?? 0, schedule.restoredAt ?? 0)
  const days = newest === 0 ? null : Math.floor((now - newest) / DAY_MS)
  return {
    line,
    banner: {
      show,
      days,
      lastBackupAt: newest === 0 ? null : newest,
      snoozedUntil: schedule.snoozedUntil,
      // The two thresholds travel with the answer so the text and the rule read the same numbers.
      staleAfterDays: STALE_AFTER_DAYS,
      minPages: BANNER_MIN_PAGES,
    },
    schedule,
    pages,
  }
}

export const GET = withRoute(async (req: Request) => {
  const workspaceId = pageScope(req, 'content.read')
  const schedule = getBackupSchedule(workspaceId)
  const pages = listStoredPages(workspaceId).length
  return Response.json(facts(schedule, pages, Date.now()))
})

export const POST = withRoute(async (req: Request) => {
  // Snoozing the reminder writes the workspace's backup row, so it is a workspace setting, not a
  // read: a seat that may only read must not silence the banner for everyone.
  const workspaceId = pageScope(req, 'settings.workspace')
  await readJson(req, body)
  const now = Date.now()
  const schedule = snoozeBackupBanner(workspaceId, snoozeUntil(now), { now })
  const pages = listStoredPages(workspaceId).length
  return Response.json(facts(schedule, pages, now))
})
