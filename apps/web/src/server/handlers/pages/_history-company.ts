/**
 * Who else is on a page when someone restores a version (HIS-021 rule 7, COL-010). Not a route (no
 * HTTP method exports). The restore route and the company route read the same presence rows through
 * this one function, so the prompt the owner sees and the check the server runs cannot disagree.
 */
import * as pagePresenceRepo from '@learning-hub/db/repos/page-presence'
import { collapseParticipants, type TabRow } from '@learning-hub/core/collab-presence'
import { restoreCompany, type RestoreCompany } from '@learning-hub/core/history/index'

export function pageCompany(pageId: string, restorerId: string, now = Date.now()): RestoreCompany {
  const rows: TabRow[] = pagePresenceRepo.listPageSessions(pageId, { now }).map((s) => ({
    userId: s.userId,
    deviceId: s.deviceId,
    tabId: s.tabId,
    state: s.state as TabRow['state'],
    lastSeenAt: s.lastSeenAt,
    joinedAt: s.joinedAt,
  }))
  return restoreCompany(collapseParticipants(rows, { now }), restorerId)
}
