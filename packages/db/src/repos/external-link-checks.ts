/**
 * Stored external link checks (spec 05 KNW-510): the last state of each normalized address in a
 * workspace, plus the recent-start rows the per-second rate limits count. The decisions (due,
 * rate, refusal, badge) stay in core `links/external-check.ts`; this is only the record.
 */
import { and, desc, eq, gte, inArray } from 'drizzle-orm'
import type { LinkState, RateTicket } from '@learning-hub/core/links/external-check'
import { getDb, type LearningHubDB } from '../client'
import { externalLinkChecks } from '../schema'

type Opts = { db?: LearningHubDB }

export interface StoredLinkCheck {
  url: string
  host: string
  state: LinkState
  finalUrl: string | null
  checkedAt: number
}

/** The stored states of the given addresses, keyed by normalized address. */
export function getExternalLinkChecks(
  workspaceId: string,
  urls: readonly string[],
  opts: Opts = {},
): Map<string, StoredLinkCheck> {
  const db = opts.db ?? getDb()
  const map = new Map<string, StoredLinkCheck>()
  if (urls.length === 0) return map
  const rows = db
    .select()
    .from(externalLinkChecks)
    .where(
      and(
        eq(externalLinkChecks.workspaceId, workspaceId),
        inArray(externalLinkChecks.url, [...urls]),
      ),
    )
    .all()
  for (const row of rows)
    map.set(row.url, {
      url: row.url,
      host: row.host,
      state: row.state as LinkState,
      finalUrl: row.finalUrl,
      checkedAt: row.checkedAt,
    })
  return map
}

/** Write the outcome of one check. */
export function recordExternalLinkCheck(
  workspaceId: string,
  check: StoredLinkCheck,
  opts: Opts = {},
): void {
  const db = opts.db ?? getDb()
  db.insert(externalLinkChecks)
    .values({ workspaceId, ...check })
    .onConflictDoUpdate({
      target: [externalLinkChecks.workspaceId, externalLinkChecks.url],
      set: {
        host: check.host,
        state: check.state,
        finalUrl: check.finalUrl,
        checkedAt: check.checkedAt,
      },
    })
    .run()
}

/**
 * Checks started at or after `sinceMs`, newest first. The rate rules in core count the last
 * second's starts, per workspace and per host.
 */
export function recentExternalCheckTickets(
  workspaceId: string,
  sinceMs: number,
  opts: Opts = {},
): RateTicket[] {
  const db = opts.db ?? getDb()
  return db
    .select({ host: externalLinkChecks.host, at: externalLinkChecks.checkedAt })
    .from(externalLinkChecks)
    .where(
      and(
        eq(externalLinkChecks.workspaceId, workspaceId),
        gte(externalLinkChecks.checkedAt, sinceMs),
      ),
    )
    .orderBy(desc(externalLinkChecks.checkedAt))
    .all()
}
