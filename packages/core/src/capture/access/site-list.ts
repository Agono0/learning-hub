/**
 * CPA-003: the site access list and revoking one site. Rows show the origin, its grant date and its
 * last clip, remove one revokes one origin, remove all keeps the app origin, and captured items are
 * never touched (spec 17.11).
 */
import { APP_ORIGIN, SETTINGS_RETENTION_DAYS, type SiteGrant } from './grants'

export interface SiteRow {
  origin: string
  grantedAt: number
  lastClipAt: number | null
}

/** Rule 6: most recent use first, with a count for the heading. */
export function siteRows(
  grants: readonly SiteGrant[],
  lastClip: Readonly<Record<string, number>> = {},
): { rows: SiteRow[]; count: number } {
  const rows = grants
    .filter((grant) => grant.source === 'remembered')
    .map((grant) => ({
      origin: grant.origin,
      grantedAt: grant.grantedAt,
      lastClipAt: lastClip[grant.origin] ?? null,
    }))
    .sort((a, b) => (b.lastClipAt ?? b.grantedAt) - (a.lastClipAt ?? a.grantedAt))
  return { rows, count: rows.length }
}

/** Rule 2: removing one revokes that origin only and confirms with a line, not a dialog. */
export function removeOne(
  grants: readonly SiteGrant[],
  origin: string,
): { grants: SiteGrant[]; removed: string | null; dialog: false; template: string } {
  const target = grants.find((grant) => grant.origin === origin) ?? null
  return {
    grants: grants.filter((grant) => grant.origin !== origin),
    removed: target === null ? null : target.origin,
    dialog: false,
    template: 'capture.a11y.access.revoked',
  }
}

/** Rule 3: remove all keeps the app origin. */
export function removeAll(grants: readonly SiteGrant[]): {
  grants: SiteGrant[]
  kept: string
  removed: number
} {
  const kept = grants.filter((grant) => grant.origin === APP_ORIGIN)
  return { grants: kept, kept: APP_ORIGIN, removed: grants.length - kept.length }
}

/** Rules 4 and 5: settings survive for thirty days and captured items are never deleted. */
export function revocationEffects(
  origin: string,
  revokedAt: number,
): {
  settingsKeptUntil: number
  itemsDeleted: 0
} {
  return {
    settingsKeptUntil: revokedAt + SETTINGS_RETENTION_DAYS * 24 * 60 * 60 * 1000,
    itemsDeleted: 0,
  }
}
