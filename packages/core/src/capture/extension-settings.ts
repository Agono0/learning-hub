/**
 * Extension settings and site access (spec 17.07, CST-009).
 *
 * Site access has three modes: the active tab only, an allow list, or all sites. The allow list shows
 * each site with a count of clips. Moving to all sites needs a confirmation that names what it means.
 * The shortcut is editable with conflict detection, and the version with its update state is shown
 * with a check action.
 */

export type SiteAccess = 'active-tab' | 'allow-list' | 'all-sites'

/** The three modes, in the order they widen (rule 1). */
export function accessModes(): SiteAccess[] {
  return ['active-tab', 'allow-list', 'all-sites']
}

/** The allow list with a clip count per site (rule 2). */
export function allowList(sites: { site: string; clips: number }[]): {
  rows: { site: string; clips: number }[]
  total: number
} {
  const rows = sites.map((site) => ({
    site: site.site.toLowerCase(),
    clips: Math.max(0, site.clips),
  }))
  return { rows, total: rows.reduce((total, row) => total + row.clips, 0) }
}

/** All sites needs a confirmation naming what it means (rule 3). */
export function wideningConfirmation(next: SiteAccess): {
  confirm: boolean
  template: string | null
  readsEveryPage: boolean
} {
  if (next !== 'all-sites') return { confirm: false, template: null, readsEveryPage: false }
  return { confirm: true, template: 'capture.settings.allSitesWarning', readsEveryPage: true }
}

/** The shortcut is editable, and a conflict is named rather than taken (rule 4). */
export function shortcutEdit(
  current: string,
  next: string,
  taken: string[],
): {
  accepted: boolean
  conflict: string | null
  value: string
} {
  const value = next.trim()
  if (value.length === 0) return { accepted: false, conflict: null, value: current }
  const lower = value.toLowerCase()
  if (taken.map((key) => key.toLowerCase()).includes(lower)) {
    return { accepted: false, conflict: lower, value: current }
  }
  return { accepted: true, conflict: null, value }
}

/** Version and update state with a check action (rule 5). */
export function versionState(
  installed: string,
  latest: string | null,
): { installed: string; updateAvailable: boolean; checkAction: true } {
  return { installed, updateAvailable: latest !== null && latest !== installed, checkAction: true }
}
