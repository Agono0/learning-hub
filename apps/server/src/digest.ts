/**
 * Weekly digest — one-shot job: builds a compact weekly study summary from the
 * local database and POSTs it to every URL in `LEARNING_HUB_WEBHOOKS` (same
 * env format as webhooks.ts), plus a web-push notification when VAPID keys are
 * configured. Schedule it with cron/Task Scheduler:
 *
 *   node --import tsx apps/server/src/digest.ts
 *
 * What the run decides - the window, the summary's shape, the push wording, the log lines - is
 * `@learning-hub/core/platform-server/digest`. This file is the part that touches a database and a
 * network.
 */
import { sql } from 'drizzle-orm'
import {
  NO_TARGETS_LINE,
  buildDigestSummary,
  digestPushBody,
  digestPushLogLine,
  digestWindow,
  planDigest,
  type WeeklyNumbers,
} from '@learning-hub/core/platform-server/digest'
import { getDb } from '@learning-hub/db'
import { sendPushToAll } from './push'
import { parseWebhookSpec, postDigestSummary } from './webhooks'

async function main(): Promise<void> {
  const db = getDb()
  const now = new Date()
  const { since } = digestWindow(now)

  const reviews =
    db.all<{ c: number }>(sql`SELECT count(*) AS c FROM revlog WHERE reviewed_at >= ${since}`)[0]
      ?.c ?? 0
  const xp =
    db.all<{ c: number }>(
      sql`SELECT coalesce(sum(amount), 0) AS c FROM xp_events WHERE created_at >= ${since}`,
    )[0]?.c ?? 0
  const focusMinutes =
    db.all<{ c: number }>(
      sql`SELECT coalesce(sum(coalesce(actual_minutes, planned_minutes)), 0) AS c FROM focus_sessions WHERE coalesce(ended_at, started_at) >= ${since}`,
    )[0]?.c ?? 0
  const trees =
    db.all<{ c: number }>(
      sql`SELECT count(*) AS c FROM forest_plots WHERE created_at >= ${since}`,
    )[0]?.c ?? 0
  const trueRetention =
    db.all<{ r: number | null }>(sql`SELECT retention_pct AS r FROM v_true_retention`)[0]?.r ?? null

  const week: WeeklyNumbers = { reviews, xp, focusMinutes, trees, trueRetention }
  const summary = buildDigestSummary(now, week)

  const targets = parseWebhookSpec(process.env.LEARNING_HUB_WEBHOOKS)
  const plan = planDigest({
    webhookTargets: targets.length,
    pushConfigured: Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY),
  })
  await postDigestSummary(targets, summary)
  // The line is keyed on webhook targets alone, which is what the job has always logged; the plan's
  // `silent` is the stricter "no route at all", so it stays a rule this run does not consult.
  if (plan.webhookDeliveries === 0) {
    console.log(NO_TARGETS_LINE)
  }

  if (plan.push) {
    const result = await sendPushToAll({
      title: 'Learning HUB — weekly digest',
      body: digestPushBody(week),
      url: '/weekly',
      tag: 'lh-digest',
    })
    console.log(digestPushLogLine(result.sent))
  }

  process.exit(0)
}

main().catch((err) => {
  console.error('[digest] failed:', err)
  process.exit(1)
})
